import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { changeRegistration } from "@/app/(site)/book/actions";
import { RegForm } from "@/components/reg-form";
import { REGISTRATION_COOKIE } from "@/lib/booking-cookie";
import { lookupVehicle, usesDvlaTestService } from "@/lib/dvla";
import { formatRegistration, isValidRegistration } from "@/lib/registration";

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
          <TestServiceNotice />
          <YourCar />
        </Suspense>
      </div>
    </div>
  );
}

/** Shown only while the site is set up to use DVLA's test service. */
async function TestServiceNotice() {
  await connection();
  if (!usesDvlaTestService()) return null;

  return (
    <p className="test-notice">
      <strong>Test mode.</strong> This site is connected to DVLA&apos;s test service, which only knows
      test plates such as AA19 AAA. Real plates need the live key.
    </p>
  );
}

/** Step one of a booking: the registration, and what DVLA holds for it. */
async function YourCar() {
  // Wait for a real visit. Without this, Next.js would also run the lookup
  // when it prefetches this page in the background.
  await connection();

  const registration = (await cookies()).get(REGISTRATION_COOKIE)?.value;

  if (!registration) {
    return <RegForm />;
  }

  const shown = formatRegistration(registration);

  if (!isValidRegistration(registration)) {
    return (
      <RegForm
        defaultValue={shown}
        error={`${shown} is not a UK registration. Enter it as it appears on the plate, for example AB12 CDE.`}
      />
    );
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
            {(result.year || result.fuelType) && (
              <dl className="car-facts">
                {result.year && (
                  <div>
                    <dt>Year</dt>
                    <dd>{result.year}</dd>
                  </div>
                )}
                {result.fuelType && (
                  <div>
                    <dt>Fuel</dt>
                    <dd>
                      <FuelType value={result.fuelType} />
                    </dd>
                  </div>
                )}
              </dl>
            )}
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
          error={`DVLA has no make listed for ${shown}. Check the registration and enter it again.`}
        />
      );

    case "invalid":
      return (
        <RegForm
          defaultValue={shown}
          error={`${shown} is not a UK registration. Enter it as it appears on the plate, for example AB12 CDE.`}
        />
      );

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
          error="The DVLA lookup is not answering, so we could not find the make of your car. Try again in a minute."
        />
      );
  }
}

/** The fuel type, with the word "hybrid" picked out in purple. */
function FuelType({ value }: { value: string }) {
  return value.split(/(hybrid)/i).map((part, index) =>
    part.toLowerCase() === "hybrid" ? (
      <span key={index} className="fuel-hybrid">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Best available identifier for the visitor: the address the request came from. */
async function visitorId(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
