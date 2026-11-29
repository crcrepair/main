import Form from "next/form";

/**
 * First step of a booking: the customer's registration plate.
 * Submitting goes to /book?reg=..., where the rest of the booking happens.
 */
export function RegForm() {
  return (
    <Form action="/book" className="reg-form">
      <label htmlFor="reg" className="reg-label">
        Start with your registration
      </label>
      <div className="reg-row">
        <input
          id="reg"
          name="reg"
          type="text"
          required
          maxLength={8}
          pattern="[A-Za-z0-9 ]{2,8}"
          title="Enter a UK registration, for example AB12 CDE"
          placeholder="Enter reg"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="reg-hint"
          className="plate-input"
        />
        <button type="submit" className="btn-solid">
          Get my price
        </button>
      </div>
      <p id="reg-hint" className="reg-hint">
        We use it to find the make of your car.
      </p>
    </Form>
  );
}
