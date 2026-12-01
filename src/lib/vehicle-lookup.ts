import "server-only";

import { createRateLimiter } from "@/lib/rate-limit";
import { isValidRegistration } from "@/lib/registration";

/**
 * Looks up a vehicle from its registration, using DVSA's MOT history API.
 * Only the make, model, year, colour and MOT expiry date are read from DVSA's
 * answer; nothing else it returns (test results, mileage, defects, recalls and
 * so on) is kept or passed on.
 *
 * Signing in takes two steps: the client ID and secret are exchanged for a
 * short-lived access token, then each lookup sends that token and the API key.
 *
 * Configuration (environment variables, server side only):
 *   MOT_CLIENT_ID      client ID issued by DVSA
 *   MOT_CLIENT_SECRET  client secret issued by DVSA
 *   MOT_API_KEY        API key issued by DVSA
 *   MOT_TOKEN_URL      access token URL issued by DVSA
 *   MOT_SCOPE_URL      optional; defaults to DVSA's standard scope
 */

export const MOT_VEHICLE_URL = "https://history.mot.api.gov.uk/v1/trade/vehicles/registration";
export const MOT_DEFAULT_SCOPE = "https://tapi.dvsa.gov.uk/.default";

export type VehicleLookup =
  /**
   * DVSA knows the vehicle. `make` and `model` are as DVSA holds them.
   * Everything except `make` is left out when DVSA does not hold it.
   * Dates are written YYYY-MM-DD.
   */
  | {
      status: "found";
      make: string;
      model?: string;
      year?: number;
      colour?: string;
      /** The day the current MOT runs out, which may already have passed. */
      motExpiryDate?: string;
      /** For a vehicle too new to have been tested: the day its first MOT is due. */
      firstMotDueDate?: string;
    }
  /** DVSA has no vehicle, or no make, for this registration. */
  | { status: "not_found" }
  /** Not a registration DVSA accepts. */
  | { status: "invalid" }
  /** This visitor has checked too many registrations in a short time. */
  | { status: "too_many" }
  /** DVSA could not be reached, refused the credentials, or is overloaded. */
  | { status: "unavailable" };

