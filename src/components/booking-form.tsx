"use client";

import { useId, useState } from "react";
import { type BookingDay, SAMPLE_TIMES } from "@/lib/booking-slots";
import {
  ADDITIONS,
  type AdditionId,
  SERVICES,
  type ServiceId,
  WHEEL_COUNTS,
  WHEEL_SIZES,
  formatPrice,
  priceBooking,
} from "@/lib/pricing";

type BookingFormProps = {
  /** The car found from the registration, or null until one has been confirmed. */
  car: {
    /** The registration as written on the plate, for example "AB12 CDE". */
    registration: string;
    make: string;
    model?: string;
  } | null;
  /** The days a customer can choose from. */
  days: BookingDay[];
};

/**
 * The booking form: wheel size, service, number of wheels, additions, date
 * and time.
 *
 * The price depends on the make of the car, so no price is shown anywhere
 * until the registration has been confirmed. The choices can still be made
 * first; they are kept when the car arrives.
 *
 * The options and prices are samples (see lib/pricing.ts and lib/booking-slots.ts),
 * and pressing Book does not save anything yet.
 */
export function BookingForm({ car, days }: BookingFormProps) {
  const [size, setSize] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<ServiceId | "">("");
  const [wheels, setWheels] = useState<number>(4);
  const [additionIds, setAdditionIds] = useState<AdditionId[]>([]);
  const [somethingElse, setSomethingElse] = useState(false);
  const [note, setNote] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);

  const serviceFieldId = useId();
  const noteFieldId = useId();
  const groupName = useId();

  // Any change after pressing Book makes it a new, unconfirmed booking again.
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setBooked(false);
      setter(value);
    };
  }

  function toggleAddition(id: AdditionId) {
    setBooked(false);
    setAdditionIds((current) =>
      current.includes(id) ? current.filter((existing) => existing !== id) : [...current, id],
    );
  }

  const quote =
    car && serviceId ? priceBooking({ make: car.make, serviceId, wheels, additionIds }) : null;
  const chosenDay = days.find((candidate) => candidate.date === day);

  const missing = [
    !car && "registration",
    !size && "wheel size",
    !serviceId && "service",
    !day && "date",
    !time && "time",
  ].filter((item) => item !== false);

  return (
    <div className="booking">
      <div className="bk-form">
        <fieldset className="bk-field">
          <legend className="bk-label">Wheel size</legend>
          <div className="bk-choices">
            {WHEEL_SIZES.map((option) => (
              <label key={option} className="bk-choice">
                <input
                  type="radio"
                  name={`${groupName}-size`}
                  checked={size === option}
                  onChange={() => change(setSize)(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="bk-field">
          <label className="bk-label" htmlFor={serviceFieldId}>
            Service
          </label>
          <select
            id={serviceFieldId}
            className="bk-select"
            value={serviceId}
            onChange={(event) => change(setServiceId)(event.target.value as ServiceId | "")}
          >
            <option value="">Choose a service</option>
            {SERVICES.map((service) => (
              <option key={service.id} value={service.id}>
                {service.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="bk-field">
          <legend className="bk-label">Number of wheels</legend>
          <div className="bk-choices">
            {WHEEL_COUNTS.map((count) => (
              <label key={count} className="bk-choice">
                <input
                  type="radio"
                  name={`${groupName}-wheels`}
                  checked={wheels === count}
                  onChange={() => change(setWheels)(count)}
                />
                <span>{count}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="bk-field">
          <legend className="bk-label">Additions</legend>
          <div className="bk-checks">
            {ADDITIONS.map((addition) => (
              <label key={addition.id} className="bk-check">
                <input
                  type="checkbox"
                  checked={additionIds.includes(addition.id)}
                  onChange={() => toggleAddition(addition.id)}
                />
                <span>{addition.label}</span>
                {car && <span className="bk-check-price">+{formatPrice(addition.price)}</span>}
              </label>
            ))}
            <label className="bk-check">
              <input
                type="checkbox"
                checked={somethingElse}
                onChange={(event) => change(setSomethingElse)(event.target.checked)}
              />
              <span>Something else</span>
            </label>
          </div>
          {somethingElse && (
            <div className="bk-note">
              <label htmlFor={noteFieldId}>Tell us what else the wheels need</label>
              <textarea
                id={noteFieldId}
                rows={2}
                maxLength={500}
                value={note}
                onChange={(event) => change(setNote)(event.target.value)}
              />
            </div>
          )}
        </fieldset>

        <fieldset className="bk-field">
          <legend className="bk-label">Date and time</legend>
          <div className="bk-choices">
            {days.length === 0 && <p className="bk-waiting">Finding the next dates</p>}
            {days.map((option) => (
              <label key={option.date} className="bk-choice bk-choice-wide">
                <input
                  type="radio"
                  name={`${groupName}-day`}
                  checked={day === option.date}
                  onChange={() => change(setDay)(option.date)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <div className="bk-choices bk-times">
            {SAMPLE_TIMES.map((option) => (
              <label key={option} className="bk-choice bk-choice-wide">
                <input
                  type="radio"
                  name={`${groupName}-time`}
                  checked={time === option}
                  onChange={() => change(setTime)(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <aside className="bk-summary" aria-label="Your booking">
        <p className="bk-label">Your booking</p>
        <p className="bk-car">
          {car ? (
            <>
              {car.make}
              {car.model ? ` ${car.model}` : ""} <span>{car.registration}</span>
            </>
          ) : (
            "Car not found yet"
          )}
        </p>
        <p className="bk-when">
          {chosenDay && time
            ? `${chosenDay.label}, ${time}`
            : chosenDay
              ? `${chosenDay.label}, time not chosen`
              : "Date and time not chosen"}
        </p>

        {quote ? (
          <dl className="bk-lines" aria-live="polite">
            <div>
              <dt>
                {quote.serviceLabel}
                {size ? ` ${size}` : ""} × {quote.wheels}
                <small>{formatPrice(quote.perWheel)} a wheel</small>
              </dt>
              <dd>{formatPrice(quote.wheelsTotal)}</dd>
            </div>
            {quote.additions.map((addition) => (
              <div key={addition.id}>
                <dt>{addition.label}</dt>
                <dd>{formatPrice(addition.price)}</dd>
              </div>
            ))}
            {somethingElse && (
              <div>
                <dt>Something else</dt>
                <dd>We price it</dd>
              </div>
            )}
            <div>
              <dt>VAT</dt>
              <dd>{formatPrice(quote.vat)}</dd>
            </div>
          </dl>
        ) : (
          <p className="bk-empty">
            {car
              ? "Choose a service to see your price."
              : "Enter your registration to see your price."}
          </p>
        )}

        <div className="bk-total">
          {quote && (
            <>
              <p className="bk-label">{somethingElse ? "Price so far" : "Total price"}</p>
              <p className="display bk-amount">{formatPrice(quote.total)}</p>
              {somethingElse && (
                <p className="bk-small">We will confirm the final price once we know what else is needed.</p>
              )}
            </>
          )}

          {booked ? (
            <p className="bk-booked" role="status">
              <strong>Sample only.</strong> This booking has not been saved or sent. Saving bookings
              comes next.
            </p>
          ) : (
            <>
              <button
                type="button"
                className="bk-book"
                aria-disabled={missing.length > 0}
                onClick={() => {
                  if (missing.length === 0) setBooked(true);
                }}
              >
                Book
              </button>
              {missing.length > 0 && (
                <p className="bk-small">Still needed: {missing.join(", ")}.</p>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
