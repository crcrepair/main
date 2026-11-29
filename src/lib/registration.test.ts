import { describe, expect, it } from "vitest";
import { cleanRegistrationInput, formatRegistration, isValidRegistration } from "./registration";

describe("cleanRegistrationInput", () => {
  it("upper-cases and removes spaces and punctuation", () => {
    expect(cleanRegistrationInput(" ab12 cde ")).toBe("AB12CDE");
    expect(cleanRegistrationInput("ab-12.cde")).toBe("AB12CDE");
  });

  it("keeps at most eight characters", () => {
    expect(cleanRegistrationInput("AB12CDEFGH")).toBe("AB12CDEF");
  });

  it("returns an empty string when nothing usable was typed", () => {
    expect(cleanRegistrationInput("  !!  ")).toBe("");
  });
});

describe("isValidRegistration", () => {
  it.each(["AB12CDE", "G4BVE", "L2WPS", "ABC123D", "A1", "1234AB"])("accepts %s", (reg) => {
    expect(isValidRegistration(reg)).toBe(true);
  });

  it.each([
    ["A", "too short"],
    ["AB12CDEF", "too long"],
    ["ABCDEFG", "no digits"],
    ["1234567", "no letters"],
    ["ab12cde", "lower case"],
    ["AB12 CDE", "contains a space"],
    ["", "empty"],
  ])("rejects %s (%s)", (reg) => {
    expect(isValidRegistration(reg)).toBe(false);
  });
});

describe("formatRegistration", () => {
  it.each([
    ["AB12CDE", "AB12 CDE"],
    ["G4BVE", "G4 BVE"],
    ["L2WPS", "L2 WPS"],
    ["ABC123D", "ABC 123D"],
    ["ABC1234", "ABC 1234"],
    ["1234AB", "1234 AB"],
  ])("writes %s as %s", (reg, shown) => {
    expect(formatRegistration(reg)).toBe(shown);
  });

  it("leaves anything it does not recognise unchanged", () => {
    expect(formatRegistration("A1B2C3")).toBe("A1B2C3");
  });
});
