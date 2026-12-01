import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createVehicleLookup } from "./vehicle-lookup";

const TOKEN_URL = "https://login.test/token";
const VEHICLE_URL = "https://mot.test/vehicles";

const CREDENTIALS = {
  clientId: "client-id",
  clientSecret: "client-secret",
  apiKey: "api-key",
  tokenUrl: TOKEN_URL,
  vehicleUrl: VEHICLE_URL,
};

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

type Vehicle = () => Response | Promise<Response>;

/** A lookup wired to a fake DVSA, a fake sign-in service and a clock the test controls. */
function setup(vehicle: Vehicle, options: { token?: () => Response; settings?: object } = {}) {
  const clock = { time: 1_000_000 };
  let issued = 0;
  const token =
    options.token ??
    (() => jsonResponse(200, { token_type: "Bearer", expires_in: 3600, access_token: `token-${++issued}` }));

  const fetchFn = vi.fn<typeof fetch>(async (url) =>
    String(url) === TOKEN_URL ? token() : vehicle(),
  );
  const sleep = vi.fn(async (ms: number) => {
    clock.time += ms;
  });
  const lookup = createVehicleLookup({
    ...CREDENTIALS,
    ...options.settings,
    fetchFn,
    now: () => clock.time,
    sleep,
  });

  const calls = (url: string) => fetchFn.mock.calls.filter(([called]) => String(called).startsWith(url));
  return { lookup, fetchFn, sleep, clock, tokenCalls: () => calls(TOKEN_URL), vehicleCalls: () => calls(VEHICLE_URL) };
}

beforeEach(() => {
  // Each lookup writes one line to the server log; keep test output quiet.
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what is read from DVSA's answer", () => {
  it("returns only the make, model, year, colour and MOT expiry of a vehicle with MOT tests", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, {
        registration: "AB12CDE",
        make: "BMW",
        model: "320",
        firstUsedDate: "2013-12-31",
        fuelType: "Petrol",
        primaryColour: "Blue",
        registrationDate: "2013-09-01",
        manufactureDate: "2013-12-31",
        engineSize: "1997",
        hasOutstandingRecall: "No",
        motTests: [
          {
            completedDate: "2026-06-18T15:21:00.000Z",
            testResult: "PASSED",
            expiryDate: "2027-06-17",
            odometerValue: "61234",
            motTestNumber: "123456789012",
            defects: [{ text: "Nearside front tyre worn close to legal limit", type: "ADVISORY" }],
          },
        ],
      }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({
      status: "found",
      make: "BMW",
      model: "320",
      year: 2013,
      colour: "Blue",
      motExpiryDate: "2027-06-17",
    });
  });

  it("takes the MOT expiry from the latest pass, whatever order the tests come in", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, {
        make: "FORD",
        motTests: [
          { completedDate: "2024-05-02T09:00:00.000Z", testResult: "PASSED", expiryDate: "2025-05-01" },
          { completedDate: "2026-05-20T09:00:00.000Z", testResult: "FAILED", expiryDate: null },
          { completedDate: "2026-05-21T09:00:00.000Z", testResult: "PASSED", expiryDate: "2027-05-20" },
          { completedDate: "2025-04-28T09:00:00.000Z", testResult: "PASSED", expiryDate: "2026-05-01" },
        ],
      }),
    );

    expect(await lookup("AB12CDE", "visitor")).toMatchObject({ motExpiryDate: "2027-05-20" });
  });

  it("leaves the MOT expiry out when the vehicle has never passed a test", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, { make: "FORD", motTests: [{ testResult: "FAILED", expiryDate: null }] }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({ status: "found", make: "FORD" });
  });

  it.each([
    ["Black", "Black"],
    ["SILVER", "Silver"],
    ["  multi-colour ", "Multi-colour"],
  ])("writes the colour %s as %s", async (fromDvsa, shown) => {
    const { lookup } = setup(() => jsonResponse(200, { make: "FORD", primaryColour: fromDvsa }));

    expect(await lookup("AB12CDE", "visitor")).toMatchObject({ colour: shown });
  });

  it("reads a newly registered vehicle, with the date its first MOT is due", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, {
        make: "FORD",
        model: "PUMA",
        manufactureYear: "2025",
        primaryColour: "Grey",
        registrationDate: "2026-01-15",
        motTestDueDate: "2029-01-14",
      }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({
      status: "found",
      make: "FORD",
      model: "PUMA",
      year: 2025,
      colour: "Grey",
      firstMotDueDate: "2029-01-14",
    });
  });

  it("falls back to the registration date, then the first-used date, for the year", async () => {
    const registered = setup(() => jsonResponse(200, { make: "KIA", registrationDate: "2019-03-01" }));
    const firstUsed = setup(() => jsonResponse(200, { make: "KIA", firstUsedDate: "2018-06-30" }));

    expect(await registered.lookup("AB12CDE", "visitor")).toMatchObject({ year: 2019 });
    expect(await firstUsed.lookup("AB12CDE", "visitor")).toMatchObject({ year: 2018 });
  });

  it("leaves out anything DVSA does not hold", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, {
        make: "FORD",
        model: null,
        manufactureDate: null,
        registrationDate: " ",
        primaryColour: "",
        motTests: [],
        motTestDueDate: "not a date",
      }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({ status: "found", make: "FORD" });
  });

  it("treats a vehicle with no make as not found", async () => {
    const { lookup } = setup(() => jsonResponse(200, { make: null, model: "FOCUS" }));

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "not_found" });
  });
});

