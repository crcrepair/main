import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { changeRegistration } from "@/app/(site)/book/actions";
import { RegForm } from "@/components/reg-form";
import { REGISTRATION_COOKIE } from "@/lib/booking-cookie";
import { type Fact, dateInUk, motFact } from "@/lib/mot-fact";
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

/** Step one of a booking: the registration, and what DVSA holds for that vehicle. */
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
    case "found":
      return (
        <>
          <div className="car">
            <p className="car-label">Your car</p>
            <div className="car-row">
              <span className="plate plate-static">{shown}</span>
              <span className="display car-make">{result.make}</span>
            </div>
            <CarFacts
              facts={[
                ["Model", result.model],
                ["Year", result.year],
                ["Colour", result.colour],
                motFact(result.motExpiryDate, result.firstMotDueDate, dateInUk(new Date())),
              ]}
            />
            <form action={changeRegistration}>
              <button type="submit" className="btn-outline car-change">
                Change registration
              </button>
            </form>
          </div>
          <p className="book-next">
            Wheel size, service and booking time come next. That part is still being built.
          </p>
        </>
      );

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

/** The details under the plate. Anything DVSA does not hold is left out. */
function CarFacts({ facts }: { facts: Fact[] }) {
  const known = facts.filter(([, value]) => value !== undefined && value !== "");
  if (known.length === 0) return null;

  return (
    <dl className="car-facts">
      {known.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Best available identifier for the visitor: the address the request came from. */
async function visitorId(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
