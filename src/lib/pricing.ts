/**
 * SAMPLE prices and options for the booking form.
 *
 * Everything in this file is placeholder data so the form can be tried out.
 * The real price list (by service, wheel size and customer group) will come
 * from the back office and replace it.
 *
 * Amounts are whole pence, so sums never pick up rounding errors.
 */

export const VAT_RATE = 0.2;

/** Charged for every wheel, whatever the car or service. */
export const BASE_PER_WHEEL = 1000;

export const WHEEL_SIZES = ['16"', '17"', '18"', '19"', '20"', '21"+'] as const;

export const WHEEL_COUNTS = [1, 2, 3, 4] as const;

/** Each service adds its own amount per wheel on top of the base price. */
export const SERVICES = [
  { id: "painted", label: "Painted finish", extraPerWheel: 0 },
  { id: "powder-coat", label: "Powder coating", extraPerWheel: 500 },
  { id: "diamond-cut", label: "Diamond cut", extraPerWheel: 1000 },
  { id: "custom-colour", label: "Custom colour", extraPerWheel: 1500 },
] as const;

/**
 * Some makes cost more per wheel. Names are written as DVSA writes them.
 * A make that is not listed adds nothing.
 */
export const MAKE_EXTRA_PER_WHEEL: Record<string, number> = {
  PORSCHE: 2000,
  "LAND ROVER": 1000,
  "MERCEDES-BENZ": 800,
  AUDI: 500,
  BMW: 500,
};

/** Extra work, charged once per booking. */
export const ADDITIONS = [
  { id: "welding", label: "Needs welding", price: 3000 },
  { id: "cracked", label: "Cracked", price: 3500 },
  { id: "broken", label: "Broken", price: 4500 },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export type AdditionId = (typeof ADDITIONS)[number]["id"];

export type BookingChoice = {
  /** The make of the car, as DVSA holds it. */
  make: string;
  serviceId: ServiceId;
  wheels: number;
  additionIds: readonly AdditionId[];
};

export type Quote = {
  serviceLabel: string;
  perWheel: number;
  wheels: number;
  wheelsTotal: number;
  additions: { id: AdditionId; label: string; price: number }[];
  subtotal: number;
  vat: number;
  total: number;
};

export function makeExtraPerWheel(make: string): number {
  return MAKE_EXTRA_PER_WHEEL[make.trim().toUpperCase()] ?? 0;
}

/** Works out the price of a booking. VAT is added on top of every job. */
export function priceBooking(choice: BookingChoice): Quote {
  const service = SERVICES.find((candidate) => candidate.id === choice.serviceId);
  if (!service) throw new Error(`Unknown service: ${choice.serviceId}`);
  if (!Number.isInteger(choice.wheels) || choice.wheels < 1 || choice.wheels > 4) {
    throw new Error(`Wheels must be 1 to 4, not ${choice.wheels}`);
  }

  const perWheel = BASE_PER_WHEEL + service.extraPerWheel + makeExtraPerWheel(choice.make);
  const wheelsTotal = perWheel * choice.wheels;
  const additions = ADDITIONS.filter((addition) => choice.additionIds.includes(addition.id)).map(
    ({ id, label, price }) => ({ id, label, price }),
  );
  const subtotal = wheelsTotal + additions.reduce((sum, addition) => sum + addition.price, 0);
  const vat = Math.round(subtotal * VAT_RATE);

  return {
    serviceLabel: service.label,
    perWheel,
    wheels: choice.wheels,
    wheelsTotal,
    additions,
    subtotal,
    vat,
    total: subtotal + vat,
  };
}

const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** Writes an amount in pence as "£492.00". */
export function formatPrice(pence: number): string {
  return pounds.format(pence / 100);
}
