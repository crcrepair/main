/**
 * Site-wide details shown in the header, page titles and metadata.
 */
export const site = {
  // Placeholder: replace with the real business name once confirmed.
  name: "Alloy Wheel Refurbishment",
  description:
    "Alloy wheel refurbishment with the price up front. Enter your registration, choose your wheel size and finish, and book a time online.",
  // In-page links. Each one points at a home page section.
  nav: [
    { label: "Services", href: "/#services" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Trade and dealers", href: "/#trade" },
    { label: "Contact", href: "/#contact" },
  ],
} as const;
