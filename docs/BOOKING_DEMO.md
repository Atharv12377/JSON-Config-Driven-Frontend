# FlowEngine demo and verification

This report records the original file-backed demo. For the current MongoDB setup and demo, use [RUN.md](RUN.md).

## Run the production demo

From the project folder, run `npm install` if dependencies are missing. Create `.env.local` with `ADMIN_PASSWORD=your-local-demo-password`, then run:

```sh
npm run build
npm start
```

Open `http://localhost:3000/`. The admin username is `admin`. Use the password from `.env.local`.

## Five-minute walkthrough

1. Open the marketplace and point out the four booking cases and the flight demo.
2. Open **Glow Salon**. Choose **Haircut**, **Asha**, and a future date. Continue, choose **10:00**, continue to review, and submit. Note the booking reference. Reopen the same provider/date combination and show that **10:00** is disabled.
3. Open **Cinema**. Choose **City Cinema**, **Moon Station**, a date, and **11:30**. Continue to the seat map, choose **A1**, review, and submit. Reopen the same screening and check that A1 is disabled while A2 is selectable.
4. Open **Admin → Upload JSON**. Sign in and paste or select a JSON flow. For a quick demo, copy a sample config, give it a fresh `flowId`, and change the name, color, and description. Publish, copy the widget snippet, and open the new page from the result. Reload the marketplace to see the new card.
5. Open [glowsalon-demo.html](../public/glowsalon-demo.html) directly from the filesystem while the production server is running on port 3000. Show the salon form inside the business page.
6. If time allows, open **Classes** to show remaining seats, **Hotels** to show remaining rooms, and **Admin** to find the demo reservations.

Use a fresh future date for repeated salon and cinema demos so the original choices start available.

## Chapter 5 screenshots

| Figure | Evidence |
|---|---|
| 5.1 | [Marketplace with the sample flows](demo/01-marketplace.png) |
| 5.2 | [Salon reservation confirmation](demo/02-salon-confirmed.png) |
| 5.3 | [Salon slot disabled on a second visit](demo/03-salon-slot-taken.png) |
| 5.4 | [Cinema seat disabled on a second visit](demo/04-cinema-seat-taken.png) |
| 5.5 | [Admin publish result with a page link and embed snippet](demo/05-admin-publish.png) |
| 5.6 | [Salon form embedded in the standalone HTML page](demo/06-embedded-salon.png) |

[Backup walkthrough video](demo/backup-walkthrough.webm) shows the six captured screens.

## Table 5.3 · Production Lighthouse

Lighthouse 12.8.2, headless Chrome, mobile settings, local production server. Scores are out of 100. First Load JS comes from `next build`.

| Page | Performance | Accessibility | LCP | First Load JS |
|---|---:|---:|---:|---:|
| Marketplace | 99 | 100 | 1.90 s | 106 kB |
| Salon flow | 94 | 100 | 3.03 s | 137 kB |

## Verified behavior

- Three production-browser rehearsals covered the marketplace, salon conflict, taken cinema seat, JSON publishing, and standalone widget. The browser also completed class and hotel bookings.
- Eight tests pass, lint reports no warnings, and the production build completes.
- Production API calls for the same salon slot return `201` then `409`.
- The browser shows booked slots and seats as unavailable. Session and room choices show remaining capacity.
- Admin pages and APIs return a Basic password challenge. The marketplace and flow pages open anonymously.
- A new JSON config appears on the marketplace and renders on its own URL with the supplied styling.
- The plain HTML demo loads the widget. The ordinary flow page denies framing.
- Health and public config endpoints return valid responses and write JSON request logs.
- A 1,000-session config renders 30 choices initially and 60 after clicking **Show more**.

## Scope and limits

- Use a writable directory and run one Node.js process. The JSON store does not support Vercel's serverless filesystem or coordinate reservations across server processes.
- Hotel availability is counted by hotel, room type, and check-in date. Overlapping date ranges are outside this demo.
- Cinema reserves one seat per submission. Class sessions use the schedule labels in their JSON config.
- Basic authentication uses one password for the studio. Only the admin can list stored bookings.
- Lighthouse covers two initial pages. The health check, request logs, and error boundary provide basic diagnostics.
- The mentor-facing architecture note is [ready in the repository](BOOKING_ARCHITECTURE.md). Google Docs sharing needs a connected Google Drive account and the recipient's address.

## Plan completion

| Step | Result |
|---|---|
| 1 | Booking persistence, availability counts, and server-side conflicts verified. |
| 2 | Slot picker, seat map, and disabled choices verified in Chrome. |
| 3 | Salon, class, cinema, and hotel completed through the production browser. Flight remains a generic mock-submit example. |
| 4 | Authenticated JSON paste, publication, branding, and custom flow removal checked. |
| 5 | Admin password challenge and private booking information checked. |
| 6 | Widget, standalone HTML, framing rules, and publish snippets checked. |
| 7 | Health, API logs, per-flow metadata, accessibility, and session rendering checked. An error boundary wraps the page and embedded form. |
| 8 | Architecture note, verification report, three scripted rehearsals, six screenshots, and a screenshot-based backup video are complete. Google Docs sharing is pending. |

## Files changed

