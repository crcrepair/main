"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { REGISTRATION_COOKIE, registrationCookieOptions } from "@/lib/booking-cookie";
import { cleanRegistrationInput } from "@/lib/registration";

/** Where the booking section is on the home page. */
const BOOKING_SECTION = "/#book";

/** Remembers the registration that was typed, then shows the booking section. */
export async function startBooking(formData: FormData) {
  const typed = formData.get("reg");
  const registration = cleanRegistrationInput(typeof typed === "string" ? typed : "");

  const cookieStore = await cookies();
  if (registration) {
    cookieStore.set(REGISTRATION_COOKIE, registration, registrationCookieOptions);
  } else {
    cookieStore.delete(REGISTRATION_COOKIE);
  }
  redirect(BOOKING_SECTION);
}

/** Forgets the registration so a different one can be entered. */
export async function changeRegistration() {
  const cookieStore = await cookies();
  cookieStore.delete(REGISTRATION_COOKIE);
  redirect(BOOKING_SECTION);
}
