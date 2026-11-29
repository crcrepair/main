"use client";

import { useFormStatus } from "react-dom";

/** Submit button that says what is happening while its form is being sent. */
export function SubmitButton({
  children,
  pendingLabel,
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className={className} aria-disabled={pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}
