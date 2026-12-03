/**
 * The "Do you have any questions?" form: reading what was typed and checking it.
 */

export type QuestionFields = {
  name: string;
  phone: string;
  email: string;
  message: string;
};

export type QuestionErrors = Partial<Record<keyof QuestionFields, string>>;

/** Longest text kept for each field. Anything longer is cut off. */
export const QUESTION_LIMITS = { name: 100, phone: 30, email: 254, message: 2000 } as const;

function text(formData: FormData, field: keyof QuestionFields): string {
  const value = formData.get(field);
  return (typeof value === "string" ? value : "").trim().slice(0, QUESTION_LIMITS[field]);
}

/** Takes the four fields out of a submitted form, tidied up. */
export function readQuestion(formData: FormData): QuestionFields {
  return {
    name: text(formData, "name"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
    message: text(formData, "message"),
  };
}

/** Says what needs correcting. An empty result means the form is fine to send. */
export function checkQuestion(fields: QuestionFields): QuestionErrors {
  const errors: QuestionErrors = {};

  if (!fields.name) {
    errors.name = "Enter your name.";
  }

  // A phone number may be written with spaces, brackets, dashes and a leading +.
  const digits = fields.phone.replace(/\D/g, "");
  if (!fields.phone) {
    errors.phone = "Enter your phone number.";
  } else if (!/^\+?[\d\s()-]+$/.test(fields.phone) || digits.length < 7 || digits.length > 15) {
    errors.phone = "Enter a phone number, like 07700 900123.";
  }

  if (!fields.email) {
    errors.email = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    errors.email = "Enter an email address, like name@example.com.";
  }

  if (!fields.message) {
    errors.message = "Enter your message.";
  }

  return errors;
}
