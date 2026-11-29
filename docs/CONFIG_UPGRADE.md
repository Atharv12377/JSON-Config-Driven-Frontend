# FlowEngine config v2 upgrade

FlowEngine reads one strict JSON format. Its schema, eight customer field components, MongoDB reservation logic, and admin all use the same catalog, resources, and schedule. No dependency or environment variable was added.

## Schema and examples

The [schema table](CONFIG_PLAN.md#1-schema) lists each key, type, requirement, default, purpose, and enforcement status. The [config reference](CONFIG_REFERENCE.md) includes five complete uploadable examples. Fixed class and cinema dates must be kept current for demos.

## Run and demo

Use the existing MongoDB settings in `.env.local`. When trying the upgrade, use a separate, empty MongoDB database name. To carry existing reservations over, use the cutover steps below before starting the new app with the live database.

```powershell
npm.cmd install
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd start
```

1. Open `http://localhost:3000/admin`, sign in, and click **Create a flow**. The class sample is prefilled. The vertical dropdown loads different samples.
2. Set an unused public slug and a page title. Pick a primary and background color. In **Catalog items**, set the first class's **Seats** to **4**.
3. Check **Scheduling**. If the example dates have passed, set a future session inside the configured horizon using an ISO timestamp with an offset.
4. Scroll to **Preview and save**, check the live JSON and click **Publish flow**. Open the public link and verify the theme.
5. Choose the class and an open session showing **4 seats left**, select a quantity, and click **Join class**. Reopen the same session to see the count go down.
6. Open the admin's **Edit** link and update the title. Paste `{"schemaVersion":2,"vertical":"class"}` into **Paste JSON** and click **Validate and load JSON**. The error lists missing field paths.

## Existing bookings and cutover

The app's MongoDB collections and credentials stay the same. To preserve existing capacity, rebuild usage for reviewed mappings. Keep this operation separate from releasing the new app to customers.

1. Stop booking traffic and back up the existing database. Convert any custom configs to v2 before placing them in the active config directory.
2. Save a local mapping file outside the repository. Replace the placeholder reference with the saved reference from Atlas. The example below maps the old Glow Salon booking fields to the new config IDs. Use the exact date and time from the original booking.

   ```json
   [
     {
       "reference": "00000000-0000-4000-8000-000000000000",
       "booking": {
         "catalogId": "haircut",
         "resourceId": "asha",
         "start": "2026-11-30",
         "slot": "11:00"
       }
     }
   ]
   ```

3. Review the mapping against the backup and run a dry run. After reviewing the result, apply it while booking traffic is still stopped.

   ```powershell
   node --env-file=.env.local scripts/migrate-booking-keys.js ..\booking-mapping.json
   node --env-file=.env.local scripts/migrate-booking-keys.js ..\booking-mapping.json --apply
   ```

4. Check that the mapped slots or seats show as unavailable before reopening bookings. The script keeps booking references and original answers. It rebuilds counters from saved bookings for each mapped key, so rerunning the same mapping does not double-count. Old counters remain for review, and active v2 availability reads the new keys.

Legacy class bookings and undated showtimes may require a manual event match. Unmapped records remain in history. They do not reserve stock in the new schedule. Do not resume bookings for a flow with unmapped active reservations until their inventory has been reconciled.

The migration was tested on isolated MongoDB with a representative legacy booking. The live Atlas database was not changed.

## Known limitations

- Hotel counts rooms per property, room type and check-in date. It does not count overlapping stays. Cinema reserves one seat per booking.
- Salon reserves the exact provider/start combination. Different starts may overlap. `constraints.allowOverlap` and `policies.waitlist` are stored only. Price is informational.
- Inventory or schedule changes to an existing flow with reservations are rejected by the editor. Presentation edits remain available. Plan schedule changes for a new flow or an offline migration.
- Class and cinema samples contain fixed events. When those dates expire, add future events to a new sample-based flow.
- Config publishing still needs writable local config storage. Follow the database setup in [RUN.md](RUN.md).

## Files changed

| File | Change |
|---|---|
| `README.md` | Points setup and admin instructions to the v2 format. |
| `app/admin/flows/[flowId]/edit/page.jsx` | Adds the protected edit page. |
| `app/admin/flows/new/page.jsx` | Opens the editor with a sample. |
| `app/admin/flows/upload/page.jsx` | Opens the editor in import-first mode. |
| `app/admin/page.jsx` | Shows v2 flow details and edit links. |
| `app/api/admin/flows/[flowId]/route.js` | Adds authenticated editing and inventory-change checks. |
| `app/api/admin/flows/route.js` | Uses the new title and layout in admin listings. |
| `app/api/availability/route.js` | Returns scheduled options and usage counts. |
| `app/embed/[flowId]/page.jsx` | Uses the branding theme on the widget. |
| `app/flow/[flowId]/page.jsx` | Reads v2 metadata, branding and booking copy. |
| `app/globals.css` | Styles the theme, grid and admin field groups. |
| `app/page.jsx` | Builds marketplace cards from v2 configs. |
| `docs/ADDING_A_FLOW.md` | Points readers to the new guide. |
| `docs/BACKEND_PLAN.md` | Marks the original config details as historical. |
| `docs/BOOKING_ARCHITECTURE.md` | Marks the original config details as historical. |
| `docs/CODEBASE_GUIDE.md` | Points readers to the new guide. |
| `docs/COMPONENTS.md` | Points readers to the new guide. |
| `docs/CONFIG_PLAN.md` | Records the approved schema, editor and migration plan. |
| `docs/CONFIG_REFERENCE.md` | Provides the schema reference and five full examples. |
| `docs/CONFIG_SCHEMA.md` | Marks the old schema reference as historical. |
| `docs/CONFIG_UPGRADE.md` | Documents runtime checks, demo, cutover and file inventory. |
| `docs/FLOW_ENGINE.md` | Marks the old engine guide as historical. |
| `docs/RUN.md` | Updates the duplicate-booking example and links to cutover steps. |
| `index.html` | Removes the unused Vite entry page. |
| `scripts/migrate-booking-keys.js` | Validates reviewed legacy mappings and rebuilds affected counters offline. |
| `src/App.jsx` | Removes the unused Vite router. |
| `src/components/DateField.jsx` | Uses date bounds from the business time zone. |
| `src/components/SlotPickerField.jsx` | Shows config-driven remaining-capacity copy. |
| `src/components/SummaryField.jsx` | Builds the review from visible v2 fields. |
| `src/components/admin/FlowBuilder.jsx` | Coordinates the v2 editor, validation and save. |
| `src/components/admin/FlowUpload.jsx` | Removes the old upload-only component. |
| `src/components/admin/sections/Basics.jsx` | Edits identity, marketplace visibility and branding. |
| `src/components/admin/sections/Catalog.jsx` | Edits repeatable items, duration, price and capacity. |
| `src/components/admin/sections/Inputs.jsx` | Provides labeled controls, small help text and inline errors. |
| `src/components/admin/sections/Layout.jsx` | Edits copy, layout and form questions. |
| `src/components/admin/sections/Preview.jsx` | Provides file import, JSON preview and publish actions. |
| `src/components/admin/sections/Resources.jsx` | Edits providers, properties, rooms and seat maps. |
| `src/components/admin/sections/Rules.jsx` | Edits booking limits and API query aliases. |
| `src/components/admin/sections/Scheduling.jsx` | Edits provider hours and fixed events. |
| `src/components/admin/useFlowDraft.js` | Stores editor drafts and handles slug generation. |
| `src/configs/class-booking.json` | Defines classes, dated events and seats. |
| `src/configs/flight-booking.json` | Defines inventory-free conditional questions. |
| `src/configs/hotel-booking.json` | Defines properties, room types and units. |
| `src/configs/movie-booking.json` | Defines theaters, showtimes and seat maps. |
| `src/configs/salon-booking.json` | Defines services, providers and weekly hours. |
| `src/engine/FlowEngine.jsx` | Renders v2 layout, derived choices and copy. |
| `src/engine/evaluateTransitions.js` | Removes the old transition evaluator. |
| `src/engine/useAvailability.js` | Uses configured filters and scheduled choices. |
| `src/engine/useFlowState.js` | Manages v2 steps, answers and submissions. |
| `src/engine/validateStep.js` | Validates dates, inputs and bookable choices. |
| `src/legacy/FlowPage.jsx` | Removes the unused Vite flow page. |
| `src/legacy/Home.jsx` | Removes the unused Vite homepage. |
| `src/lib/apiLog.js` | Returns structured Zod paths for admin errors. |
| `src/lib/bookingSchedule.js` | Generates and validates dates, slots, events and inventory options. |
| `src/lib/bookingStore.js` | Derives and verifies inventory from v2 before reserving atomically. |
| `src/lib/flowLayout.js` | Derives existing field component props and theme variables. |
| `src/lib/flowRegistry.js` | Validates and replaces stored configs safely. |
| `src/lib/flowSamples.js` | Supplies the five admin starting points. |
| `src/lib/flowSchema.js` | Defines and validates the strict v2 JSON shape. |
| `src/main.jsx` | Removes the unused Vite mount code. |
| `tests/booking.test.js` | Runs concurrency and rollback checks with v2 selections. |
| `tests/bookingSchedule.test.js` | Tests timing, date limits, capacity and resource identity. |
| `tests/flow.test.js` | Validates the five configs and conditional questions. |
| `tests/flowConfigErrors.test.js` | Verifies invalid config paths and sole-format behavior. |
| `vite.config.js` | Removes the unused Vite configuration. |
