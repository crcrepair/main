/**
 * The registration a visitor is booking for is remembered in a cookie rather
 * than the page address, so it never ends up in server logs or browser history.
 */
export const REGISTRATION_COOKIE = "booking_reg";

export const registrationCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 2 * 60 * 60, // two hours
} as const;
