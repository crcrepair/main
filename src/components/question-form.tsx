"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { type QuestionState, sendQuestion } from "@/actions/question";
import { QUESTION_LIMITS, type QuestionFields } from "@/lib/question";

const fieldOrder: (keyof QuestionFields)[] = ["name", "phone", "email", "message"];

/**
 * The form in the questions section: name, phone number, email and message.
 *
 * SAMPLE for now: the form checks what was typed, but the message is not
 * sent anywhere until email is connected.
 */
export function QuestionForm() {
  const [state, action, sending] = useActionState<QuestionState, FormData>(sendQuestion, {
    status: "new",
  });
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const errors = state.status === "invalid" ? state.errors : {};
  const typed = state.status === "invalid" ? state.fields : undefined;

  // After a failed send, put the cursor in the first field that needs correcting.
  useEffect(() => {
    if (state.status !== "invalid") return;
    const first = fieldOrder.find((field) => state.errors[field]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  /** The attributes every field shares: its name, id, value and error wiring. */
  function field(name: keyof QuestionFields) {
    return {
      id: `${id}-${name}`,
      name,
      required: true,
      maxLength: QUESTION_LIMITS[name],
      defaultValue: typed?.[name],
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
    } as const;
  }

  function problem(name: keyof QuestionFields) {
    return (
      errors[name] && (
        <p id={`${id}-${name}-error`} className="q-error">
          {errors[name]}
        </p>
      )
    );
  }

  return (
    <form ref={formRef} action={action} className="q-form">
      <div className="q-field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input type="text" autoComplete="name" {...field("name")} />
        {problem("name")}
      </div>

      <div className="q-pair">
        <div className="q-field">
          <label htmlFor={`${id}-phone`}>Phone number</label>
          <input type="tel" autoComplete="tel" {...field("phone")} />
          {problem("phone")}
        </div>
        <div className="q-field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input type="email" autoComplete="email" spellCheck={false} {...field("email")} />
          {problem("email")}
        </div>
      </div>

      <div className="q-field">
        <label htmlFor={`${id}-message`}>Message</label>
        <textarea rows={5} {...field("message")} />
        {problem("message")}
      </div>

      <button type="submit" className="q-send" aria-disabled={sending}>
        {sending ? "Sending" : "Send message"}
      </button>

      {state.status === "sample" && (
        <p className="q-sample" role="status">
          <strong>Sample only.</strong> Your message has not been sent. Sending messages comes
          next.
        </p>
      )}
    </form>
  );
}
