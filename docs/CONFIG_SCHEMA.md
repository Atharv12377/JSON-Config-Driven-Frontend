# JSON Config Schema

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

This document describes the format of a booking flow config file. Every config file lives in `src/configs/` and is a plain JSON file.

If you understand this format, you can create a new booking flow without touching any React code.

---

## Top-Level Structure

```json
{
  "flowId":        "flight-booking",
  "flowTitle":     "Flight Booking",
  "submitEndpoint": "/api/mock/flights",
  "steps": [ ... ]
}
```

| Key | Type | What it does |
|---|---|---|
| `flowId` | string | Unique identifier. Must match the URL parameter (`/flow/flight-booking`). |
| `flowTitle` | string | The human-readable name shown in the page header. |
| `submitEndpoint` | string | A URL to POST the collected data to (mocked in this prototype — data is logged to the console instead). |
| `steps` | array | The ordered list of steps in this flow. See below. |

---

## Step Object

Each item in `steps[]` is one "screen" the user sees.

```json
{
  "stepId": "trip-type",
  "title":  "What kind of trip?",
  "fields": [ ... ],
  "transitions": [ ... ]
}
```

| Key | Type | What it does |
|---|---|---|
| `stepId` | string | Unique identifier for this step, used by `transitions` to refer to other steps. |
| `title` | string | The heading shown at the top of the step card. |
| `fields` | array | The list of form fields rendered on this step. See below. |
| `transitions` | array | Rules for which step comes next. See the Transitions section. |

---

## Field Objects

Every item in `fields[]` has at minimum:

| Key | Type | What it does |
|---|---|---|
| `fieldId` | string | Unique key. Used as the HTML `id`, and as the key in the collected form data object. |
| `fieldType` | string | Which component to render. See the full list below. |
| `label` | string | The visible label shown above the input. |
| `required` | boolean | If `true`, the user must fill this field before advancing. |

### Extra keys by `fieldType`

| `fieldType` | Extra keys |
|---|---|
| `text` | `placeholder`, `minLength`, `maxLength` |
| `date` | _(none beyond the common ones)_ |
| `dropdown` | `options: [ { value, label } ]` |
| `radio` | `options: [ { value, label } ]` |
| `stepper` | `min`, `max`, `defaultValue` |
| `summary` | _(none — display only, no user input)_ |

---

## Transitions

`transitions` is an ordered list of rules. The engine evaluates them **top to bottom** and uses the first one that matches.

```json
"transitions": [
  {
    "condition": { "field": "tripType", "operator": "eq", "value": "round-trip" },
    "target": "travel-dates-return"
  },
  {
    "target": "travel-dates-oneway"
  }
]
```

A transition with **no `condition`** always matches — it acts as the default/fallback.

### Condition operators

| Operator | Meaning |
|---|---|
| `eq` | Field value equals the given `value` (exact match) |
| `neq` | Field value does NOT equal the given `value` |
| `gt` | Field value is greater than the given `value` (numeric) |
| `lt` | Field value is less than the given `value` (numeric) |

### The final step

The summary/confirmation step has an empty `transitions` array (`[]`). When the user clicks "Confirm Booking" on this step, the engine calls `submit()` instead of navigating.

---

## Fully Annotated Example

Below is a trimmed version of `flight-booking.json` with inline comments explaining every key.

```jsonc
{
  // A unique ID — must match the URL slug (/flow/flight-booking)
  "flowId": "flight-booking",

  // Shown in the page header
  "flowTitle": "Flight Booking",

  // Where the data would be sent in a real app (mocked here)
  "submitEndpoint": "/api/mock/flights",

  "steps": [
    {
      // This step's ID — other steps refer to it in their transitions
      "stepId": "trip-type",

      // The heading shown at the top of this step's card
      "title": "What kind of trip?",

      "fields": [
        {
          "fieldId": "tripType",     // key in the collected data object
          "fieldType": "radio",      // renders RadioGroupField component
          "label": "Trip Type",
          "required": true,
          "options": [
            { "value": "one-way",    "label": "One-Way" },
            { "value": "round-trip", "label": "Round-Trip" }
          ]
        }
      ],

      "transitions": [
        // If the user picked "round-trip", go to the step that shows both dates
        {
          "condition": { "field": "tripType", "operator": "eq", "value": "round-trip" },
          "target": "travel-dates-return"
        },
        // No condition = default fallback: go to the one-way dates step
        {
          "target": "travel-dates-oneway"
        }
      ]
    },

    // ... more steps ...

    {
      "stepId": "summary",
      "title": "Review your booking",
      "fields": [
        {
          "fieldId": "summary",
          "fieldType": "summary",    // display-only: shows all collected data
          "label": "Booking Summary"
        }
      ],
      "transitions": []              // empty = final step; triggers submit() on confirm
    }
  ]
}
```
