# FlowEngine — JSON-Config-Driven Booking Flows

A Next.js App Router application with a modern, minimal white interface and subtle blue accents. It reads and validates JSON booking-flow configurations on the server, then renders the steps with a reusable React flow engine.

## Features

- Server-rendered Next.js pages and server-side configuration validation with Zod
- JSON-defined steps, field types, options, validation rules and transitions
- Reusable fields: text, dropdown, date, radio, numeric stepper and summary
- Conditional step routing with history/back navigation and preserved form state
- Per-flow Zustand store
- MongoDB-backed reservations, scoped availability, and atomic capacity checks
- Salon, class, hotel, and cinema booking examples, plus a flight form without inventory
- Responsive landing page, booking-flow layouts and demo confirmation screen

For MongoDB setup, admin credentials, API examples, and the five-minute walkthrough, see the [run guide](docs/RUN.md). The [backend plan](docs/BACKEND_PLAN.md) covers the data model and capacity checks.

## Requirements

- Node.js 20.9 or newer (required by Next.js 15)
- npm

## Run locally

Configure MongoDB and `.env.local` using the [run guide](docs/RUN.md) before submitting bookings.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Verify

```bash
npm test
npm run lint
npm run build
```

## Project structure

```text
app/
  api/bookings/route.js          # Validated booking submissions
  flow/[flowId]/page.jsx         # Server route; validates config before render
  globals.css                   # Shared styles
  layout.jsx                    # Root layout and metadata
  page.jsx                       # Flow selection page
src/
  components/                    # Reusable field components
  configs/                       # Flight, hotel and movie JSON configs
  engine/                        # Flow engine, Zustand state, transitions, validation
  lib/flowSchema.js              # Zod configuration schema
  styles/                        # Original style sources retained for reference
 tests/                          # Automated tests for config and flow logic
```

## Adding a new booking flow

New flows are discovered from `src/configs/*.json` automatically. To add one:

1. Create a JSON file in `src/configs/`, for example `railway-booking.json`.
2. Follow the schema used by the existing flow files. Each step uses `stepId`, `title`, `fields`, and `transitions`; transitions use `target`.
3. Use an existing supported `fieldType`: `text`, `dropdown`, `date`, `radio`, `stepper`, `summary`, `slotPicker`, or `seatMap`.
4. Ensure `flowId` matches the filename without `.json`, and `submitEndpoint` begins with `/api/`.
5. Save the file and refresh the homepage. If the dev server does not pick up the new file immediately, restart `npm run dev`. A writable production server discovers uploaded configs on subsequent requests.

The homepage generates a card for every valid JSON config. The flow route loads and validates the matching JSON on the server. The config controls the card description, icon, brand color, and marketplace visibility.

## Admin studio

Set `ADMIN_PASSWORD` in `.env.local` and open `http://localhost:3000/admin`. Sign in as `admin` with that password.

The visual builder lets a non-technical user create a flow by entering a name, adding steps, selecting field types, entering options, and choosing required-field rules. On publish, the server validates the generated configuration with `flowSchema.js` and writes a JSON file into `src/configs`; the existing flow registry then discovers it and the public booking page is available at `/flow/<flow-id>`.

The upload page accepts a file or pasted JSON. Publishing returns the public page and an embed snippet. The visual builder covers linear forms. Use JSON upload for conditional transitions and booking rules.

Bookings use MongoDB. Config upload and deletion still require a writable `src/configs` directory.

### Admin routes

- `/admin` — list existing flow configurations
- `/admin/flows/new` — create a flow visually
- `POST /api/admin/flows` — validate and save generated configuration
- `GET /api/admin/flows` — list configuration metadata
- `DELETE /api/admin/flows/:flowId` — remove a custom flow (starter demo flows are protected)
