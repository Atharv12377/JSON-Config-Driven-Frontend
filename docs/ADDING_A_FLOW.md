# How to Create a New Booking Flow

This guide walks you through writing a new JSON config file from scratch.
No React knowledge needed — if you can write JSON, you can add a new booking type.

After reading this you will be able to create any booking flow using the six available field types.

---

## The 3-step process

1. **Write** a new JSON file in `src/configs/`
2. **Register** it in `src/pages/FlowPage.jsx` (2 lines)
3. **Add a card** in `src/pages/Home.jsx` (6 lines)

That is all. The engine, validation, navigation, and summary screen are already built.

---

## Step 1 — Write the JSON file

Create a file: `src/configs/your-booking.json`

Every config file has the same top-level shape:

```json
{
  "flowId":         "your-booking",
  "flowTitle":      "Your Booking",
  "submitEndpoint": "/api/mock/your-booking",
  "steps": [ ]
}
```

| Key | Required | What it does |
|---|---|---|
| `flowId` | Yes | URL identifier. Must match what you put in `FlowPage.jsx`. Use lowercase and hyphens only. |
| `flowTitle` | Yes | Human-readable name. Shown in the page header. |
| `submitEndpoint` | Yes | Where form data is sent on confirmation. Mocked in this prototype — just a string. |
| `steps` | Yes | Ordered array of step objects. The first item is always the first step shown. |

---

## Step 2 — Define your steps

Each item in `steps[]` is one screen the user sees:

```json
{
  "stepId":     "my-step",
  "title":      "A question for the user",
  "fields":     [ ],
  "transitions": [ ]
}
```

| Key | Required | What it does |
|---|---|---|
| `stepId` | Yes | Unique ID for this step. Other steps refer to it in `transitions`. Lowercase + hyphens. |
| `title` | Yes | The heading shown at the top of the form card. |
| `fields` | Yes | Array of field objects rendered on this step. See the full field reference below. |
| `transitions` | Yes | Rules for where to go when the user clicks Continue. See the transitions section. |

### Order of steps matters

Steps are navigated in the order defined by `transitions`, not by their position in the array.
However, the first item in the `steps[]` array is always the starting step.

---

## Step 3 — Add fields

Each object in `fields[]` represents one input on that step.

Every field, regardless of type, **must** have these three keys:

```json
{
  "fieldId":   "myField",
  "fieldType": "text",
  "label":     "Label shown to the user"
}
```

| Key | Required | What it does |
|---|---|---|
| `fieldId` | Yes | Unique key. Becomes the key in the collected data object. Lowercase camelCase (e.g. `checkIn`, `guestCount`). |
| `fieldType` | Yes | Which input component to render. See all six types below. |
| `label` | Yes | The text shown above the input. Also used on the summary screen. |
| `required` | No | If `true`, the user cannot advance without filling this field. Default: `false`. |

---

## All six field types

---

### `"fieldType": "text"` — Single-line text input

Use for: names, cities, destinations, free text.

```json
{
  "fieldId":    "city",
  "fieldType":  "text",
  "label":      "City or Hotel Name",
  "placeholder": "e.g. Paris, France",
  "required":   true,
  "minLength":  2,
  "maxLength":  100
}
```

| Key | Required | Type | What it does |
|---|---|---|---|
| `placeholder` | No | string | Grey hint text inside the input. |
| `required` | No | boolean | Makes the field mandatory. |
| `minLength` | No | number | Minimum number of characters. Shows error if too short. |
| `maxLength` | No | number | Maximum number of characters. Shows error if too long. |

---

### `"fieldType": "dropdown"` — Select menu

Use for: room types, seat preferences, movie titles, nationalities, any fixed list.

```json
{
  "fieldId":   "roomType",
  "fieldType": "dropdown",
  "label":     "Room Type",
  "required":  true,
  "options": [
    { "value": "standard", "label": "Standard Room" },
    { "value": "deluxe",   "label": "Deluxe Room" },
    { "value": "suite",    "label": "Suite" }
  ]
}
```

| Key | Required | Type | What it does |
|---|---|---|---|
| `required` | No | boolean | Makes selection mandatory. |
| `options` | **Yes** | array | List of choices. Each item must have `value` (stored in data) and `label` (shown to user). |

