# Adding a Booking Flow

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

The flow engine is generic, but the current project uses an explicit server-side registry and a home-page card list. Follow these steps to add a sample flow.

## 1. Create a JSON config

Add `src/configs/my-booking.json`. Use the schema documented in `CONFIG_SCHEMA.md` and include:

- `flowId`, `flowTitle`, and a local `/api/mock/...` `submitEndpoint`
- An ordered `steps` array
- Supported field types: `text`, `dropdown`, `date`, `radio`, `stepper`, `summary`
- Valid transition targets that match existing `stepId` values
- Optional constraints such as `required`, `minLength`, `maxLength`, `min`, `max`, `pattern`, and date `afterField`

## 2. Register it on the server

In `app/flow/[flowId]/page.jsx`, import the new JSON and add it to `CONFIG_MAP`. `validateFlowConfig()` validates the config before the page renders. `generateStaticParams()` is generated from the keys in this map.

## 3. Add the home-page card

Add the flow ID, title, description and accent to `FLOWS` in `app/page.jsx`.

## 4. Add tests

Add the JSON path to the configuration test list in `tests/flow.test.js`. Test conditional paths, required fields and any cross-field constraints relevant to the new flow.

## 5. Verify locally

```bash
npm test
npm run lint
npm run build
npm run dev
```

Open the new `/flow/my-booking` route and test every branch and the final demo submission. The mock API only simulates acceptance; it does not create real bookings.
