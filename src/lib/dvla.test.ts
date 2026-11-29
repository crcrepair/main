import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createVehicleLookup, isDvlaTestUrl } from "./dvla";

const API_URL = "https://dvla.test/vehicles";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A lookup wired to a fake DVLA and a clock the test controls. */
function setup(respond: () => Response | Promise<Response>, apiKey: string | undefined = "test-key") {
  const clock = { time: 1_000_000 };
  const fetchFn = vi.fn<typeof fetch>(async () => respond());
  const sleep = vi.fn(async (ms: number) => {
    clock.time += ms;
  });
  const lookup = createVehicleLookup({
    apiUrl: API_URL,
    apiKey,
    fetchFn,
    now: () => clock.time,
    sleep,
  });
  return { lookup, fetchFn, sleep, clock };
}

beforeEach(() => {
  // Each lookup writes one line to the server log; keep test output quiet.
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("isDvlaTestUrl", () => {
  it("recognises DVLA's test address", () => {
    expect(
      isDvlaTestUrl("https://uat.driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles"),
    ).toBe(true);
  });

  it("treats the live address, and anything unreadable, as live", () => {
    expect(
      isDvlaTestUrl("https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles"),
    ).toBe(false);
    expect(isDvlaTestUrl("not a url")).toBe(false);
  });
});

describe("lookupVehicle", () => {
  it("returns only the make, year and fuel type from DVLA's answer", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, {
        registrationNumber: "AB12CDE",
        make: "BMW",
        yearOfManufacture: 2015,
        fuelType: "DIESEL",
        colour: "BLUE",
        taxStatus: "Taxed",
        motStatus: "Valid",
      }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({
      status: "found",
      make: "BMW",
      year: 2015,
      fuelType: "Diesel",
    });
  });

  it.each([
    ["PETROL", "Petrol"],
    ["HYBRID ELECTRIC", "Hybrid electric"],
    ["ELECTRICITY", "Electric"],
    ["GAS BI-FUEL", "Gas bi-fuel"],
  ])("writes the fuel type %s as %s", async (fromDvla, shown) => {
    const { lookup } = setup(() => jsonResponse(200, { make: "FORD", fuelType: fromDvla }));

    expect(await lookup("AB12CDE", "visitor")).toMatchObject({ fuelType: shown });
  });

  it("leaves out a year or fuel type DVLA does not hold", async () => {
    const { lookup } = setup(() =>
      jsonResponse(200, { make: "FORD", yearOfManufacture: " ", fuelType: "" }),
    );

    expect(await lookup("AB12CDE", "visitor")).toStrictEqual({ status: "found", make: "FORD" });
  });

  it("sends the registration in the body with the key in the x-api-key header", async () => {
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AB12CDE", "visitor");

    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(API_URL);
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ registrationNumber: "AB12CDE" }));
    expect(new Headers(init?.headers).get("x-api-key")).toBe("test-key");
  });

  it("does not call DVLA for something that is not a registration", async () => {
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "FORD" }));

    expect(await lookup("NOTAREG", "visitor")).toEqual({ status: "invalid" });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([
    [404, "not_found"],
    [400, "invalid"],
    [401, "unavailable"],
    [403, "unavailable"],
    [429, "unavailable"],
    [500, "unavailable"],
    [503, "unavailable"],
  ])("maps HTTP %i to %s", async (status, expected) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup } = setup(() => jsonResponse(status, { errors: [{ title: "x" }] }));

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: expected });
  });

  it("treats a vehicle with no make as not found", async () => {
    const { lookup } = setup(() => jsonResponse(200, { registrationNumber: "AB12CDE" }));

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "not_found" });
  });

  it("reports unavailable when DVLA cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup } = setup(() => {
      throw new TypeError("fetch failed");
    });

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
  });

  it("reports unavailable without calling DVLA when no key is configured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "FORD" }), "");

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("never writes the key or the registration to the log", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const info = vi.spyOn(console, "log").mockImplementation(() => {});
    const answers = [
      jsonResponse(403, { Message: "denied" }),
      jsonResponse(200, { make: "BMW", yearOfManufacture: 2015, fuelType: "DIESEL" }),
    ];
    const { lookup } = setup(() => answers.shift()!);

    await lookup("AB12CDE", "visitor");
    await lookup("AB12CDE", "visitor");

    const output = [...errors.mock.calls, ...info.mock.calls].flat().join(" ");
    expect(output).toContain("refused the key");
    expect(output).toContain("vehicle found");
    expect(output).not.toContain("test-key");
    expect(output).not.toContain("AB12CDE");
    expect(output).not.toContain("BMW");
    expect(output).not.toContain("2015");
    expect(output.toLowerCase()).not.toContain("diesel");
  });

  it("says in the log which DVLA service answered", async () => {
    const info = vi.spyOn(console, "log").mockImplementation(() => {});
    const lookup = createVehicleLookup({
      apiUrl: "https://uat.driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles",
      apiKey: "test-key",
      fetchFn: async () => jsonResponse(404, {}),
    });

    await lookup("AB12CDE", "visitor");

    expect(info.mock.calls.flat().join(" ")).toContain("[dvla] test service: no vehicle");
  });

  it("asks DVLA once for a registration it has already found", async () => {
    const { lookup, fetchFn } = setup(() => jsonResponse(200, { make: "AUDI" }));

    await lookup("AB12CDE", "visitor");
    expect(await lookup("AB12CDE", "someone-else")).toEqual({ status: "found", make: "AUDI" });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("asks again after a failure, so a brief outage is not remembered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const answers = [jsonResponse(503, {}), jsonResponse(200, { make: "AUDI" })];
    const { lookup, fetchFn } = setup(() => answers.shift()!);

    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "unavailable" });
    expect(await lookup("AB12CDE", "visitor")).toEqual({ status: "found", make: "AUDI" });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("spaces calls 500ms apart to stay inside DVLA's limit of two a second", async () => {
    const { lookup, sleep } = setup(() => jsonResponse(200, { make: "FORD" }));

    await lookup("AA11AAA", "visitor");
    await lookup("BB22BBB", "visitor");

    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(500);
  });

  it("gives up instead of queueing for more than three seconds", async () => {
    // A clock that never moves makes every call join the same queue.
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse(200, { make: "FORD" }));
    const lookup = createVehicleLookup({
      apiUrl: API_URL,
      apiKey: "test-key",
      fetchFn,
      now: () => 0,
      sleep: async () => {},
    });

    const results = [];
    for (let i = 0; i < 9; i++) {
      results.push(await lookup(`AA1${i}AAA`, `visitor-${i}`));
    }

    expect(results.slice(0, 7).every((result) => result.status === "found")).toBe(true);
    expect(results.slice(7)).toEqual([{ status: "unavailable" }, { status: "unavailable" }]);
    expect(fetchFn).toHaveBeenCalledTimes(7);
  });

  it("stops one visitor after 30 new registrations in ten minutes", async () => {
    const { lookup, fetchFn, clock } = setup(() => jsonResponse(200, { make: "FORD" }));
    const registration = (i: number) => `AA${String(i).padStart(2, "0")}AAA`;

    for (let i = 0; i < 30; i++) {
      expect((await lookup(registration(i), "greedy")).status).toBe("found");
    }
    expect(await lookup(registration(30), "greedy")).toEqual({ status: "too_many" });
    expect(await lookup(registration(31), "polite")).toEqual({ status: "found", make: "FORD" });
    expect(fetchFn).toHaveBeenCalledTimes(31);

    clock.time += 10 * 60 * 1000;
    expect((await lookup(registration(32), "greedy")).status).toBe("found");
  });
});
