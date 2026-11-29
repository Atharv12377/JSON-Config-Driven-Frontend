# FlowEngine booking architecture

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

This note describes the original file-backed architecture. The [MongoDB backend plan](BACKEND_PLAN.md) covers the current storage design.

A business supplies a JSON file. An administrator uploads it, and the same Next.js application renders the resulting booking flow on the marketplace or in an iframe. The application owns the booking API and keeps the demo's reservations on the server.

```mermaid
flowchart TD
    A[Admin upload or visual builder] --> B[Admin flows API]
    B --> C[Zod validation and config directory]
    C --> D[Marketplace and flow page]
    C --> E[Embed page]
    D --> F[FlowEngine and field registry]
    E --> F
    F --> G[Availability and booking APIs]
    G --> H[Local JSON booking store]
    H --> I[Password-protected bookings list]
```

## How JSON drives the form

| Config keys | How the engine uses them |
|---|---|
| `flowId`, `flowTitle`, `description` | Set the flow URL, title, and description. |
| `brand`, `icon`, `benefits`, `listedOnMarketplace` | Control presentation and marketplace visibility. |
| `steps[].fields` | Map `fieldType` to a React field in `FIELD_REGISTRY`. Labels, choices, and constraints come from JSON. |
| `steps[].transitions` | Choose the first matching next step. The Zustand store retains the answers and navigation history. |
| `availability.dependsOn` | Identify the previous answers the picker needs before fetching availability. |
| `bookingRules` | Identify the reserved field, the values that distinguish one reservation scope, and the optional quantity field. |
| `submitEndpoint` | Receives the submitted answers. The four reservation examples use `/api/bookings`. Flight uses the mock route. |

## Example config shapes

These excerpts show the booking-specific keys. The linked JSON files contain complete uploadable configs.

| Case | Booking rules | Resource field |
|---|---|---|
| [Salon](../src/configs/salon-booking.json) | `{"resourceField":"slot","scopeFields":["provider","date"]}` | A `slotPicker` lists appointments such as `10:00`, each with capacity one. |
| [Class](../src/configs/class-booking.json) | `{"resourceField":"session","scopeFields":["subject"],"seatsField":"seats"}` | A `slotPicker` shows the remaining seats in each session. A `stepper` supplies the requested quantity. |
| [Cinema](../src/configs/movie-booking.json) | `{"resourceField":"seat","scopeFields":["theater","movie","showDate","showtime"]}` | A `seatMap` with rows A–E and eight seats per row generates seat codes such as A1. |
| [Hotel](../src/configs/hotel-booking.json) | `{"resourceField":"roomType","scopeFields":["city","hotel","checkIn"]}` | A `slotPicker` shows stock per room type. Check-out must follow check-in. |
| [Flight](../src/configs/flight-booking.json) | Uses `/api/mock/flights` without reservation rules. | Conditional transitions choose one-way or return dates using the existing fields. |

## What happens when someone books

1. The availability endpoint reads the current units used for each resource in the selected scope.
2. The picker disables full options, and capacity-based choices show how many units remain.
3. The booking endpoint loads the config, validates the selected path and resource, and checks capacity again.
4. The server saves the booking and returns a reference with `201`. If the requested units exceed capacity, it returns `409`.
5. Public endpoints return config definitions, health status, availability counts, or the current submission's acknowledgement. The password-protected bookings endpoint is the only listing of saved reservations.

The demo uses a single writable Node.js server. Bookings live in `data/bookings.json`, and configs live in `src/configs/`. Hotel inventory is grouped by check-in date. The demo omits overlapping-stay calculations, payments, and external provider integrations.
