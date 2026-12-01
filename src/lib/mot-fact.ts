/** One labelled detail about a car. A detail with no value is not shown. */
export type Fact = [label: string, value: string | number | undefined];

/** Writes a YYYY-MM-DD date as "17 June 2027". */
export function longDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** The date in the UK at the given moment, as YYYY-MM-DD. */
export function dateInUk(moment: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(moment);
}

/**
 * The MOT line for a car: when its MOT expires, when it expired, or, for a car
 * too new to have been tested, when its first MOT is due.
 *
 * @param today the current UK date as YYYY-MM-DD
 */
export function motFact(
  expiryDate: string | undefined,
  firstDueDate: string | undefined,
  today: string,
): Fact {
  if (expiryDate) {
    // An MOT is valid up to and including its expiry date.
    return [expiryDate < today ? "MOT expired" : "MOT expires", longDate(expiryDate)];
  }
  if (firstDueDate) return ["First MOT due", longDate(firstDueDate)];
  return ["MOT expires", undefined];
}
