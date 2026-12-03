"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { askToShow } from "@/lib/show-after-submit";

/**
 * Submit button that says what is happening while its form is being sent.
 *
 * With `thenShow`, the part of the page with that id is brought into view
 * once the answer has arrived, so it is never left off screen. The answer
 * needs a `ShowAfterSubmit` with the same id next to it.
 */
export function SubmitButton({
  children,
  pendingLabel,
  className,
  thenShow,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className: string;
  /** The id of the element that shows the result. */
  thenShow?: string;
}) {
  const { pending } = useFormStatus();

  useEffect(() => {
    if (pending && thenShow) askToShow(thenShow);
  }, [pending, thenShow]);

  return (
    <button type="submit" className={className} aria-disabled={pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}
