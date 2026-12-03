"use server";

import {
  type QuestionErrors,
  type QuestionFields,
  checkQuestion,
  readQuestion,
} from "@/lib/question";

export type QuestionState =
  | { status: "new" }
  /** Something needs correcting. What was typed is handed back so nothing is lost. */
  | { status: "invalid"; fields: QuestionFields; errors: QuestionErrors }
  /** The form was fine, but nothing was sent: sending is not connected yet. */
  | { status: "sample" };

/**
 * Handles the "Do you have any questions?" form.
 *
 * SAMPLE for now. The message is checked and then dropped, because the site
 * does not send email yet. Nothing that was typed is stored or logged.
 */
export async function sendQuestion(
  _previous: QuestionState,
  formData: FormData,
): Promise<QuestionState> {
  const fields = readQuestion(formData);
  const errors = checkQuestion(fields);

  if (Object.keys(errors).length > 0) {
    return { status: "invalid", fields, errors };
  }
  return { status: "sample" };
}
