# Run FlowEngine with MongoDB

## 1. Install Node.js

Use Node.js 22. To check your installation, open PowerShell and run:

```powershell
node --version
npm.cmd --version
cd .\JSON-Config-Driven-Frontend-main
```

Run the `cd` command from the parent folder. Atlas only requires Node.js on your machine. The local option also requires MongoDB Community Server.

## 2. Choose a MongoDB option

**Option A · MongoDB Atlas Free**

1. Sign in to Atlas, open a project, and create a **Free (M0)** cluster.
2. Create a **database user** with read and write access to the `flowengine` database. Save its password.
3. Add your current IP address to the project's **IP Access List**.
4. Go to the cluster's **Connect → Drivers → Node.js**. Copy the `mongodb+srv://` string and replace its password placeholder with the database user's password. Percent-encode special characters in the password.
5. Use that URI for `MONGODB_URI` below. [Deploy a Free cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) · [Connect with a driver](https://www.mongodb.com/docs/atlas/driver-connection/)

**Option B · Local MongoDB on Windows**

1. Download the MongoDB Community Server MSI and select **Install MongoD as a Service** in the installer. Compass is optional. [Windows installation guide](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows/)
2. In PowerShell, check the service. If it is stopped, start it from an Administrator PowerShell.

   ```powershell
   Get-Service MongoDB
   Start-Service MongoDB
   ```

3. Use `mongodb://127.0.0.1:27017` for `MONGODB_URI`.

## 3. Configure and start FlowEngine

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

For local MongoDB, enter these values and choose your own admin password. For Atlas, replace the URI with the one from **Connect → Drivers**.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=flowengine
ADMIN_PASSWORD=replace-with-your-password
```

- `MONGODB_URI` tells Mongoose where MongoDB is and, for Atlas, how to authenticate.
- `MONGODB_DB` selects the database for this app. Mongoose initializes collections and indexes automatically.
- `ADMIN_PASSWORD` controls the FlowEngine studio. The username is `admin`.

```powershell
npm.cmd install
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd start
```

Open `http://localhost:3000`. No seed command is necessary. The example configs ship in `src/configs/`, and a new database starts with no bookings. The old JSON booking file is left untouched and is no longer read.

For integration tests, set `MONGODB_TEST_URI` to a separate test deployment. The suite creates and drops a randomly named test database. For a disposable local MongoDB instance, run:

```powershell
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:27017'
npm.cmd test
Remove-Item Env:MONGODB_TEST_URI
```

The normal test run skips the MongoDB integration suite when this variable is unset.

## 4. Five-minute browser demo

For the v2 editor walkthrough and the Atlas cutover, see [Config upgrade](CONFIG_UPGRADE.md). The class and cinema examples use fixed dates. Update expired events in a fresh copy of the sample before demoing.

1. Open the marketplace and choose **Glow Salon**.
2. Choose **Haircut**, **Asha**, and a fresh future date. Continue, select **10:00**, review, and submit. A reference confirms the booking. Reopen the same provider and date to see the slot disabled. The curl example below demonstrates the server's `409` directly.
3. Open **Cinema** and choose **City Cinema**, **Moon Station**, a fresh future date, and **11:30**. Reserve **A1**. Reopen the same screening and compare A1 with A2.
4. Open `http://localhost:3000/admin`. Sign in as `admin` and find the records under **Bookings**.
5. Choose **Upload JSON**. Copy `src/configs/flight-booking.json`, change its `flowId` to `demo-railway`, and change its title. Paste or select the JSON, publish, and open the new flow. Choose another unused ID on subsequent runs.
6. Open `http://localhost:3000/embed/salon-booking`, or open `public/glowsalon-demo.html` in your browser to show the widget on a plain HTML page.

## 5. API commands

Run these in a second PowerShell window while the production server is running. Each `--user admin` command prompts for the FlowEngine admin password.

### Health and config

```powershell
curl.exe -i http://localhost:3000/api/health
curl.exe -i http://localhost:3000/api/flows/salon-booking
curl.exe -i http://localhost:3000/api/flows/unknown-flow
```

Expect `200`, `200`, and `404`.

### Availability and double booking

```powershell
$demoDate = (Get-Date).AddDays(2).ToString('yyyy-MM-dd')
$availability = "http://localhost:3000/api/availability?flowId=salon-booking&catalogId=haircut&resourceId=asha&start=$demoDate"
$booking = @{
  flowId = 'salon-booking'
  booking = @{ catalogId = 'haircut'; resourceId = 'asha'; start = $demoDate; slot = '10:00' }
} | ConvertTo-Json -Depth 4 -Compress
curl.exe -i $availability
$booking | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' http://localhost:3000/api/bookings
$booking | curl.exe -i -H 'Content-Type: application/json' --data-binary '@-' http://localhost:3000/api/bookings
curl.exe -i $availability
```

For a free slot, expect `201` then `409`. The last availability response should show one used unit for `10:00`.

### Admin authentication, listings, publish, and delete

```powershell
curl.exe -i http://localhost:3000/api/admin/bookings
curl.exe -i --user admin http://localhost:3000/api/admin/bookings
curl.exe -i --user admin http://localhost:3000/api/admin/flows

$config = Get-Content -Raw .\src\configs\flight-booking.json | ConvertFrom-Json
$config.flowId = 'demo-api-flow'
$config.flowTitle = 'API demo flow'
$config | ConvertTo-Json -Depth 20 -Compress | curl.exe -i --user admin -H 'Content-Type: application/json' --data-binary '@-' http://localhost:3000/api/admin/flows
curl.exe -i http://localhost:3000/api/flows/demo-api-flow
curl.exe -i --user admin -X DELETE http://localhost:3000/api/admin/flows/demo-api-flow
```

The first call returns `401`. The authenticated listings return `200`. Publishing a fresh ID returns `201`, and deletion returns `200`.

## 6. Inspect the data

In Atlas, open **Browse Collections**. In Compass, connect with the same URI from `.env.local`. Open the database named by `MONGODB_DB`. The `bookings` collection contains references and submitted answers. The `usages` collection contains capacity counters. The first reservation initializes the collections.

## 7. Common problems

| Problem | What to check |
|---|---|
| Health returns `503` | Check `.env.local`, restart Next.js after changes, and verify that MongoDB is running and reachable. |
| Atlas connection fails | Check that your current IP is allowed, the cluster is running, and the URI contains a database user's credentials. |
| Admin keeps asking for a password | Use `admin` and the exact value of `ADMIN_PASSWORD`. Restart after changing it, and try a private browser window to clear cached credentials. |
| Port 3000 is busy | Stop the other app or run `npm.cmd start -- --port 3001`. Change the standalone HTML script URL if you use another port. |
| Duplicate slot test starts with `409` | Pick a fresh date, provider, or time slot. Previous bookings persist. |
| Config upload cannot save | Check that the host can write to `src/configs/`. |

## 8. Limits

- Hotel inventory is per city, hotel, room type, and check-in date. Overlapping stays are outside scope. Cinema reserves one seat per booking.
- Flight stores the request without holding airline inventory. Payments, notifications, and per-business accounts are outside scope.
- Existing JSON bookings were left in place. The MongoDB database starts empty.
- Usage and booking records are separate writes. Known booking-write failures release units. A process crash or prolonged outage between the writes can leave a counter too high. A simultaneous first reservation can also receive a retryable `409` even when a resource has spare capacity.
- Keep the config directory writable. A cluster of app instances needs a shared config directory or a future config storage change.

## 9. Files changed for the original MongoDB rollout

For the config v2 changes, see [Config upgrade](CONFIG_UPGRADE.md#files-changed).

| File | Change |
|---|---|
| `.env.example` | Lists MongoDB connection settings and the admin password variable. |
| `README.md` | Describes the MongoDB backend and links to this guide. |
| `package.json` | Adds Mongoose as the only new direct dependency. |
| `package-lock.json` | Records the installed dependency versions. |
| `docs/BACKEND_PLAN.md` | Records the approved plan, API contract, and model design. |
| `docs/RUN.md` | Explains setup, verification, API examples, and limitations. |
| `docs/BOOKING_ARCHITECTURE.md` | Points readers of the original architecture note to the MongoDB design. |
| `docs/BOOKING_DEMO.md` | Points readers of the original demo report to the current run guide. |
| `src/lib/db.js` | Caches the connection and checks MongoDB reachability. |
| `src/models/Booking.js` | Defines stored submissions and the unique reference. |
| `src/models/Usage.js` | Defines indexed capacity counters. |
| `src/lib/bookingStore.js` | Validates the active path, reserves capacity, saves records, and releases failed reservations. |
| `src/lib/flowSchema.js` | Adds the booking request schema and resolves legacy mock URLs. |
| `src/lib/flowRegistry.js` | Handles validated config publishing and deletion. |
| `src/lib/apiLog.js` | Returns consistent error bodies and safe database errors. |
| `app/api/health/route.js` | Reports whether MongoDB is reachable. |
| `app/api/availability/route.js` | Reads scoped usage through the booking store. |
| `app/api/bookings/route.js` | Validates request bodies and submits to the booking store. |
| `app/api/flows/[flowId]/route.js` | Uses shared error handling for config reads. |
| `app/api/admin/flows/route.js` | Delegates protected config publication to the registry. |
| `app/api/admin/flows/[flowId]/route.js` | Delegates protected config deletion to the registry. |
| `app/api/admin/bookings/route.js` | Returns MongoDB records to admins with caching disabled. |
| `app/api/mock/[resource]/route.js` | Removed the simulated submission route. |
| `app/admin/page.jsx` | Shows MongoDB bookings and distinguishes form-only submissions. |
| `app/flow/[flowId]/page.jsx` | Explains when a flow saves a request for review. |
| `src/configs/flight-booking.json` | Sends flight requests to the real booking endpoint. |
| `src/components/admin/FlowBuilder.jsx` | Generates configs that submit to the real endpoint. |
| `src/engine/FlowEngine.jsx` | Confirms when a form-only request is saved. |
| `tests/booking.test.js` | Checks validation, conflicts, capacity, and rollback in a separate MongoDB database. |
| `tests/flow.test.js` | Checks that older mock URLs still load and submit through the real route. |