**Note:** `value` is what gets saved in the form data. `label` is what the user reads.
Keep `value` short and machine-friendly (`"deluxe"`), and `label` human-friendly (`"Deluxe Room"`).

---

### `"fieldType": "date"` — Date picker

Use for: departure dates, check-in / check-out, show dates, appointment dates.

```json
{
  "fieldId":  "departureDate",
  "fieldType": "date",
  "label":    "Departure Date",
  "required": true
}
```

| Key | Required | Type | What it does |
|---|---|---|---|
| `required` | No | boolean | Makes date selection mandatory. |

**Note:** The browser's native date picker is used. The minimum selectable date is always set to today automatically — users cannot pick a date in the past. Dates are stored as `YYYY-MM-DD` strings.

---

### `"fieldType": "radio"` — Radio button group

Use for: trip type (one-way / round-trip), ticket class, yes/no choices, any small fixed set of options where you want all choices visible at once.

```json
{
  "fieldId":   "tripType",
  "fieldType": "radio",
  "label":     "Trip Type",
  "required":  true,
  "options": [
    { "value": "one-way",    "label": "One-Way" },
    { "value": "round-trip", "label": "Round-Trip" }
  ]
}
```

| Key | Required | Type | What it does |
|---|---|---|---|
| `required` | No | boolean | The user must select one before advancing. |
| `options` | **Yes** | array | Same structure as dropdown: `value` + `label`. |

**When to use radio vs dropdown:**
- Use `radio` when there are **2–5 options** and you want them all visible side by side.
- Use `dropdown` when there are **5+ options** or the list might grow.

**Tip:** The `value` from a radio field is what the transition engine reads for conditional branching (e.g. "if `tripType` equals `round-trip`, go to the return-date step").

---

### `"fieldType": "stepper"` — Number +/− stepper

Use for: passenger count, guest count, ticket quantity, room count. Any small whole number.

```json
{
  "fieldId":     "adults",
  "fieldType":   "stepper",
  "label":       "Adult Tickets",
  "required":    true,
  "min":         1,
  "max":         9,
  "defaultValue": 1
}
```

| Key | Required | Type | What it does |
|---|---|---|---|
| `required` | No | boolean | Validates that the value is at least `min`. |
| `min` | No | number | Lowest allowed value. The − button is disabled at this point. Default: `0`. |
| `max` | No | number | Highest allowed value. The + button is disabled at this point. |
| `defaultValue` | No | number | Starting value when the flow loads. If omitted, defaults to `min`. |

---

### `"fieldType": "summary"` — Review screen (display only)

Use for: **the final step only**. Renders a table of everything the user has entered. No user input — this is read-only.

```json
{
  "fieldId":   "summary",
  "fieldType": "summary",
  "label":     "Booking Summary"
}
```

When the engine detects a `summary` field on the current step, it automatically replaces the "Continue" button with a "Confirm booking" button.

**Rules:**
- Only add one `summary` field per flow.
- It should always be on the last step.
- The last step's `transitions` array should be empty: `"transitions": []`.

---

## Transitions — controlling navigation

`transitions` is an ordered list of rules. The engine checks them **top to bottom** and navigates to the first one that matches.

### Unconditional transition (always go here)

```json
"transitions": [
  { "target": "next-step-id" }
]
```

Use this for linear flows where there is no branching.

### Conditional transition (go here only if...)

```json
"transitions": [
  {
    "condition": {
      "field":    "tripType",
      "operator": "eq",
      "value":    "round-trip"
    },
    "target": "return-date-step"
  },
  {
    "target": "passenger-step"
  }
]
```

The last transition should always have **no condition** — it acts as the default fallback.

### All four condition operators

| Operator | Meaning | Example |
|---|---|---|
| `eq` | Equals | `tripType` is exactly `"round-trip"` |
| `neq` | Does not equal | `tripType` is anything except `"one-way"` |
| `gt` | Greater than (number) | `adults` is more than `4` |
| `lt` | Less than (number) | `guests` is fewer than `2` |

### Final step

The summary step has an **empty transitions array**:

```json
"transitions": []
```

---

## Validation — what is checked automatically

You do not need to write any validation code. The engine validates fields automatically based on the keys in your JSON.

| JSON key | Applies to | What triggers an error |
|---|---|---|
| `required: true` | All field types | Field is empty when user clicks Continue |
| `minLength: N` | `text` | Value has fewer than N characters |
| `maxLength: N` | `text` | Value has more than N characters |
| `min: N` | `stepper` | Value is below N |
| `max: N` | `stepper` | Value is above N |

