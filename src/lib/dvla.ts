import "server-only";

import { createRateLimiter } from "@/lib/rate-limit";
import { isValidRegistration } from "@/lib/registration";

/**
 * Looks up a vehicle from its registration, using DVLA's Vehicle Enquiry
 * Service. Only the make, year of manufacture and fuel type are read from
 * DVLA's answer; nothing else it returns is kept or passed on.
 *
 * Configuration (environment variables, server side only):
 *   DVLA_API_KEY  the key issued by DVLA
 *   DVLA_API_URL  optional; defaults to the live service
 */

export const DVLA_LIVE_URL =
  "https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles";

/** DVLA's test service lives on a "uat." address and only knows test registrations. */
export function isDvlaTestUrl(url: string): boolean {
  try {
    return new URL(url).hostname.startsWith("uat.");
  } catch {
    return false;
  }
}

export type VehicleLookup =
  /**
   * DVLA knows the vehicle. `make` is as DVLA holds it, for example "BMW".
   * `year` and `fuelType` are left out when DVLA does not hold them.
   */
  | { status: "found"; make: string; year?: number; fuelType?: string }
  /** DVLA has no vehicle, or no make, for this registration. */
  | { status: "not_found" }
  /** Not a registration DVLA accepts. */
  | { status: "invalid" }
  /** This visitor has checked too many registrations in a short time. */
  | { status: "too_many" }
  /** DVLA could not be reached, refused the key, or is overloaded. */
  | { status: "unavailable" };

type Settings = {
  apiUrl: string;
  apiKey: string | undefined;
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

const FOUND_TTL_MS = 24 * 60 * 60 * 1000;
const NOT_FOUND_TTL_MS = 5 * 60 * 1000;
const MAX_CACHED = 2000;

/** DVLA allows 2 requests a second for each key, so calls are spaced 500ms apart. */
const MIN_GAP_MS = 500;
/** If the queue for DVLA is longer than this, give up instead of making people wait. */
const MAX_QUEUE_MS = 3000;
const REQUEST_TIMEOUT_MS = 8000;

/** New registrations one visitor may check in ten minutes. */
const VISITOR_LIMIT = 30;
const VISITOR_WINDOW_MS = 10 * 60 * 1000;

/** DVLA writes fuel types in capitals ("PETROL", "HYBRID ELECTRIC"). This makes them readable. */
function readableFuelType(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const fuel = value.trim().toLowerCase();
  if (fuel === "electricity") return "Electric";
  return fuel.charAt(0).toUpperCase() + fuel.slice(1);
}

/** A four-digit year DVLA could plausibly hold, or nothing. */
function plausibleYear(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value >= 1880 && value <= 2100
    ? value
    : undefined;
}

export function createVehicleLookup(settings: Settings) {
  const {
    apiUrl,
    apiKey,
    fetchFn = fetch,
    now = Date.now,
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = settings;

  // Named in every log line, so the server log shows which DVLA service answered.
  const service = isDvlaTestUrl(apiUrl) ? "test" : "live";

  const cache = new Map<string, { result: VehicleLookup; expiresAt: number }>();
  const visitors = createRateLimiter({ limit: VISITOR_LIMIT, windowMs: VISITOR_WINDOW_MS, now });
  let nextFreeSlot = 0;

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

  async function askDvla(registration: string): Promise<VehicleLookup> {
    let response: Response;
    try {
      response = await fetchFn(apiUrl, {
        method: "POST",
        headers: {
          "x-api-key": apiKey ?? "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        // DVLA treats the registration as sensitive, so it travels in the body, never the URL.
        body: JSON.stringify({ registrationNumber: registration }),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      console.error(`[dvla] no answer from the ${service} service`);
      return { status: "unavailable" };
    }

    if (response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      const vehicle = (typeof body === "object" && body !== null ? body : {}) as Record<
        string,
        unknown
      >;
      const make = vehicle.make;
      if (typeof make === "string" && make.trim() !== "") {
        console.log(`[dvla] ${service} service: vehicle found`);
        const year = plausibleYear(vehicle.yearOfManufacture);
        const fuelType = readableFuelType(vehicle.fuelType);
        return {
          status: "found",
          make: make.trim(),
          ...(year !== undefined && { year }),
          ...(fuelType !== undefined && { fuelType }),
        };
      }
      console.log(`[dvla] ${service} service: vehicle has no make recorded`);
      return { status: "not_found" };
    }
    if (response.status === 404) {
      console.log(`[dvla] ${service} service: no vehicle with that registration (HTTP 404)`);
      return { status: "not_found" };
    }
    if (response.status === 400) {
      console.log(`[dvla] ${service} service: registration rejected as invalid (HTTP 400)`);
      return { status: "invalid" };
    }

    if (response.status === 401 || response.status === 403) {
      console.error(
        `[dvla] ${service} service refused the key (HTTP ${response.status}). ` +
          `Check that DVLA_API_KEY is the key for the ${service} service.`,
      );
    } else if (response.status === 429) {
      console.error(`[dvla] ${service} service: too many requests (HTTP 429)`);
    } else {
      console.error(`[dvla] ${service} service error (HTTP ${response.status})`);
    }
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

    if (!apiKey) {
      console.error("[dvla] DVLA_API_KEY is not set");
      return { status: "unavailable" };
    }
    if (!visitors.take(visitorId)) return { status: "too_many" };
    if (!(await waitForSlot())) return { status: "unavailable" };

    const result = await askDvla(registration);
    if (result.status === "found") remember(registration, result, FOUND_TTL_MS);
    if (result.status === "not_found") remember(registration, result, NOT_FOUND_TTL_MS);
    return result;
  };
}

function configuredUrl(): string {
  // Empty means live. Stray spaces or a trailing slash are forgiven.
  const address = (process.env.DVLA_API_URL ?? "").trim().replace(/\/+$/, "");
  return address || DVLA_LIVE_URL;
}

/** True when the site is set up to use DVLA's test service instead of the live one. */
export function usesDvlaTestService(): boolean {
  return isDvlaTestUrl(configuredUrl());
}

let shared:
  | { lookup: ReturnType<typeof createVehicleLookup>; apiUrl: string; apiKey: string | undefined }
  | undefined;

/** The lookup used by the site, configured from the environment. */
export function lookupVehicle(registration: string, visitorId: string): Promise<VehicleLookup> {
  const apiUrl = configuredUrl();
  const apiKey = process.env.DVLA_API_KEY?.trim();

  // Rebuilt when the settings change while the server is running, which Next.js
  // allows in development, so an edited key takes effect without a restart.
  if (!shared || shared.apiUrl !== apiUrl || shared.apiKey !== apiKey) {
    shared = { lookup: createVehicleLookup({ apiUrl, apiKey }), apiUrl, apiKey };
  }
  return shared.lookup(registration, visitorId);
}