| File | Purpose |
|---|---|
| `.env.example` | Shows the admin password environment variable. |
| `.gitignore` | Keeps booking data and temporary writes out of Git. |
| `README.md` | Points to the current setup and describes booking and admin behavior. |
| `app/admin/flows/upload/page.jsx` | Hosts the JSON upload form in the studio. |
| `app/admin/page.jsx` | Links to upload, exposes custom flow deletion, and displays bookings. |
| `app/api/admin/bookings/route.js` | Returns stored bookings to authenticated admins. |
| `app/api/admin/flows/[flowId]/route.js` | Uses the shared starter-flow protection and logs deletions. |
| `app/api/admin/flows/route.js` | Logs config listings and publish operations. |
| `app/api/availability/route.js` | Returns counts by resource in a booking scope. |
| `app/api/bookings/route.js` | Validates submissions, checks capacity, and returns a booking reference or conflict. |
| `app/api/flows/[flowId]/route.js` | Returns a published config by ID. |
| `app/api/health/route.js` | Provides a basic health response. |
| `app/api/mock/[resource]/route.js` | Adds logging to the demo submission endpoint. |
| `app/embed/[flowId]/page.jsx` | Renders a standalone frameable booking form. |
| `app/flow/[flowId]/page.jsx` | Uses config presentation and metadata and wraps the engine in an error boundary. |
| `app/globals.css` | Styles resource pickers, bookings, and embed, and improves contrast and focus. |
| `app/layout.jsx` | Keeps the Next.js metadata export compatible with lint. |
| `app/page.jsx` | Lists and styles flows from config and improves the brand link's accessible name. |
| `middleware.js` | Challenges admin requests and logs denied API requests. |
| `next.config.mjs` | Denies framing for routes outside `/embed/`. |
| `public/glowsalon-demo.html` | Demonstrates the widget from an ordinary HTML file. |
| `public/widget.js` | Creates an iframe for the requested flow. |
| `src/App.jsx` | Updates imports for the relocated legacy Vite views. |
| `src/components/DateField.jsx` | Reads the browser's local date after hydration. |
| `src/components/SeatMapField.jsx` | Renders a keyboard-accessible grid with taken seats disabled. |
| `src/components/SlotPickerField.jsx` | Shows remaining capacity and progressively renders long option lists. |
| `src/components/admin/DeleteFlowButton.jsx` | Removes custom flows and displays API errors. |
| `src/components/admin/EmbedSnippet.jsx` | Presents the copyable script snippet. |
| `src/components/admin/FlowBuilder.jsx` | Adds the snippet to the visual builder's publish result. |
| `src/components/admin/FlowUpload.jsx` | Accepts JSON paste or files, publishes, and shows the result. |
| `src/configs/class-booking.json` | Defines subjects, sessions, and seat counts. |
| `src/configs/flight-booking.json` | Adds branding and preserves the existing flight demonstration. |
| `src/configs/hotel-booking.json` | Defines hotel selection, date validation, and room inventory. |
| `src/configs/movie-booking.json` | Defines theaters, showtimes, and individual seats. |
| `src/configs/salon-booking.json` | Defines services, providers, dates, and appointment slots. |
| `src/engine/FlowEngine.jsx` | Renders availability fields and distinguishes stored bookings from demo submissions. |
| `src/engine/FlowErrorBoundary.jsx` | Shows a reload action when rendering the form fails. |
| `src/engine/useAvailability.js` | Fetches usage counts for the current scope. |
| `src/engine/useFlowState.js` | Carries availability into validation and keeps confirmation references. |
| `src/engine/validateStep.js` | Validates resource selections and option values. |
| `src/pages/FlowPage.jsx` → `src/legacy/FlowPage.jsx` | Moves the Vite view outside Next.js route discovery. |
| `src/pages/Home.jsx` → `src/legacy/Home.jsx` | Moves the Vite homepage outside Next.js route discovery. |
| `src/lib/apiLog.js` | Writes one JSON response log with a time, route, and status. |
| `src/lib/bookingStore.js` | Stores bookings and checks capacity in the same synchronous write operation. |
| `src/lib/flowSchema.js` | Validates booking rules, field settings, and presentation keys. |
| `src/lib/protectedFlows.js` | Shares starter flow IDs between the dashboard and DELETE handler. |
| `src/lib/resourceOptions.js` | Gives the seat map and server the same generated seat codes. |
| `tests/flow.test.js` | Adds schema checks for the new examples. |
| `docs/BOOKING_ARCHITECTURE.md` | Contains the mentor-facing architecture and JSON mapping. |
| `docs/BOOKING_DEMO.md` | Records the production demo, verification, and file inventory. |
| `docs/demo/01-marketplace.png` | Captures the listed examples. |
| `docs/demo/02-salon-confirmed.png` | Captures a saved booking and its reference. |
| `docs/demo/03-salon-slot-taken.png` | Captures the disabled appointment after booking. |
| `docs/demo/04-cinema-seat-taken.png` | Captures the taken cinema seat. |
| `docs/demo/05-admin-publish.png` | Captures JSON publishing and the generated snippet. |
| `docs/demo/06-embedded-salon.png` | Captures the live form inside the plain HTML page. |
| `docs/demo/backup-walkthrough.webm` | Plays back the six evidence screens. |
