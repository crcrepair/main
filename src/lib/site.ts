/**
 * Site-wide details: the business, the menu and the social media pages.
 */
export const site = {
  name: "LVE Exclusive Wheels",
  company: "LVE Exclusive Wheels Ltd",
  description:
    "Alloy wheel refurbishment in Broxbourne with the price up front. Enter your registration, choose what your wheels need and book a time online.",
  address: ["Unit 3 Bridgeworks", "Nazeing New Road", "Broxbourne", "EN10 6SG"],

  // The menu. Each link points at a section of the home page.
  nav: [
    { label: "About us", href: "/#about" },
    { label: "Services", href: "/#services" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Trade and dealers", href: "/#trade" },
    { label: "Contact", href: "/#contact" },
  ],
  bookHref: "/#book",

  // Full addresses of the social media pages, for example "https://www.instagram.com/yourname".
  // An icon only becomes a link once its address is filled in.
  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },
} as const;
