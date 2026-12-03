"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useState } from "react";

type SiteMenuProps = {
  items: readonly { label: string; href: string }[];
  bookHref: string;
};

/**
 * The menu in the header. On a wide screen every link sits in the header.
 * On a narrow one, "Book online" stays in the header and the rest open
 * from the Menu button.
 */
export function SiteMenu({ items, bookHref }: SiteMenuProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  // Next.js keeps a page mounted, hidden, after a navigation.
  // Close the menu as that happens so it is not open on the way back.
  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <nav aria-label="Main" className="site-nav">
      <Link href={bookHref} className="nav-plate nav-plate-bar" onClick={close}>
        Book online
      </Link>

      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
      >
        <span>Menu</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <ul id={listId} className="site-nav-list" data-open={open}>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="nav-pill" onClick={close}>
              {item.label}
            </Link>
          </li>
        ))}
        <li className="nav-plate-item">
          <Link href={bookHref} className="nav-plate" onClick={close}>
            Book online
          </Link>
        </li>
      </ul>
    </nav>
  );
}
