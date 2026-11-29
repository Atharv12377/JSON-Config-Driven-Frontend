# FlowEngine MongoDB backend plan

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

## 1. Goal

Store booking records and resource usage in MongoDB through Mongoose.
Keep the existing JSON-driven pages, widget, and booking API contracts.
Check capacity on the server and restrict booking records to the password-protected admin.
Keep flow configurations in `src/configs/` for this version.

## 2. API list

All endpoints below already exist. The status column records what changes in this plan. `[flowId]` stands for an actual flow ID.

| Method | Path | What it does | Who can call it | Success response | Error responses | Status |
|---|---|---|---|---|---|---|
| GET | `/api/flows/[flowId]` | Fetch a published config by ID | Public | 200 `{ id, config }` | 404 unknown or invalid ID, 500 config read failure | Already exists |
| GET | `/api/availability` | Read usage for `flowId`, `field`, and the configured scope values | Public | 200 `{ used }` | 400 missing or invalid scope, 404 unknown flow or resource, 503 database unavailable, 500 unexpected failure | Exists but needs changes |
| POST | `/api/bookings` | Validate `{ flowId, booking }`, reserve units when applicable, and save the submission | Public | 201 `{ accepted: true, reference }` | 400 invalid payload, 404 unknown flow, 409 insufficient capacity, 503 database unavailable, 500 unexpected failure | Exists but needs changes |
| GET | `/api/admin/flows` | List config IDs, titles, and step counts | Admin | 200 `{ flows }` | 401 unauthorized, 500 config read failure | Already exists, normalize errors |
| POST | `/api/admin/flows` | Validate and publish a JSON config | Admin | 201 `{ success: true, id, url }` | 400 malformed or invalid config, 401 unauthorized, 409 duplicate ID, 500 write failure | Exists but needs changes |
| DELETE | `/api/admin/flows/[flowId]` | Delete a custom config and retain its booking history | Admin | 200 `{ success: true }` | 400 invalid ID, 401 unauthorized, 403 protected starter, 404 missing flow, 500 delete failure | Already exists, normalize errors |
| GET | `/api/admin/bookings` | List stored bookings, newest first | Admin | 200 `{ bookings }` | 401 unauthorized, 503 database unavailable, 500 unexpected failure | Exists but needs changes |
| GET | `/api/health` | Ping MongoDB and report readiness | Public | 200 `{ status: "ok", mongodb: "up" }` | 503 if configuration is missing or MongoDB is unreachable | Exists but needs changes |

Retire `/api/mock/[resource]` after switching flight and the visual builder to `/api/bookings`. Old configs whose submit URL points to that mock route will resolve to the new endpoint when loaded. Flows without `bookingRules` save a form submission without claiming inventory or making a reservation with an airline.

## 3. Data

`db.js` will read `MONGODB_URI` and `MONGODB_DB` from `.env.local`, reuse a connection promise on `globalThis`, and allow retry after a failed connection. Mongoose will create indexes from the schemas. Await model initialization before accepting reservations so the unique index is ready. The build can run without MongoDB. Database-backed operations and health return a clear `503` if MongoDB is unavailable.

| Model | Fields and types | Indexes |
|---|---|---|
| `Booking` | `flowId` String, `reference` String, `data` Mixed containing validated answers, `createdAt` Date, optional `resourceField` and `resource` Strings, `scope` Map of Strings, `units` Number, `resourceKey` String | Unique `reference`; descending `createdAt` for the admin list |
| `Usage` | `resourceKey` String, `flowId` String, `resourceField` String, `scopeKey` String, `resource` String, `used` Number | Unique `resourceKey`; compound `flowId, resourceField, scopeKey` for availability |

A resource key encodes the flow ID, field ID, sorted scope names and values, and option value as a JSON tuple. Availability reads the relevant Usage rows. A missing row has zero used units. The UI shows the configured capacity minus used units, floored at zero, and disables a full option. Capacity defaults to one for a slot or cinema seat.

Keep configs as JSON now so the registry, sample files, and upload workflow stay simple. Move configs into MongoDB later if deployments need shared publishing across instances, or if the host cannot write files. MongoDB-backed bookings alone leave the upload feature dependent on a writable config directory.

