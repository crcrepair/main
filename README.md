# LVE Exclusive Wheels: website and booking system

One Next.js application that will hold the public website, the back office and the workshop tablet app.

## What is built so far

The home page, top to bottom:

- Header that stays at the top of the window: logo, menu and "Book online"
- Hero with a registration box
- Book online: the registration lookup on the left, the booking form on the right. The form shows no price until the registration has found a car (make, model, year, colour and MOT expiry date come from DVSA)
- Services: eight slanted tabs that slide open, each with a description and a space for a photo
- Guarantee
- "Do you have any questions?" form
- Our work: a gallery of eight photos with a pop-up
- Footer: company details, social media icons and the list of services

Still samples, not the real thing:

- The booking form's options, prices and times, and pressing Book does not save anything
- The questions form checks what is typed but does not send the message anywhere
- The gallery titles and descriptions, and every photo space

## Adding photos and links

- Service photos: put the file in `public/services` and set `image` for that service in `src/lib/services.ts`
- Gallery photos: put the file in `public/gallery` and set `image` for that photo in `src/lib/gallery.ts`
- Social media: fill in the three addresses under `social` in `src/lib/site.ts`. An icon becomes a link once its address is there

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

Run the automated tests with:

```bash
npm test
```

## Vehicle lookup

The site asks DVSA's MOT history API for a car's make, model, year, colour and MOT expiry date. The call is made by the server, so the credentials are never sent to the browser, and nothing else from DVSA's answer is kept.

Copy `.env.example` to `.env.local` and fill in the five values DVSA sends when you register:

- `MOT_CLIENT_ID`, `MOT_CLIENT_SECRET` and `MOT_TOKEN_URL`: used to sign in and get a short-lived access token
- `MOT_API_KEY`: sent with every lookup
- `MOT_SCOPE_URL`: `https://tapi.dvsa.gov.uk/.default`

`.env.local` is ignored by git. Never commit credentials.

Two things to know about the credentials: DVSA switches off an API key that has not been used for 90 days, and the client secret expires every two years.

If the lookup does not return a car, this checks the settings file, signs in to DVSA and says what to change:

```bash
npm run check-lookup
```

Add a registration to look one up as well:

```bash
npm run check-lookup -- AB12CDE
```

## Where things are

- `src/app` holds the pages and the styles (`globals.css` has the colour tokens, `styles/` has one file per part of the page)
- `src/app/(site)` holds the public website pages, which share the header and footer
- `src/components` holds the page sections
- `src/actions` holds what happens when a form is sent
- `src/assets` holds the logo
- `src/lib/site.ts` holds the business name, address, menu and social media addresses
- `src/lib/services.ts` holds the services and their descriptions, `src/lib/gallery.ts` the gallery
- `src/lib/vehicle-lookup.ts` holds the DVSA lookup
- `src/lib/pricing.ts` holds the sample options and prices, and `src/lib/booking-slots.ts` the sample booking times

`AGENTS.md` is written by Next.js for coding assistants and should stay in the repository.
