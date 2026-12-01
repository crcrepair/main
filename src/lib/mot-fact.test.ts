import { describe, expect, it } from "vitest";
import { dateInUk, longDate, motFact } from "./mot-fact";

describe("longDate", () => {
  it("writes a date the way it is said in the UK", () => {
    expect(longDate("2027-06-17")).toBe("17 June 2027");
    expect(longDate("2026-01-01")).toBe("1 January 2026");
  });
});

describe("dateInUk", () => {
  it("uses the UK's date, not the server's", () => {
    // 23:30 UTC on 30 June is already 1 July in the UK during summer time.
    expect(dateInUk(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
    expect(dateInUk(new Date("2026-12-31T23:30:00Z"))).toBe("2026-12-31");
  });
});

describe("motFact", () => {
  const today = "2026-12-01";

  it("says when a current MOT expires", () => {
    expect(motFact("2027-06-17", undefined, today)).toEqual(["MOT expires", "17 June 2027"]);
  });

  it("treats an MOT as still valid on its expiry date", () => {
    expect(motFact("2026-12-01", undefined, today)).toEqual(["MOT expires", "1 December 2026"]);
  });

  it("says when an MOT has already expired", () => {
    expect(motFact("2026-11-30", undefined, today)).toEqual(["MOT expired", "30 November 2026"]);
  });

  it("says when a new car's first MOT is due", () => {
    expect(motFact(undefined, "2029-01-14", today)).toEqual(["First MOT due", "14 January 2029"]);
  });

  it("has no value when DVSA holds neither date", () => {
    expect(motFact(undefined, undefined, today)[1]).toBeUndefined();
  });
});