describe("signing in", () => {
  it("exchanges the client ID and secret for a token, then sends the token and API key", async () => {
    const { lookup, tokenCalls, vehicleCalls } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AB12CDE", "visitor");

    const [, tokenInit] = tokenCalls()[0];
    const form = new URLSearchParams(String(tokenInit?.body));
    expect(tokenInit?.method).toBe("POST");
    expect(Object.fromEntries(form)).toEqual({
      grant_type: "client_credentials",
      client_id: "client-id",
      client_secret: "client-secret",
      scope: "https://tapi.dvsa.gov.uk/.default",
    });

    const [url, init] = vehicleCalls()[0];
    const headers = new Headers(init?.headers);
    expect(url).toBe(`${VEHICLE_URL}/AB12CDE`);
    expect(headers.get("Authorization")).toBe("Bearer token-1");
    expect(headers.get("X-API-Key")).toBe("api-key");
  });

  it("reuses the token for later lookups", async () => {
    const { lookup, tokenCalls, vehicleCalls } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AA11AAA", "visitor");
    await lookup("BB22BBB", "visitor");

    expect(tokenCalls()).toHaveLength(1);
    expect(vehicleCalls()).toHaveLength(2);
  });

  it("gets a new token shortly before the old one runs out", async () => {
    const { lookup, clock, tokenCalls, vehicleCalls } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AA11AAA", "visitor");
    clock.time += 3600 * 1000 - 30 * 1000; // 30 seconds of the hour left
    await lookup("BB22BBB", "visitor");

    expect(tokenCalls()).toHaveLength(2);
    expect(new Headers(vehicleCalls()[1][1]?.headers).get("Authorization")).toBe("Bearer token-2");
  });

  it("signs in only once when several lookups arrive together", async () => {
    const { lookup, tokenCalls } = setup(() => jsonResponse(200, { make: "FORD" }));

    await Promise.all([lookup("AA11AAA", "a"), lookup("BB22BBB", "b"), lookup("CC33CCC", "c")]);

    expect(tokenCalls()).toHaveLength(1);
  });

  it("replaces a token DVSA says has expired and tries once more", async () => {
    const answers = [
      jsonResponse(403, { errorCode: "MOTH-FB-02", errorMessage: "expired" }),
      jsonResponse(200, { make: "AUDI" }),
    ];
    const { lookup, tokenCalls } = setup(() => answers.shift()!);

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "found", make: "AUDI" });
    expect(tokenCalls()).toHaveLength(2);
  });

  it("reports unavailable when sign-in is refused, without asking DVSA", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup, vehicleCalls } = setup(() => jsonResponse(200, { make: "FORD" }), {
      token: () =>
        jsonResponse(401, { error: "invalid_client", error_description: "AADSTS7000215: bad secret" }),
    });

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
    expect(vehicleCalls()).toHaveLength(0);
    expect(errors.mock.calls.flat().join(" ")).toContain("invalid_client");
  });

  it("reports unavailable and names what is missing when a setting is not filled in", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "FORD" }), {
      settings: { clientSecret: undefined, apiKey: "" },
    });

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(errors.mock.calls.flat().join(" ")).toContain("MOT_CLIENT_SECRET, MOT_API_KEY");
  });
});

