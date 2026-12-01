/**
 * Helpers for UK vehicle registrations ("number plates").
 * A stored registration is always upper case with no spaces, as the vehicle lookup expects.
 */

/** Real registrations are at most 7 characters; keep one spare so typos stay visible. */
const MAX_INPUT_LENGTH = 8;

/** Upper-cases whatever was typed and drops spaces and punctuation. */
export function cleanRegistrationInput(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, MAX_INPUT_LENGTH);
}

/** Every UK registration is 2 to 7 letters and digits, with at least one of each. */
export function isValidRegistration(registration: string): boolean {
  return (
    /^[A-Z0-9]{2,7}$/.test(registration) && /[A-Z]/.test(registration) && /[0-9]/.test(registration)
  );
}

const DISPLAY_PATTERNS = [
  /^([A-Z]{2}[0-9]{2})([A-Z]{3})$/, // current style: AB12 CDE
  /^([A-Z][0-9]{1,3})([A-Z]{3})$/, // prefix style: A123 BCD
  /^([A-Z]{3})([0-9]{1,3}[A-Z])$/, // suffix style: ABC 123D
  /^([A-Z]{1,3})([0-9]{1,4})$/, // dateless: ABC 1234
  /^([0-9]{1,4})([A-Z]{1,3})$/, // dateless: 1234 ABC
];

/** Adds the space a plate is normally written with, for display only. */
export function formatRegistration(registration: string): string {
  for (const pattern of DISPLAY_PATTERNS) {
    const match = pattern.exec(registration);
    if (match) return `${match[1]} ${match[2]}`;
  }
  return registration;
}
