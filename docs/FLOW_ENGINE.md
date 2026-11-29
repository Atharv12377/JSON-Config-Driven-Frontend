# The Flow Engine — How It Works

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

This document explains, in plain language, how the engine takes a JSON config file and turns it into a working multi-step booking form.

You don't need to read the other docs first. Everything here is self-contained.

---

## The Big Picture

Imagine the config file as a **map** of rooms in a building. Each room is a step with a set of questions. The doors between rooms have labels ("go here if the user said round-trip; otherwise go that way"). The engine is the person who reads the map and guides you through the building.

```
JSON Config (the map)
        │
        ▼
┌──────────────────────────────────────────────────────────┐
│                     FlowEngine.jsx                       │
│                                                          │
│  ┌──────────────┐   validate   ┌────────────────────┐   │
│  │ useFlowState │ ──────────►  │ validateStep.js     │   │
│  │  (the state) │              └────────────────────┘   │
│  │              │   navigate   ┌────────────────────┐   │
│  │              │ ──────────►  │ evaluateTransitions │   │
│  └──────────────┘              └────────────────────┘   │
│          │                                               │
│          ▼                                               │
│   Render current step's fields via FIELD_REGISTRY        │
└──────────────────────────────────────────────────────────┘
```

---

## Three Pieces of State

The engine tracks three things at all times (managed by the `useFlowState` hook):

| State | What it is |
|---|---|
| `currentStepId` | The ID of the step currently shown on screen |
| `formData` | A key→value map of everything the user has typed/selected so far (persisted across all steps) |
| `history` | A stack of past step IDs — used to go back without losing data |

---

## What Happens When the User Clicks "Next"

This is the core loop. It runs every time the user clicks the Next button:

```
1. VALIDATE
   validateStep(currentStep.fields, formData)
   → If any required field is empty (or fails min/maxLength), show an error and stop.

2. EVALUATE TRANSITIONS
   evaluateTransitions(formData, currentStep.transitions)
   → Walk through the transitions[] list top-to-bottom.
   → Use the first transition whose condition is true (or the first with no condition).
   → That transition's "target" is the next stepId.

3. NAVIGATE
   Push the current stepId onto history[].
   Set currentStepId = nextStepId.
   Clear any error messages.
```

---

## Transition Evaluation — Step by Step

Given this transition list from the flight config:

```json
"transitions": [
  { "condition": { "field": "tripType", "operator": "eq", "value": "round-trip" }, "target": "travel-dates-return" },
  { "target": "travel-dates-oneway" }
]
```

And `formData = { "tripType": "one-way" }`:

1. Check first transition: does `formData.tripType === "round-trip"`? → **No**
2. Check second transition: no condition → **always true**
3. Result: go to `"travel-dates-oneway"`

If the user had picked `"round-trip"`, step 1 would have matched and the engine would navigate to `"travel-dates-return"` instead — the one-way dates step is skipped entirely.

---

## What Happens When the User Clicks "Back"

```
1. Pop the last stepId off history[].
2. Set currentStepId = that popped stepId.
3. formData is NOT cleared — the user's answers are preserved.
```

---

## The Field Registry

Inside `FlowEngine.jsx` there is a single object called `FIELD_REGISTRY`:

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

When the engine renders a step, it loops through `step.fields[]`. For each field, it looks up `FIELD_REGISTRY[field.fieldType]` to find the right component, then renders it with the field's config, the current value, and the `updateField` callback.

There are **no if/else or switch statements** in the engine for field types — the registry handles it all. To add a new field type, you add one line to the registry.

---

## The Confirmation Step

When the user reaches the summary step (identified by containing a field of type `"summary"`), the "Next" button is replaced with "Confirm Booking". Clicking it calls `submit()`, which:

1. Logs the full `formData` object to the browser console.
2. Sets `isSubmitted = true`.
3. The engine renders a "Booking Confirmed" screen instead of the step form.

---

## Flow Diagram — Flight Booking

```
[trip-type]
    │
    ├─ tripType === "round-trip" ──► [travel-dates-return]
    │                                        │
    └─ (default) ──────────────► [travel-dates-oneway]
                                             │
                                     (merge here)
                                             │
                                   [passenger-details]
                                             │
                                        [summary]
                                             │
                                      ✓ CONFIRMED
```

---

## Where Each File Lives

| File | Role |
|---|---|
| `src/engine/FlowEngine.jsx` | The React component — renders fields, nav buttons, confirmed screen |
| `src/engine/useFlowState.js` | React hook — owns all state, exposes `goNext`, `goBack`, `submit`, `updateField` |
| `src/engine/evaluateTransitions.js` | Pure function — picks the next step from a transitions array |
| `src/engine/validateStep.js` | Pure function — returns a map of fieldId → error message |
