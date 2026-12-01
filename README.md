# Alloy wheel refurbishment: website and booking system

One Next.js application that will hold the public website, the back office and the workshop tablet app.

## What is built so far

- Home page header and hero, with the registration form that starts a booking
- Registration lookup: the booking page at `/book` shows the make, model, year, colour and MOT expiry date of the car, fetched from DVSA
- The remaining booking steps (wheel size, service, additions, date, price) are still to come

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

- `src/app` holds the pages and the global styles (`globals.css` has the colour tokens)
- `src/app/(site)` holds the public website pages, which share the header
- `src/components` holds the page sections
- `src/lib/site.ts` holds the business name and the header links
- `src/lib/vehicle-lookup.ts` holds the DVSA lookup

`AGENTS.md` is written by Next.js for coding assistants and should stay in the repository.
