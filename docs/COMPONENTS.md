# Reusable Field Components

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

This document describes the six field components used in the prototype. Every one of them is driven entirely by its field config object — none of them contain any booking-specific logic.

You don't need to read the other docs first.

---

## How Components Are Connected to the Engine

Inside `FlowEngine.jsx` there is a **Field Registry** — a plain JavaScript object that maps a `fieldType` string to a React component:

```js
const FIELD_REGISTRY = {
  text:     TextField,
  dropdown: DropdownField,
  date:     DateField,
  radio:    RadioGroupField,
  stepper:  NumberStepperField,
  summary:  SummaryField,
};
```

When the engine renders a step, it looks up the component for each field's `fieldType` and passes three props:

| Prop | What it is |
|---|---|
| `field` | The full field config object from the JSON |
| `value` | The current value for this field (from `formData`) |
| `onChange` | A callback: `(fieldId, newValue) => void` — called on every user interaction |
| `error` | An optional error string from the validator (shown in red below the input) |

Every component has this same interface. That's what makes them generic — you could use any of them in any flow.

---

## Component Reference

### `TextField` — `fieldType: "text"`

A standard single-line text input.

**Config keys it uses:**
| Key | Effect |
|---|---|
| `label` | The visible label above the input |
| `placeholder` | Grey hint text inside the input |
| `required` | Adds a red asterisk to the label |
| `minLength` | Validated by `validateStep.js` (minimum character count) |
| `maxLength` | Validated by `validateStep.js` (maximum character count) |

**Used in:** flight-booking → origin, destination; hotel-booking → city

---

### `DropdownField` — `fieldType: "dropdown"`

A `<select>` element populated from the config's `options` array.

**Config keys it uses:**
| Key | Effect |
|---|---|
| `label` | The visible label |
| `options` | Array of `{ value, label }` objects — each becomes an `<option>` |
| `required` | Validated on Next click |

Adding a new option to the JSON (e.g. a new room type) appears in the dropdown automatically — no code change.

**Used in:** hotel-booking → roomType

---

### `DateField` — `fieldType: "date"`

A native `<input type="date">` — the browser provides the date picker. Dates are stored as ISO strings (`YYYY-MM-DD`).

The minimum selectable date is automatically set to today, preventing users from booking in the past.

**Config keys it uses:**
| Key | Effect |
|---|---|
| `label` | The visible label |
| `required` | Validated on Next click |

**Used in:** flight-booking → departureDate, returnDate; hotel-booking → checkIn, checkOut

---

### `RadioGroupField` — `fieldType: "radio"`

A row of styled radio buttons. Each button represents one option from the config's `options` array. Clicking a button visually highlights it and stores its `value` in `formData`.

The selected value is what the transition evaluator reads to decide where to navigate next — but the component itself knows nothing about that.

**Config keys it uses:**
| Key | Effect |
|---|---|
| `label` / `legend` | The accessible label for the group |
| `options` | Array of `{ value, label }` objects |
| `required` | Validated on Next click |

**Used in:** flight-booking → tripType (one-way vs round-trip)

---

### `NumberStepperField` — `fieldType: "stepper"`

A +/− stepper control for small whole numbers (passengers, guests). Much easier to use than a plain number input for this kind of value.

The − button is disabled when the value equals `min`; the + button is disabled when the value equals `max`. The starting value is set to `defaultValue` when the flow first loads.

**Config keys it uses:**
| Key | Effect |
|---|---|
| `label` | The visible label |
| `min` | Minimum allowed value (disables − at this point) |
| `max` | Maximum allowed value (disables + at this point) |
| `defaultValue` | Starting value when the flow loads |
| `required` | Validated on Next click |

**Used in:** flight-booking → adults, children; hotel-booking → guests

---

### `SummaryField` — `fieldType: "summary"`

A display-only component shown on the final step. It receives the entire `formData` object and the full `config`, then renders a neat table of every field the user filled in, with human-readable labels (looked up from the config).

This component accepts **no user input**. It has no `onChange` handler. When the engine detects a `summary` field on the current step, it replaces the "Next" button with "Confirm Booking".

**Props it uses (different from other components):**
| Prop | What it is |
|---|---|
| `config` | The full flow config, used to look up human-readable labels for each `fieldId` |
| `formData` | The complete collected data object |

**Used in:** both flows → summary step

---

## Adding a New Field Type

1. Create a new component in `src/components/`, following the same interface as the others.
2. Import it in `src/engine/FlowEngine.jsx`.
3. Add one line to `FIELD_REGISTRY`: `"myType": MyComponent`.
4. Use `"fieldType": "myType"` in any JSON config.

No other files need to change.
