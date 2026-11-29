# FlowEngine config and admin plan

## 1. Schema

Use one strict, versioned Zod schema in `src/lib/flowSchema.js`. Reject unknown keys with field paths. The table covers the proposed JSON surface. **Required** means the author must supply a value. Omitted optional objects are absent unless a default is listed. **Enforced** includes presentation settings, where the server validates the value and the UI uses it, and booking rules, where the server also rechecks the request.

| Key | Type | Required | Default | Meaning and runtime status |
|---|---|---|---|---|
| `schemaVersion` | Integer literal `2` | Yes | — | Enforced. Reject other versions. |
| `flowId` | Lowercase URL slug | Yes | — | Enforced. Public URL, file identity, and booking namespace. |
| `vertical` | `salon / class / hotel / cinema / flight` | Yes | — | Enforced. Selects the allowed catalog, schedule, layout, and reservation rules. |
| `title`, `description` | Nonempty strings | Yes | — | Enforced. Page heading, marketplace card, and SEO metadata. |
| `listedOnMarketplace` | Boolean | No | `true` | Enforced. Hides the card when false. The direct link remains public. |
| `branding.name` | Nonempty string | Yes | — | Enforced. Business name displayed on the page and widget. |
| `branding.theme.primary`, `background`, `text` | Six-digit hex colors | No | `#2d61d9`, `#ffffff`, `#111827` | Enforced. CSS variables for actions, surface, and text. |
| `branding.icon`, `branding.benefits` | Short string, array of short strings | No | Omitted, `[]` | Enforced. Optional card icon and page highlights. |
| `timeScale` | `time / date / none` | Yes | — | Enforced. Time for salon, class and cinema, date for hotel, none for flight scheduling. Flight form date fields still work. |
| `slotIntervalMinutes` | Positive integer up to 1440 | Salon only | — | Enforced. Generates appointment start times inside an opening window. Left out for fixed sessions and showtimes. |
| `catalog` | Array of item objects | Inventory flows | `[]` for flight | Enforced. Source of selectable services, classes, room types, or films. |
| `catalog[].id`, `type`, `name` | Unique safe ID, enum `service / class / room / movie`, nonempty string | Yes per item | — | Enforced. Stable selection value, vertical-specific type, and display label. |
| `catalog[].durationMinutes` | Positive integer | Time-based items | — | Enforced. Sets end time and prevents a salon appointment from extending beyond its window. |
| `catalog[].price` | Nonnegative number | No | Omitted | Enforced for display. Price is informative. The app takes no payment. |
| `catalog[].seatsTotal`, `unitsTotal` | Positive integers | Class seats or hotel units respectively | — | Enforced. Class session and hotel room-type capacity. Other flows use one unit per slot or seat. |
| `resources` | Array of resource objects | Inventory flows | `[]` for flight | Enforced. Providers, class rooms, hotel properties, and theaters. |
| `resources[].id`, `kind`, `name` | Unique safe ID, enum `provider / room / hotel / theater`, nonempty string | Yes per resource | — | Enforced. Stable resource link, kind, and display label. |
| `resources[].city`, `catalogIds` | Nonempty string, nonempty array of catalog IDs | City for hotels, catalog IDs for providers and hotels | — | Enforced. Groups hotels by city and limits which items each resource offers. |
| `resources[].seatMap.rows`, `seatsPerRow` | Unique row letters, positive integer | Cinema theater | — | Enforced. Builds the seat map and defines the only valid seat codes. |
| `schedule.timeZone` | IANA time zone string | Inventory flows | — | Enforced. Business date boundaries and local schedule labels. |
| `schedule.windows[]` | Array of opening windows | Salon only | — | Enforced. Recurring weekly provider hours. |
| `schedule.windows[].resourceId`, `weekday`, `start`, `end` | Provider ID, integer 0–6 with Sunday 0, two local `HH:mm` strings | Yes per window | — | Enforced. Defines same-day opening hours. End must follow start. |
| `schedule.events[]` | Array of fixed events | Class and cinema | — | Enforced. Defines the bookable sessions and showtimes. |
| `schedule.events[].id`, `catalogId`, `resourceId`, `start` | Unique safe ID, catalog and resource IDs, ISO datetime with explicit offset | Yes per event | — | Enforced. Identifies and dates the offering. End is derived from duration. |
| `capacityModel` | `slot_based / seat_based / unit_based / none` | Yes | — | Enforced. Salon provider slot, class seats per event, cinema individual seats per event, hotel units per check-in, or no stock for flight. |
| `constraints.leadTimeMinutes` | Nonnegative integer | No, time flows only | `0` | Enforced. Earliest allowed start instant is now plus this buffer. |
| `constraints.minHorizonDays`, `maxHorizonDays` | Nonnegative integers | No, inventory only | `0`, `21` | Enforced. Inclusive earliest and latest start date relative to today in the business time zone. Hotel applies this to check-in. |
| `constraints.allowPast` | Boolean | No, inventory only | `false` | Enforced. False blocks a past start. True permits it only if the configured window and other constraints allow it. A positive lead time still blocks past starts. |
| `constraints.allowOverlap` | Boolean | No | Omitted | Stored only. The sample leaves unclear what may overlap. Class and cinema enforce event capacity, salon enforces one booking per exact provider start, and hotel counts per check-in. The editor labels this setting as informational. |
| `policies.waitlist` | Boolean | No | `false` | Stored only. Do not offer or promise a waitlist in the customer UI. |
| `copy.cta`, `sessionLabel`, `seatsLeftLabel` | Nonempty strings | No | `Book now`, `Select a session`, `seats left` | Enforced in presentation. Submit button, class event label, and class capacity text. |
| `layout.flow` | Ordered list of step tokens | Yes | — | Enforced. Tokens are `service, provider, date, slot, class, session, quantity, city, hotel, dates, room, theater, movie, showtime, seat, form, review`. Check prerequisite order and required steps. `["session"]` expands to class choice plus sessions, with a one-seat booking unless quantity is included. Review is appended if omitted. |
| `layout.variant` | `list / grid` | No | `list` | Enforced in presentation. Arranges choice cards. Cinema always renders its seat map as a grid. |
| `layout.form` | Array of question objects | Flight only | — | Enforced. Generic form questions rendered in order with the existing field registry. |
| `layout.form[].id`, `type`, `label` | Unique safe ID, `text / select / radio / date / number`, nonempty string | Yes per question | — | Enforced. Names the answer and selects the existing input and validation rules. |
| `layout.form[].required`, `placeholder` | Boolean, string | No | `false`, omitted | Enforced. Requires an answer when visible and provides input help where supported. |
| `layout.form[].options[]`, `options[].id`, `options[].name` | Nonempty array, unique safe ID, nonempty string | Select and radio only | — | Enforced. Defines allowed values and visible option labels. |
| `layout.form[].min`, `max` | Numbers | No, number only | Omitted | Enforced. Bounds entered numbers. |
| `layout.form[].minLength`, `maxLength` | Nonnegative integers | No, text only | Omitted | Enforced. Bounds text length. |
| `layout.form[].afterField` | Earlier date field ID | No, date only | Omitted | Enforced. This date must follow the referenced date. |
| `layout.form[].showWhen.field`, `equals` | Earlier question ID, scalar answer | No | Omitted | Enforced. Shows and validates the question only when the earlier answer matches. |
| `availability.endpoint`, `queryMap` | Literal `/api/availability`, object of parameter aliases | Inventory flows, map optional | Identity mapping | Enforced. Alias keys are supported canonical filters and values are distinct safe query names. Keep `flowId` reserved. |
| `booking.endpoint` | Literal `/api/bookings` | Yes | — | Enforced. The real booking endpoint is the only allowed submit destination. |

