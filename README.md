# Alloy wheel refurbishment: website and booking system

One Next.js application that will hold the public website, the back office and the workshop tablet app.

## What is built so far

- Home page header and hero, with the registration form that starts a booking
- Registration lookup: the booking page at `/book` shows the make, year and fuel type of the car, fetched from DVLA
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

## DVLA registration lookup

The site asks DVLA's Vehicle Enquiry Service about a car. The call is made by the server, so the key is never sent to the browser, and only the make, year of manufacture and fuel type are read from DVLA's answer.

Copy `.env.example` to `.env.local` and fill in:

- `DVLA_API_KEY`: the key issued by DVLA. A key works on one service only, test or live.
- `DVLA_API_URL`: leave empty for the live service. For DVLA's test service use `https://uat.driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles`.

The test service only knows DVLA's own test registrations: `AA19AAA` (found), `ER19NFD` (not found), `ER19BAD` (rejected), `ER19THR` (too many requests), `ER19ERR` and `ER19MNT` (DVLA errors).

`.env.local` is ignored by git. Never commit a key.

If the lookup does not return a make, this checks the settings file, asks DVLA directly and says what to change:

```bash
npm run check-dvla
```

## Where things are

- `src/app` holds the pages and the global styles (`globals.css` has the colour tokens)
- `src/app/(site)` holds the public website pages, which share the header
- `src/components` holds the page sections
- `src/lib/site.ts` holds the business name and the header links
- `src/lib/dvla.ts` holds the DVLA lookup

`AGENTS.md` is written by Next.js for coding assistants and should stay in the repository.
