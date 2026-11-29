# Alloy wheel refurbishment: website and booking system

One Next.js application that will hold the public website, the back office and the workshop tablet app.

## What is built so far

- Home page header and hero, with the registration form that starts a booking
- A placeholder at `/book`, where the booking steps will go

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

## Where things are

- `src/app` holds the pages and the global styles (`globals.css` has the colour tokens)
- `src/components` holds the page sections
- `src/lib/site.ts` holds the business name and the header links

`AGENTS.md` is written by Next.js for coding assistants and should stay in the repository.
