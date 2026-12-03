import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense, cache } from "react";
import { changeRegistration } from "@/actions/booking";
import { BookingForm } from "@/components/booking-form";
import { RegForm } from "@/components/reg-form";
import { ShowAfterSubmit } from "@/components/show-after-submit";
import { REGISTRATION_COOKIE } from "@/lib/booking-cookie";
import { type BookingDay, sampleDays } from "@/lib/booking-slots";
import { dateInUk, motFact } from "@/lib/mot-fact";
import { formatRegistration, isValidRegistration } from "@/lib/registration";
import { lookupVehicle } from "@/lib/vehicle-lookup";

const steps = [
  { title: "Enter your registration", body: "We find the make and model of your car." },
  { title: "Choose what your wheels need", body: "Wheel size, service and any repairs." },
  { title: "See your price and pick a time", body: "Then book the date that suits you." },
];

/**
 * The booking section of the home page: the registration on the left,
 * the booking form on the right.
 *
 * The heading and the steps are the same for everyone. The registration and
 * the form depend on who is asking, so they are worked out for each visit and
 * a plain, switched-off copy holds their place until they arrive.
 */
export function BookOnline() {
  return (
    <section id="book" className="book" aria-labelledby="book-title">
      <div className="shell book-grid">
        <div className="book-intro">
          <h2 id="book-title" className="display book-title">
            Book online
          </h2>
          <p className="book-lead">
            Start with your number plate. Once we have found your car, the price appears as you
            choose.
          </p>

          <Suspense
            fallback={
              <div inert>
                <RegForm submitLabel="Find my car" />
              </div>
            }
          >
            <YourRegistration />
          </Suspense>

          <div id="how-it-works" className="book-steps">
            <h3 className="book-steps-title">How it works</h3>
            <ol>
              {steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <span>{step.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <Suspense
          fallback={
            <div inert>
              <BookingForm car={null} days={[]} />
            </div>
          }
        >
          <YourBookingForm />
        </Suspense>
      </div>
    </section>
  );
}

type Visit = {
  days: BookingDay[];
  car:
    | { status: "none" }
    | { status: "problem"; registration: string; message: string }
    | {
        status: "found";
        registration: string;
        make: string;
        model?: string;
        details: string[];
      };
};

/**
 * What this visitor has so far: the registration they entered, if any, and the
 * car it belongs to. Both halves of the section ask, and the work is done once.
 */
const currentVisit = cache(async (): Promise<Visit> => {
  // Wait for a real visit. Without this, Next.js would also run the lookup
  // when it prefetches the page in the background.
  await connection();

  const today = dateInUk(new Date());
  const days = sampleDays(today);
  const registration = (await cookies()).get(REGISTRATION_COOKIE)?.value;

  if (!registration) {
    return { days, car: { status: "none" } };
  }

  const shown = formatRegistration(registration);
  const problem = (message: string): Visit => ({
    days,
    car: { status: "problem", registration: shown, message },
  });
  const notARegistration = `${shown} is not a UK registration. Enter it as it appears on the plate, for example AB12 CDE.`;

  if (!isValidRegistration(registration)) {
    return problem(notARegistration);
  }

  const result = await lookupVehicle(registration, await visitorId());

  switch (result.status) {
    case "found": {
      const [motLabel, motDate] = motFact(result.motExpiryDate, result.firstMotDueDate, today);
      const details = [result.year, result.colour, motDate && `${motLabel} ${motDate}`]
        .filter(Boolean)
        .map(String);

      return {
        days,
        car: {
          status: "found",
          registration: shown,
          make: result.make,
          model: result.model,
          details,
        },
      };
    }
    case "not_found":
      return problem(
        `We could not find a vehicle with the registration ${shown}. Check it and enter it again.`,
      );
    case "invalid":
      return problem(notARegistration);
    case "too_many":
      return problem(
        "Too many registrations have been checked from this connection. Wait ten minutes, then try again.",
      );
    case "unavailable":
      return problem(
        "The vehicle lookup is not answering, so we could not find your car. Try again in a minute.",
      );
  }
});

/** Left side: the plate to fill in, or the car that was found. */
async function YourRegistration() {
  const { car } = await currentVisit();

  return (
    <>
      {/* The plate box in the hero sends its visitor here for the answer. */}
      <ShowAfterSubmit id="book" />
      <RegistrationOrCar car={car} />
    </>
  );
}

function RegistrationOrCar({ car }: { car: Visit["car"] }) {
  if (car.status === "none") {
    return <RegForm submitLabel="Find my car" />;
  }
  if (car.status === "problem") {
    return <RegForm submitLabel="Find my car" defaultValue={car.registration} error={car.message} />;
  }

  return (
    <div className="book-car">
      <p className="reg-label">Your car</p>
      <div className="bk-reg">
        <span className="plate plate-static bk-plate">{car.registration}</span>
        <span className="bk-found">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4.5 12.5l5 5L19.5 7" />
          </svg>
          {car.make}
          {car.model ? ` ${car.model}` : ""} found
        </span>
        <form action={changeRegistration}>
          <button type="submit" className="bk-change">
            Change
          </button>
        </form>
      </div>
      {car.details.length > 0 && <p className="bk-details">{car.details.join(", ")}</p>}
    </div>
  );
}

/** Right side: the booking form. It shows prices once the car is known. */
async function YourBookingForm() {
  const { car, days } = await currentVisit();

  return (
    <BookingForm
      car={
        car.status === "found"
          ? { registration: car.registration, make: car.make, model: car.model }
          : null
      }
      days={days}
    />
  );
}

/** Best available identifier for the visitor: the address the request came from. */
async function visitorId(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
