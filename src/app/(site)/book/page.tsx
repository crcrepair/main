import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { changeRegistration } from "@/app/(site)/book/actions";
import { BookingForm } from "@/components/booking-form";
import { RegForm } from "@/components/reg-form";
import { REGISTRATION_COOKIE } from "@/lib/booking-cookie";
import { sampleDays } from "@/lib/booking-slots";
import { dateInUk, motFact } from "@/lib/mot-fact";
import { formatRegistration, isValidRegistration } from "@/lib/registration";
import { lookupVehicle } from "@/lib/vehicle-lookup";

export const metadata: Metadata = {
  title: "Book online",
};

export default function BookPage() {
  return (
    <div className="page-dark flex-1">
      <div className="shell book-body">
        <h1 className="display book-title">Book online</h1>
        {/* The car depends on who is asking, so it is worked out for each request. */}
        <Suspense fallback={<p className="book-status">Finding your car</p>}>
          <YourCar />
        </Suspense>
      </div>
    </div>
  );
}

/**
 * The booking itself. It starts with the registration; once DVSA has found the
 * car, the rest of the form appears with the car filled in.
 */
async function YourCar() {
  // Wait for a real visit. Without this, Next.js would also run the lookup
  // when it prefetches this page in the background.
  await connection();

  const registration = (await cookies()).get(REGISTRATION_COOKIE)?.value;

  if (!registration) {
    return <RegForm />;
  }

  const shown = formatRegistration(registration);
  const notARegistration = `${shown} is not a UK registration. Enter it as it appears on the plate, for example AB12 CDE.`;

  if (!isValidRegistration(registration)) {
    return <RegForm defaultValue={shown} error={notARegistration} />;
  }

  const result = await lookupVehicle(registration, await visitorId());

  switch (result.status) {
    case "found": {
      const today = dateInUk(new Date());
      const [motLabel, motDate] = motFact(result.motExpiryDate, result.firstMotDueDate, today);
      const details = [result.year, result.colour, motDate && `${motLabel} ${motDate}`].filter(
        Boolean,
      );

      return (
        <BookingForm
          car={{ registration: shown, make: result.make, model: result.model }}
          days={sampleDays(today)}
        >
          <div className="bk-field">
            <p className="bk-label">Registration</p>
            <div className="bk-reg">
              <span className="plate plate-static bk-plate">{shown}</span>
              <span className="bk-found">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4.5 12.5l5 5L19.5 7" />
                </svg>
                {result.make}
                {result.model ? ` ${result.model}` : ""} found
              </span>
              <form action={changeRegistration}>
                <button type="submit" className="bk-change">
                  Change
                </button>
              </form>
            </div>
            {details.length > 0 && <p className="bk-details">{details.join(", ")}</p>}
          </div>
        </BookingForm>
      );
    }

    case "not_found":
      return (
        <RegForm
          defaultValue={shown}
          error={`We could not find a vehicle with the registration ${shown}. Check it and enter it again.`}
        />
      );

    case "invalid":
      return <RegForm defaultValue={shown} error={notARegistration} />;

    case "too_many":
      return (
        <RegForm
          defaultValue={shown}
          error="Too many registrations have been checked from this connection. Wait ten minutes, then try again."
        />
      );

    case "unavailable":
      return (
        <RegForm
          defaultValue={shown}
          error="The vehicle lookup is not answering, so we could not find your car. Try again in a minute."
        />
      );
  }
}

/** Best available identifier for the visitor: the address the request came from. */
async function visitorId(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
