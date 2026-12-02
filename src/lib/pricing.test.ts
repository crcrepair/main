import { describe, expect, it } from "vitest";
import { formatPrice, makeExtraPerWheel, priceBooking } from "./pricing";

describe("priceBooking", () => {
  it("charges £10 a wheel for the basic service on an ordinary make", () => {
    const quote = priceBooking({ make: "FORD", serviceId: "painted", wheels: 4, additionIds: [] });

    expect(quote.perWheel).toBe(1000);
    expect(quote.wheelsTotal).toBe(4000);
  });

  it("adds £10 a wheel for diamond cut", () => {
    const quote = priceBooking({ make: "FORD", serviceId: "diamond-cut", wheels: 1, additionIds: [] });

    expect(quote.perWheel).toBe(2000);
  });

  it("adds £20 a wheel for a Porsche", () => {
    const quote = priceBooking({ make: "PORSCHE", serviceId: "painted", wheels: 1, additionIds: [] });

    expect(quote.perWheel).toBe(3000);
  });

  it("combines the base, the service and the make, then multiplies by the wheels", () => {
    const quote = priceBooking({
      make: "PORSCHE",
      serviceId: "diamond-cut",
      wheels: 4,
      additionIds: [],
    });

    expect(quote.perWheel).toBe(4000); // £10 base + £10 diamond cut + £20 Porsche
    expect(quote.wheelsTotal).toBe(16000);
    expect(quote.subtotal).toBe(16000);
    expect(quote.vat).toBe(3200);
    expect(quote.total).toBe(19200);
  });

  it("charges each addition once per booking, not per wheel", () => {
    const quote = priceBooking({
      make: "FORD",
      serviceId: "painted",
      wheels: 4,
      additionIds: ["welding", "cracked"],
    });

    expect(quote.additions.map((addition) => addition.price)).toEqual([3000, 3500]);
    expect(quote.subtotal).toBe(4000 + 3000 + 3500);
  });

  it("adds 20% VAT on top of everything", () => {
    const quote = priceBooking({
      make: "BMW",
      serviceId: "diamond-cut",
      wheels: 4,
      additionIds: ["welding"],
    });

    expect(quote.subtotal).toBe(13000); // 4 × (£10 + £10 + £5) + £30
    expect(quote.vat).toBe(2600);
    expect(quote.total).toBe(15600);
  });

  it("refuses a number of wheels outside 1 to 4", () => {
    expect(() =>
      priceBooking({ make: "FORD", serviceId: "painted", wheels: 5, additionIds: [] }),
    ).toThrow();
    expect(() =>
      priceBooking({ make: "FORD", serviceId: "painted", wheels: 0, additionIds: [] }),
    ).toThrow();
  });
});

describe("makeExtraPerWheel", () => {
  it("matches the make however it is written", () => {
    expect(makeExtraPerWheel("Porsche")).toBe(2000);
    expect(makeExtraPerWheel(" porsche ")).toBe(2000);
    expect(makeExtraPerWheel("Mercedes-Benz")).toBe(800);
  });

  it("adds nothing for a make that is not listed", () => {
    expect(makeExtraPerWheel("FORD")).toBe(0);
    expect(makeExtraPerWheel("")).toBe(0);
  });
});

describe("formatPrice", () => {
  it("writes pence as pounds", () => {
    expect(formatPrice(49200)).toBe("£492.00");
    expect(formatPrice(1050)).toBe("£10.50");
    expect(formatPrice(123456)).toBe("£1,234.56");
  });
});
