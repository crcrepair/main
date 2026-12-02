import { describe, expect, it } from "vitest";
import { sampleDays } from "./booking-slots";

describe("sampleDays", () => {
  it("starts the day after today", () => {
    // 1 December 2026 is a Tuesday.
    expect(sampleDays("2026-12-01", 1)).toEqual([{ date: "2026-12-02", label: "Wed 2 Dec" }]);
  });

  it("skips Saturday and Sunday", () => {
    // 3 December 2026 is a Thursday, so the weekend falls inside the next five days.
    expect(sampleDays("2026-12-03").map((day) => day.label)).toEqual([
      "Fri 4 Dec",
      "Mon 7 Dec",
      "Tue 8 Dec",
      "Wed 9 Dec",
      "Thu 10 Dec",
    ]);
  });

  it("carries on across the end of a year", () => {
    expect(sampleDays("2026-12-30", 3).map((day) => day.date)).toEqual([
      "2026-12-31",
      "2027-01-01",
      "2027-01-04",
    ]);
  });
});