The schema checks ID references, unique identifiers, applicable fields, range order, and time zones. Hotel checkout must follow check-in. Nonexistent or ambiguous local salon starts at a daylight-saving change are unavailable. Dates and capacity are rechecked at submit time.

### Five examples

These excerpts show each vertical's distinctive keys. Each complete file will include the common version, ID, presentation, layout, and applicable endpoint settings.

| Vertical | Example |
|---|---|
| Salon | `timeScale: "time"`, `slotIntervalMinutes: 30`, Haircut service with `durationMinutes: 30`, Asha provider linked to Haircut, Monday window 09:00–17:00, `slot_based`, layout `["service","provider","date","slot"]`. |
| Class | Yoga catalog item with `seatsTotal: 20`, one Studio A room, dated event linking Yoga and Studio A, `seat_based`, layout `["class","session","quantity"]`. |
| Hotel | Standard room catalog item with `unitsTotal: 10`, City Inn property in Mumbai linked to Standard, `timeScale: "date"`, `unit_based`, layout `["city","hotel","dates","room"]`. |
| Cinema | Film catalog item with runtime, City Cinema theater with rows A–E and eight seats per row, dated showtime linking them, `seat_based`, layout `["theater","movie","showtime","seat"]`. |
| Flight | `timeScale: "none"`, `capacityModel: "none"`, layout `["form"]`. Select a trip type, enter origin and destination, and show the return-date question only for a round trip. |

