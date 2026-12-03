"use client";

import { useEffect } from "react";
import { takeRequestToShow } from "@/lib/show-after-submit";

/**
 * Placed next to the answer to a form. When that form asked for the element
 * with this id to be shown, it is scrolled into view as the answer appears.
 */
export function ShowAfterSubmit({ id }: { id: string }) {
  // No list of dependencies: the check runs every time the answer is drawn.
  useEffect(() => {
    if (takeRequestToShow(id)) {
      document.getElementById(id)?.scrollIntoView();
    }
  });

  return null;
}
