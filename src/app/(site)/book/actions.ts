"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { REGISTRATION_COOKIE, registrationCookieOptions } from "@/lib/booking-cookie";
import { cleanRegistrationInput } from "@/lib/registration";

/** Remembers the registration that was typed, then opens the booking page. */
export async function startBooking(formData: FormData) {
  const typed = formData.get("reg");
  const registration = cleanRegistrationInput(typeof typed === "string" ? typed : "");

  const cookieStore = await cookies();
  if (registration) {
    cookieStore.set(REGISTRATION_COOKIE, registration, registrationCookieOptions);
  } else {
    cookieStore.delete(REGISTRATION_COOKIE);
  }
  redirect("/book");
}

/** Forgets the registration so a different one can be entered. */
export async function changeRegistration() {
  const cookieStore = await cookies();
  cookieStore.delete(REGISTRATION_COOKIE);
  redirect("/book");
}