describe("answers other than a vehicle", () => {
  it("does not call DVSA for something that is not a registration", async () => {
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "FORD" }));

    expect(await lookup("NOTAREG", "visitor")).toEqual({ status: "invalid" });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([
    [404, "MOTH-NF-01", "not_found"],
    [400, "MOTH-IV-03", "invalid"],
    [403, "MOTH-FB-03", "unavailable"],
    [403, "MOTH-UA-01", "unavailable"],
    [429, "MOTH-RL-02", "unavailable"],
    [500, "MOTH-UN-01", "unavailable"],
  ])("maps HTTP %i (%s) to %s", async (status, errorCode, expected) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup } = setup(() => jsonResponse(status, { errorCode, errorMessage: "x" }));

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: expected });
  });

  it("explains an unrecognised API key in the log", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup } = setup(() => jsonResponse(403, { errorCode: "MOTH-FB-03" }));

    await lookup("AB12CDE", "visitor");

    expect(errors.mock.calls.flat().join(" ")).toContain("MOTH-FB-03): the API key is not recognised");
  });

  it("reports unavailable when DVSA cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup } = setup(() => {
      throw new TypeError("fetch failed");
    });

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
  });

  it("never writes credentials, the token, the registration or the vehicle to the log", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const info = vi.spyOn(console, "log").mockImplementation(() => {});
    const answers = [
      jsonResponse(403, { errorCode: "MOTH-FB-03", errorMessage: "key api-key not recognised for AB12CDE" }),
      jsonResponse(200, {
        make: "BMW",
        model: "320",
        manufactureDate: "2013-12-31",
        primaryColour: "Black",
        motTests: [{ testResult: "PASSED", expiryDate: "2027-06-17" }],
      }),
    ];
    const { lookup } = setup(() => answers.shift()!);

    await lookup("AB12CDE", "visitor");
    await lookup("AB12CDE", "visitor");

    const output = [...errors.mock.calls, ...info.mock.calls].flat().join(" ");
    expect(output).toContain("vehicle found");
    const hidden = ["client-id", "client-secret", "api-key", "token-1", "AB12CDE", "BMW", "320", "2013", "Black", "2027"];
    for (const secret of hidden) {
      expect(output).not.toContain(secret);
    }
  });
});

describe("looking after DVSA's limits", () => {
  it("asks DVSA once for a registration it has already found", async () => {
    const { lookup, vehicleCalls } = setup(() => jsonResponse(200, { make: "AUDI" }));

    await lookup("AB12CDE", "visitor");
    expect(await lookup("AB12CDE", "someone-else")).toEqual({ status: "found", make: "AUDI" });
    expect(vehicleCalls()).toHaveLength(1);
  });

  it("asks again after a failure, so a brief outage is not remembered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const answers = [jsonResponse(500, {}), jsonResponse(200, { make: "AUDI" })];
    const { lookup, vehicleCalls } = setup(() => answers.shift()!);

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "found", make: "AUDI" });
    expect(vehicleCalls()).toHaveLength(2);
  });

  it("spaces calls 100ms apart", async () => {
    const { lookup, sleep } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AA11AAA", "visitor");
    await lookup("BB22BBB", "visitor");

    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(100);
  });

  it("gives up instead of queueing for more than three seconds", async () => {
    // A clock that never moves makes every call join the same queue.
    const fetchFn = vi.fn<typeof fetch>(async (url) =>
      String(url) === TOKEN_URL
        ? jsonResponse(200, { expires_in: 3600, access_token: "token" })
        : jsonResponse(200, { make: "FORD" }),
    );
    const lookup = createVehicleLookup({ ...CREDENTIALS, fetchFn, now: () => 0, sleep: async () => {} });

    const results = [];
    for (let i = 0; i < 33; i++) {
      results.push(await lookup(`AA${String(i).padStart(2, "0")}AAA`, `visitor-${i}`));
    }

    expect(results.slice(0, 31).every((result) => result.status === "found")).toBe(true);
    expect(results.slice(31)).toEqual([{ status: "unavailable" }, { status: "unavailable" }]);
  });

  it("stops one visitor after 30 new registrations in ten minutes", async () => {
    const { lookup, clock, vehicleCalls } = setup(() => jsonResponse(200, { make: "FORD" }));
    const registration = (i: number) => `AA${String(i).padStart(2, "0")}AAA`;

    for (let i = 0; i < 30; i++) {
      expect((await lookup(registration(i), "greedy")).status).toBe("found");
    }
    expect(await lookup(registration(30), "greedy")).toEqual({ status: "too_many" });
    expect(await lookup(registration(31), "polite")).toEqual({ status: "found", make: "FORD" });
    expect(vehicleCalls()).toHaveLength(31);

    clock.time += 10 * 60 * 1000;
    expect((await lookup(registration(32), "greedy")).status).toBe("found");
  });
});