Old `steps`, `fieldType`, `bookingRules`, `brand`, and `submitEndpoint` are left out of the persisted format. Existing field props remain internal. Payment, overlap locking, and waitlist behavior are outside this proposal.

## 2. Runtime enforcement

Each schema row above marks its runtime status. The UI uses config presentation and displays only eligible choices. The server independently checks catalog links, schedule windows, date limits, seat codes, and capacity. With the default minimum horizon of zero, `allowPast: true` can admit an earlier time today but cannot admit earlier calendar dates. Waitlist and overlap values are stored for reference.

## 3. Endpoints

- Keep the existing public URLs `GET /api/availability` and `POST /api/bookings`. The reference names `/api/sessions` and `/api/book` would duplicate existing routes. Use the existing names in every config and in the builder's read-only endpoint defaults.
- `availability.queryMap` maps canonical keys `catalogId, resourceId, start, end, eventId` to URL query names. The client sends `flowId` plus the relevant filters. The server loads the config and decodes those aliases. It computes valid choices with their remaining units from the same schedule and rules used at submission.
- Keep the request envelope `{ flowId, booking }` and the success reference. A booking sends selection IDs and any dates, quantity, or seat. The server derives actual start, resource, capacity, and scope from the config. Reuse MongoDB's atomic Usage update and rollback. Public responses omit stored customer answers.
- Use provider + start for salon, event ID for class, event ID + seat for cinema, and property + check-in + room type for hotel. Flight saves answers without a Usage row.
- Keep config GET, health, admin listing, publishing and deletion routes. Add authenticated `PUT /api/admin/flows/[flowId]` for validated edits. Keep the edit slug immutable and replace the file atomically. Reject changes to inventory identifiers or schedules with existing reservations when they would detach entries from availability.

## 4. Migration

- Convert all five sample JSON files in place, retaining public slugs `salon-booking`, `class-booking`, `hotel-booking`, `movie-booking`, and `flight-booking`. Turn hotel options into properties and room types, movie options into films, theaters and dated showtimes, and flight branches into conditional questions. Convert salon and class options into provider hours and dated class events. Supply future events for demo use and document how to refresh them.
- Convert uploaded custom configs before activation. Keep originals in a backup outside the active config directory. Use one supported runtime format after cutover. Delete the old mock URL normalization and step/transition parser once no caller uses them.
- Introduce and test the new schema first. Prepare samples, client and server against it before activating it in the registry. Land the activation with the sample replacements so the production build always has five loadable flows. Intermediate work stays buildable and the final repo has one config format.
- Existing Atlas bookings are a separate migration concern. Current usage keys use generic answer values and may differ from the new IDs or timestamps. Recommend preserving them with an offline, reviewed mapping that rebuilds Usage from mapped bookings before switching against that database. Keep unmatched records in history and report them. Do not rewrite Atlas or reset its usage during development. Test with isolated data.

## 5. Admin form

| Section in order | Inputs and behavior |
|---|---|
| 1. Basics and branding | Vertical, title, description, safe slug generated from title, marketplace switch, business name, theme color pickers, optional icon and highlights. Editing locks the slug. |
| 2. Scheduling | Time scale, time zone, interval and repeatable opening windows for salon, repeatable dated sessions or showtimes for class and cinema. Hotel omits hourly controls. Flight omits scheduling. |
| 3. Catalog items | Repeatable name, editable generated ID, type, duration for time flows, optional price, seats for class and units for hotel. Flight hides this section. |
| 4. Resources | Repeatable name, editable generated ID and kind. Add catalog links for salon and hotel, city for hotels, and seat-map size for cinemas. Flight hides this section. |
| 5. Capacity and booking rules | Capacity model, lead time for time flows, horizon bounds and past-date setting for inventory flows. Clearly label overlap and waitlist as informational. Show the real endpoints and supported query aliases. |
| 6. Labels and layout | CTA and applicable availability labels, ordered step choices, list/grid toggle. Flight gets question rows and conditional visibility. |
| 7. Preview and save | Live JSON preview, field-level Zod errors, server revalidation, public link and embed snippet after save. Paste or upload can validate and populate the editor without saving. |

