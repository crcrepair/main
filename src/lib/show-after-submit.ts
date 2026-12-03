/**
 * Lets a form ask for a part of the page to be brought into view once its
 * answer has arrived.
 *
 * Next.js builds the page afresh after a form redirects, so the form that asked
 * is no longer there to do it. The request is kept here, in the browser's
 * memory, and picked up by the part of the page that shows the answer.
 */

/** A request that is not picked up in this time is dropped, in milliseconds. */
const REQUEST_LIFETIME = 30_000;

let request: { id: string; at: number } | null = null;

/** Asks for the element with this id to be shown when the answer arrives. */
export function askToShow(id: string) {
  request = { id, at: Date.now() };
}

/** True once, if a recent request is waiting for this id. */
export function takeRequestToShow(id: string): boolean {
  if (request?.id !== id) return false;

  const recent = Date.now() - request.at < REQUEST_LIFETIME;
  request = null;
  return recent;
}