Errors appear as red text directly below the failing field. The user cannot advance until all errors are resolved.

---

## Complete example — Car Rental booking

Here is a complete, working config you can copy and adapt:

```json
{
  "flowId":         "car-rental",
  "flowTitle":      "Car Rental",
  "submitEndpoint": "/api/mock/cars",
  "steps": [
    {
      "stepId": "pickup-location",
      "title":  "Where do you need the car?",
      "fields": [
        {
          "fieldId":    "pickupCity",
          "fieldType":  "text",
          "label":      "Pick-up City",
          "placeholder": "e.g. Mumbai",
          "required":   true,
          "minLength":  2
        },
        {
          "fieldId":   "carClass",
          "fieldType": "radio",
          "label":     "Car Class",
          "required":  true,
          "options": [
            { "value": "economy",   "label": "Economy" },
            { "value": "standard",  "label": "Standard" },
            { "value": "suv",       "label": "SUV" },
            { "value": "luxury",    "label": "Luxury" }
          ]
        }
      ],
      "transitions": [
        { "target": "rental-dates" }
      ]
    },
    {
      "stepId": "rental-dates",
      "title":  "When do you need it?",
      "fields": [
        {
          "fieldId":  "pickupDate",
          "fieldType": "date",
          "label":    "Pick-up Date",
          "required": true
        },
        {
          "fieldId":  "returnDate",
          "fieldType": "date",
          "label":    "Return Date",
          "required": true
        }
      ],
      "transitions": [
        { "target": "driver-details" }
      ]
    },
    {
      "stepId": "driver-details",
      "title":  "Driver details",
      "fields": [
        {
          "fieldId":    "driverName",
          "fieldType":  "text",
          "label":      "Full Name",
          "placeholder": "As on driving licence",
          "required":   true,
          "minLength":  3
        },
        {
          "fieldId":   "transmission",
          "fieldType": "dropdown",
          "label":     "Transmission Preference",
          "required":  true,
          "options": [
            { "value": "automatic", "label": "Automatic" },
            { "value": "manual",    "label": "Manual" }
          ]
        },
        {
          "fieldId":     "drivers",
          "fieldType":   "stepper",
          "label":       "Number of Drivers",
          "min":         1,
          "max":         3,
          "defaultValue": 1,
          "required":    true
        }
      ],
      "transitions": [
        { "target": "summary" }
      ]
    },
    {
      "stepId": "summary",
      "title":  "Review your booking",
      "fields": [
        {
          "fieldId":   "summary",
          "fieldType": "summary",
          "label":     "Booking Summary"
        }
      ],
      "transitions": []
    }
  ]
}
```

---

## Step 4 — Register it in FlowPage.jsx

Open `src/pages/FlowPage.jsx`. Add **two lines**:

```js
// 1. Add this import at the top (with the other imports)
import carRentalConfig from '../configs/car-rental.json';

// 2. Add this entry to CONFIG_MAP
const CONFIG_MAP = {
  'flight-booking':  flightConfig,
  'hotel-booking':   hotelConfig,
  'movie-booking':   movieConfig,
  'car-rental':      carRentalConfig,   // ← add this
};
```

---

## Step 5 — Add a card in Home.jsx

Open `src/pages/Home.jsx`. Add one object to the `FLOWS` array:

```js
{
  id:          'car-rental',
  title:       'Car Rental',
  description: 'Reserve a car in your city. Choose your class, dates, and transmission.',
  accent:      '#7c3aed',   // any CSS hex colour
},
```

The `accent` colour is used for the left border strip on the card. Pick any colour that suits the booking type.

---

## Quick reference card

```
fieldType    | Input shown        | Key options
─────────────|────────────────────|──────────────────────────────────────────────
text         | Text input         | placeholder, required, minLength, maxLength
dropdown     | Select menu        | options[], required
date         | Date picker        | required
radio        | Radio buttons      | options[], required
stepper      | +/− counter        | min, max, defaultValue, required
summary      | Read-only table    | (none — display only, always last step)
```

```
operator | Meaning
─────────|─────────────────────────────
eq       | equals
neq      | does not equal
gt       | greater than (numeric)
lt       | less than (numeric)
```