**Existing local booking data.** Keep the JSON booking file untouched. Start MongoDB empty if it contains only disposable demo data. If bookings need to carry over, approve a one-time import of both bookings and usage so existing reservations still count toward capacity.

## 4. Server rules

- Parse requests with Zod and load the config by ID. Reuse transition and field validation, keep only validated answers for the active path, and derive the scope, resource, capacity, and quantity on the server.
- Reject malformed quantities with `400` and requests exceeding capacity with `409`. Reserve with one indexed `findOneAndUpdate` filtered by resource key and `used <= capacity - requested`, using `$inc` and upsert. A full resource fails the filter and the attempted insert collides with the unique key. Catch MongoDB code `11000` for that reservation upsert and return `409`. On a first-use race this can also cause a retryable conflict for a resource with capacity left. [MongoDB atomic writes](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/) · [MongoDB upsert behavior](https://www.mongodb.com/docs/manual/reference/command/update/) · [Mongoose atomic updates](https://mongoosejs.com/docs/tutorials/findoneandupdate)
- If the booking write definitively fails, decrement the reserved units by the same amount. If the write outcome is unclear, check the generated reference before releasing units. Log rollback failures without printing answers or credentials. A crash between writes can leave usage ahead of saved bookings. This standalone MongoDB design trades that recovery gap for keeping capacity checks safe without transactions.
- Keep Basic authentication on `/admin` and `/api/admin/*` using `ADMIN_PASSWORD`. Return no customer answers from public handlers or logs. Keep admin booking responses private and uncached.
- Validate flow IDs before joining them to the config directory. Keep exclusive file creation and protected starter IDs. Use a fresh flow ID for a different business because bookings and usage are tied to that ID.

## 5. Error format

All app-handled API errors use `{ "error": "A clear message" }` with the HTTP status in the table. The frontend already reads `error` as a string. A failed MongoDB health check uses the same shape with a message indicating whether configuration is missing or the database cannot be reached. Server logs and error responses omit connection strings, local file paths, and customer data.

## 6. File layout and build order

| Order | Files | Responsibility |
|---|---|---|
| 1 | New `src/lib/db.js`; change `app/api/health/route.js`, `package.json`, `package-lock.json`, `.env.example` | Add Mongoose, document environment variables, cache the connection, and ping MongoDB. Existing `.gitignore` already excludes `.env.local`. |
| 2 | New `src/models/Booking.js`, `src/models/Usage.js`, `tests/booking.test.js`; change `src/lib/bookingStore.js`, `src/lib/flowSchema.js`, `app/api/bookings/route.js`, `app/api/availability/route.js` | Define plain models, move booking and availability logic into the store, validate requests, and test capacity and rollback. |
| 3 | Change the existing routes under `app/api/admin/`, `app/api/flows/[flowId]/route.js`, `app/admin/page.jsx`, `src/lib/flowRegistry.js`, `src/lib/apiLog.js`, and `middleware.js` | Read MongoDB bookings in admin, centralize safe config file operations in the registry, and normalize errors while keeping protection. |
| 4 | Change `src/configs/flight-booking.json`, `src/components/admin/FlowBuilder.jsx`, `src/engine/FlowEngine.jsx`, and `tests/flow.test.js`; remove `app/api/mock/[resource]/route.js`; add `docs/RUN.md` and update `README.md` | Route form-only submissions to the real API, update confirmation wording and tests, and document setup and demo commands. |

Each group runs `npm test`, `npm run lint`, and `npm run build`, then gets an API smoke test and a separate commit. MongoDB integration tests use a separate test URI and a generated test database name. They cover invalid payloads, first-slot conflict, parallel requests for the last unit, over-capacity sessions, and releasing units on a failed booking save. Run them explicitly with test credentials and report skips if those credentials are absent from a regular test run.

## 7. Not building

- Payments, notifications, and per-business accounts. The demo needs one protected studio.
- Hotel inventory across overlapping stays. Count by city, hotel, room type, and check-in date.
- Multiple cinema seats in one booking. Each submission reserves one seat.
- External supplier reservations, config storage in MongoDB, and cross-document transactions. The backend supports plain local MongoDB.