type Settings = {
  clientId: string | undefined;
  clientSecret: string | undefined;
  apiKey: string | undefined;
  tokenUrl: string | undefined;
  scope?: string;
  vehicleUrl?: string;
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

const FOUND_TTL_MS = 24 * 60 * 60 * 1000;
const NOT_FOUND_TTL_MS = 5 * 60 * 1000;
const MAX_CACHED = 2000;

/** DVSA allows 15 requests a second with bursts of 10; spacing calls 100ms apart stays well inside. */
const MIN_GAP_MS = 100;
/** If the queue for DVSA is longer than this, give up instead of making people wait. */
const MAX_QUEUE_MS = 3000;
const REQUEST_TIMEOUT_MS = 8000;
/** A token is replaced this long before it runs out, so it never expires mid-request. */
const TOKEN_MARGIN_MS = 60 * 1000;

/** New registrations one visitor may check in ten minutes. */
const VISITOR_LIMIT = 30;
const VISITOR_WINDOW_MS = 10 * 60 * 1000;

/** What DVSA's error codes mean for whoever reads the server log. */
const ERROR_HINTS: Record<string, string> = {
  "MOTH-UA-01": "authorisation failed; check MOT_CLIENT_ID, MOT_CLIENT_SECRET and MOT_SCOPE_URL",
  "MOTH-FB-01": "these credentials may not use this service",
  "MOTH-FB-02": "the access token had expired",
  "MOTH-FB-03": "the API key is not recognised; check MOT_API_KEY",
  "MOTH-FB-04": "the access token was missing",
  "MOTH-RL-01": "the daily allowance is used up; DVSA restores access after 24 hours",
  "MOTH-RL-02": "too many requests in a short time",
};

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

/** The first plausible four-digit year among DVSA's date fields. */
function yearFrom(...values: unknown[]): number | undefined {
  for (const value of values) {
    const match = /^(\d{4})/.exec(typeof value === "number" ? String(value) : (text(value) ?? ""));
    const year = match ? Number(match[1]) : NaN;
    if (year >= 1880 && year <= 2100) return year;
  }
  return undefined;
}

/** A date DVSA wrote as YYYY-MM-DD, or nothing. */
function isoDate(value: unknown): string | undefined {
  const date = text(value)?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
}

/** DVSA writes colours as "Black" or "BLACK"; this settles on the first. */
function readableColour(value: unknown): string | undefined {
  const colour = text(value)?.toLowerCase();
  return colour ? colour.charAt(0).toUpperCase() + colour.slice(1) : undefined;
}

/** The latest expiry date among the MOT tests. Failed tests carry none. */
function latestMotExpiry(tests: unknown): string | undefined {
  if (!Array.isArray(tests)) return undefined;
  const dates = tests
    .map((test) => isoDate((test as Record<string, unknown> | null)?.expiryDate))
    .filter((date) => date !== undefined);
  return dates.sort().at(-1);
}

export function createVehicleLookup(settings: Settings) {
  const {
    clientId,
    clientSecret,
    apiKey,
    tokenUrl,
    scope = MOT_DEFAULT_SCOPE,
    vehicleUrl = MOT_VEHICLE_URL,
    fetchFn = fetch,
    now = Date.now,
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = settings;

  const missing = Object.entries({
    MOT_CLIENT_ID: clientId,
    MOT_CLIENT_SECRET: clientSecret,
    MOT_API_KEY: apiKey,
    MOT_TOKEN_URL: tokenUrl,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);

  const cache = new Map<string, { result: VehicleLookup; expiresAt: number }>();
  const visitors = createRateLimiter({ limit: VISITOR_LIMIT, windowMs: VISITOR_WINDOW_MS, now });
  let nextFreeSlot = 0;
  let token: { value: string; expiresAt: number } | undefined;
  let tokenRequest: Promise<string | undefined> | undefined;

  function remember(registration: string, result: VehicleLookup, ttlMs: number) {
    if (cache.size >= MAX_CACHED) cache.clear();
    cache.set(registration, { result, expiresAt: now() + ttlMs });
  }

  /** Waits for the next free slot. Returns false if the queue is too long. */
  async function waitForSlot(): Promise<boolean> {
    const time = now();
    const slot = Math.max(time, nextFreeSlot);
    if (slot - time > MAX_QUEUE_MS) return false;
    nextFreeSlot = slot + MIN_GAP_MS;
    if (slot > time) await sleep(slot - time);
    return true;
  }

  async function requestToken(): Promise<string | undefined> {
    let response: Response;
    try {
      response = await fetchFn(tokenUrl!, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: clientId!,
          client_secret: clientSecret!,
          scope,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      console.error("[mot] could not sign in: no answer from the access token URL");
      return undefined;
    }

    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    const value = text(body?.access_token);
    if (!response.ok || !value) {
      // Microsoft's short error name ("invalid_client" and so on) says what is wrong
      // without repeating any of the credentials.
      const reason = text(body?.error) ?? "no reason given";
      console.error(
        `[mot] could not sign in (HTTP ${response.status}, ${reason}). ` +
          "Check MOT_CLIENT_ID, MOT_CLIENT_SECRET, MOT_SCOPE_URL and MOT_TOKEN_URL.",
      );
      return undefined;
    }

    const lifetimeMs = (typeof body?.expires_in === "number" ? body.expires_in : 600) * 1000;
    token = { value, expiresAt: now() + lifetimeMs };
    return value;
  }

  /** The current access token, fetching a new one when needed. One sign-in at a time. */
  async function accessToken(): Promise<string | undefined> {
    if (token && token.expiresAt - TOKEN_MARGIN_MS > now()) return token.value;
    tokenRequest ??= requestToken().finally(() => {
      tokenRequest = undefined;
    });
    return tokenRequest;
  }

  async function askDvsa(registration: string, allowRetry = true): Promise<VehicleLookup> {
    const bearer = await accessToken();
    if (!bearer) return { status: "unavailable" };

    let response: Response;
    try {
      // DVSA's API takes the registration in the address, so it cannot go in the body here.
      response = await fetchFn(`${vehicleUrl}/${encodeURIComponent(registration)}`, {
        headers: {
          Authorization: `Bearer ${bearer}`,
          "X-API-Key": apiKey!,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      console.error("[mot] no answer from DVSA");
      return { status: "unavailable" };
    }

    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;

    if (response.status === 200) {
      const make = text(body?.make);
      if (!make) {
        console.log("[mot] vehicle has no make recorded");
        return { status: "not_found" };
      }
      console.log("[mot] vehicle found");
      const model = text(body?.model);
      const year = yearFrom(
        body?.manufactureDate,
        body?.manufactureYear,
        body?.registrationDate,
        body?.firstUsedDate,
      );
      const colour = readableColour(body?.primaryColour);
      const motExpiryDate = latestMotExpiry(body?.motTests);
      const firstMotDueDate = motExpiryDate ? undefined : isoDate(body?.motTestDueDate);
      return {
        status: "found",
        make,
        ...(model !== undefined && { model }),
        ...(year !== undefined && { year }),
        ...(colour !== undefined && { colour }),
        ...(motExpiryDate !== undefined && { motExpiryDate }),
        ...(firstMotDueDate !== undefined && { firstMotDueDate }),
      };
    }
    if (response.status === 404) {
      console.log("[mot] no vehicle with that registration (HTTP 404)");
      return { status: "not_found" };
    }
    if (response.status === 400) {
      console.log("[mot] registration rejected as invalid (HTTP 400)");
      return { status: "invalid" };
    }

    const code = text(body?.errorCode) ?? "no error code";

    // A token DVSA no longer accepts is replaced once before giving up.
    if (allowRetry && (response.status === 401 || code === "MOTH-FB-02")) {
      token = undefined;
      return askDvsa(registration, false);
    }

    const hint = ERROR_HINTS[code];
    console.error(`[mot] DVSA refused the request (HTTP ${response.status}, ${code})${hint ? `: ${hint}` : ""}`);
    return { status: "unavailable" };
  }

  /**
   * @param registration upper case, no spaces
   * @param visitorId    identifies the visitor for rate limiting, usually their IP address
   */
  return async function lookupVehicle(
    registration: string,
    visitorId: string,
  ): Promise<VehicleLookup> {
    if (!isValidRegistration(registration)) return { status: "invalid" };

    const cached = cache.get(registration);
    if (cached && cached.expiresAt > now()) return cached.result;

    if (missing.length > 0) {
      console.error(`[mot] not set up: ${missing.join(", ")} missing from the settings`);
      return { status: "unavailable" };
    }
    if (!visitors.take(visitorId)) return { status: "too_many" };
    if (!(await waitForSlot())) return { status: "unavailable" };

    const result = await askDvsa(registration);
    if (result.status === "found") remember(registration, result, FOUND_TTL_MS);
    if (result.status === "not_found") remember(registration, result, NOT_FOUND_TTL_MS);
    return result;
  };
}

function setting(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

let shared: { lookup: ReturnType<typeof createVehicleLookup>; signature: string } | undefined;

/** The lookup used by the site, configured from the environment. */
export function lookupVehicle(registration: string, visitorId: string): Promise<VehicleLookup> {
  const settings = {
    clientId: setting("MOT_CLIENT_ID"),
    clientSecret: setting("MOT_CLIENT_SECRET"),
    apiKey: setting("MOT_API_KEY"),
    tokenUrl: setting("MOT_TOKEN_URL"),
    scope: setting("MOT_SCOPE_URL") ?? MOT_DEFAULT_SCOPE,
  };

  // Rebuilt when the settings change while the server is running, which Next.js
  // allows in development, so an edited value takes effect without a restart.
  const signature = JSON.stringify(settings);
  if (!shared || shared.signature !== signature) {
    shared = { lookup: createVehicleLookup(settings), signature };
  }
  return shared.lookup(registration, visitorId);
}