Use the schema defaults above and start from a sample to supply vertical-specific required data. Use explicit section components, native inputs, and a Zustand draft store. Each editable field has a short help line. The dashboard adds Edit links and retains protected deletion rules.

## 6. Files and consumers

| File or group | Change |
|---|---|
| `src/lib/flowSchema.js`, new `docs/CONFIG_REFERENCE.md` | Define and document the sole versioned config shape. |
| Five `src/configs/*.json` samples, `src/lib/flowRegistry.js` | Replace samples, validate IDs, and publish or update validated JSON. |
| New `src/lib/flowLayout.js`, `src/lib/bookingSchedule.js`, `src/lib/resourceOptions.js` | Derive internal field props, scheduled choices and constraints, and reusable seat/slot choices. |
| `src/engine/FlowEngine.jsx`, `useFlowState.js`, `useAvailability.js`, `validateStep.js`, `evaluateTransitions.js` | Render the new order, use config endpoints and copy, validate visible fields, and remove obsolete transition evaluation. |
| `src/components/{Text,Dropdown,Date,RadioGroup,NumberStepper,SlotPicker,SeatMap,Summary}Field.jsx` | Retain reusable inputs. Update the pickers, date limits, and summary labels where needed. Other fields keep their internal props. |
| `app/page.jsx`, `app/flow/[flowId]/page.jsx`, `app/embed/[flowId]/page.jsx`, `app/globals.css` | Apply metadata, marketplace presentation, theme variables and copy. |
| `src/lib/bookingStore.js`, `app/api/{availability,bookings}/route.js`, `src/models/{Booking,Usage}.js` | Use schedule-based validation and canonical scope keys. Change models only if the existing fields cannot represent the new data. |
| `app/api/flows/[flowId]/route.js`, `app/api/admin/flows/route.js`, `app/api/admin/flows/[flowId]/route.js` | Return and validate v2 configs, add protected PUT, and preserve existing GET/POST/DELETE behavior. |
| `app/admin/page.jsx`, `app/admin/flows/{new,upload}/page.jsx`, new `app/admin/flows/[flowId]/edit/page.jsx` | Add branded config summaries, sample creation, upload, and edit entry points. |
| `src/components/admin/{FlowBuilder,FlowUpload,DeleteFlowButton,EmbedSnippet}.jsx`, new `src/components/admin/sections/*.jsx`, new `src/components/admin/useFlowDraft.js` | Rebuild the builder in explicit sections. Reuse delete and snippet components where their contracts stay the same. |
| `src/legacy/FlowPage.jsx`, `src/legacy/Home.jsx` and Vite entry files | Remove unused Vite entry points that render the old shape. The Next.js app is the supported entry point. |
| `tests/{flow,booking}.test.js`, new `tests/bookingSchedule.test.js`, `README.md`, `docs/RUN.md`, old config guides | Test invalid configs, constraints and concurrency, and update documentation that teaches the prior format. |

The widget still targets the embed page, and middleware still protects the same admin paths. Each build piece gets tests, lint, production build, a relevant runtime check, and its own commit.

## 7. Open questions and decisions for approval

- **Hotel inventory:** Recommend keeping the existing per-check-in count. Checking overlapping stays would require reserving stock across multiple dates and changes the current single-counter design.
- **Existing Atlas reservations:** Recommend preserving the real booking history and reviewing an offline mapping before cutover. An empty test database is suitable for development and demos. Use it for the actual cutover only if the current records are disposable and you explicitly choose that option.
- **Overlap and waitlist:** Recommend keeping the two sample keys as clearly labeled stored settings. Enforcing staff-wide overlaps or a waitlist is a separate feature.
