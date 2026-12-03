import { useId } from "react";
import { startBooking } from "@/actions/booking";
import { SubmitButton } from "@/components/submit-button";

type RegFormProps = {
  /** Text above the plate field. */
  label?: string;
  /** Registration to show in the field, for example one that needs correcting. */
  defaultValue?: string;
  /** What went wrong with the last registration, if anything. */
  error?: string;
  /** Text on the button. */
  submitLabel?: string;
};

/**
 * First step of a booking: the customer's registration plate.
 * It is sent in the body of the request, not the page address.
 */
export function RegForm({
  label = "Start with your registration",
  defaultValue,
  error,
  submitLabel = "Get my price",
}: RegFormProps) {
  // Next.js keeps the previous page in the document, hidden, after a navigation,
  // so two of these forms can exist at once. Generated ids keep each label,
  // hint and error tied to its own field.
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <form action={startBooking} className="reg-form">
      <label htmlFor={id} className="reg-label">
        {label}
      </label>
      <div className="reg-row">
        <input
          id={id}
          name="reg"
          type="text"
          required
          maxLength={8}
          pattern="[A-Za-z0-9 ]{2,8}"
          title="Enter a UK registration, for example AB12 CDE"
          placeholder="Enter reg"
          defaultValue={defaultValue}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          className="plate plate-input"
        />
        {/* The car, or what went wrong, is shown in the booking section. */}
        <SubmitButton className="btn-solid" pendingLabel="Checking" thenShow="book">
          {submitLabel}
        </SubmitButton>
      </div>
      {error ? (
        <p id={messageId} className="reg-error">
          {error}
        </p>
      ) : (
        <p id={messageId} className="reg-hint">
          We use it to find the make and model of your car.
        </p>
      )}
    </form>
  );
}
