# Codebase Deep-Dive — How Everything Works Together

> **Who this is for:** Anyone reading this project for the first time. You don't need to be an expert — if you know basic React, this document will get you from zero to fully understanding the codebase in one read.

---

## The One Big Idea

Before diving into files, understand this:

> **The app has no hardcoded booking logic anywhere.** Instead, a JSON file describes a complete booking flow, and a generic engine reads that JSON and builds the UI from it at runtime.

This means:
- The flight form, hotel form, and movie form all use **the exact same React code**.
- Adding a fourth booking type requires writing **a JSON file**, not writing new React components.

Everything in the codebase exists to make this idea work.

---

## The Full Picture — How All Files Connect

```
main.jsx
  └─▶ App.jsx  (sets up URL routing)
        ├─▶ Home.jsx            (shows the list of booking options)
        └─▶ FlowPage.jsx        (when user picks a flow)
              ├── reads: CONFIG_MAP → picks the right JSON config
              └─▶ FlowEngine.jsx  (the engine — renders ONE step at a time)
                    ├── calls: useFlowState.js   (owns all state)
                    │             ├── calls: validateStep.js
                    │             └── calls: evaluateTransitions.js
                    └── renders: field components (TextField, DropdownField, etc.)
                                  driven by FIELD_REGISTRY
```

Read the sections below to understand each layer.

---

## Layer 1 — The Entry Point (`main.jsx` → `App.jsx`)

**What happens when you open the browser:**

`main.jsx` is the very first file that runs. Its only job is to mount the React app into the `<div id="root">` in `index.html`. Think of it as the "on switch."

```
Browser opens → index.html loads → main.jsx runs → mounts <App />
```

`App.jsx` then sets up the **router** — the system that decides which page to show based on the URL.

```
URL = "/"                   → show <Home />
URL = "/flow/flight-booking" → show <FlowPage />
URL = "/flow/hotel-booking"  → show <FlowPage />
URL = "/flow/movie-booking"  → show <FlowPage />
```

Notice that all three booking flows point to **the same component** (`FlowPage`). The URL just carries a different `flowId` parameter each time.

**Files involved:** `src/main.jsx`, `src/App.jsx`

---

## Layer 2 — The Home Page (`Home.jsx`)

**What the user sees first:**

`Home.jsx` shows a card for each available booking flow. These cards are defined in a plain JavaScript array called `FLOWS` at the top of the file:

```js
const FLOWS = [
  { id: 'flight-booking', title: 'Flight Booking', icon: '✈️', accent: '#6366f1', ... },
  { id: 'hotel-booking',  title: 'Hotel Booking',  icon: '🏨', accent: '#10b981', ... },
  { id: 'movie-booking',  title: 'Movie Booking',  icon: '🎬', accent: '#f59e0b', ... },
];
```

The component loops over this array and renders a card for each one. Clicking a card navigates the browser to `/flow/<id>` — for example, clicking "Movie Booking" sends the user to `/flow/movie-booking`.

**What `Home.jsx` does NOT do:**
- It doesn't load any JSON configs.
- It doesn't render any booking forms.
- It's purely a navigation screen.

**Files involved:** `src/pages/Home.jsx`, `src/styles/Home.css`

---

## Layer 3 — The Flow Page (`FlowPage.jsx`)

**The bridge between a URL and a JSON config:**

When the user clicks a card and arrives at `/flow/movie-booking`, `FlowPage.jsx` runs. It does three things:

### Step A — Read the URL parameter
```js
const { flowId } = useParams();
// flowId is now the string "movie-booking"
```
`useParams()` is a React Router function. It reads the `:flowId` part of the URL.

### Step B — Look up the matching JSON config
```js
const CONFIG_MAP = {
  'flight-booking': flightConfig,
  'hotel-booking':  hotelConfig,
  'movie-booking':  movieConfig,
};

const config = CONFIG_MAP[flowId];
// config is now the full parsed movie-booking.json object
```
`CONFIG_MAP` is a simple JavaScript object that maps each string ID to an imported JSON file. If the `flowId` from the URL doesn't exist in the map, the page shows a "Flow not found" error instead of crashing.

### Step C — Hand the config to the engine
```jsx
<FlowEngine key={flowId} config={config} />
```
This is the entire job of `FlowPage`. It receives the config, and passes it to `FlowEngine`. From this point, `FlowPage` is done — the engine takes over.

> **The `key={flowId}` trick:** React uses `key` to decide when to destroy and recreate a component. By setting `key={flowId}`, we guarantee that switching from the flight flow to the hotel flow creates a completely fresh engine with no leftover state.

**Files involved:** `src/pages/FlowPage.jsx`, `src/styles/FlowPage.css`

---

## Layer 4 — The Engine (`FlowEngine.jsx`)

**This is the heart of the entire project.**

`FlowEngine` receives one prop: `config` (the parsed JSON). It has no idea whether this config is for flights, hotels, movies, or anything else. It reads the config structure and renders whatever it describes.

### What FlowEngine renders

On every render, it does the following:

**1. Ask `useFlowState` for current state**
```js
const { currentStep, formData, errors, history, isSubmitted, ... } = useFlowState(config);
```
All state lives in `useFlowState` (see Layer 5). The engine just reads what state to display.

**2. Check if the booking is complete**
```js
if (isSubmitted) {
  return <ConfirmationScreen />;
}
```
If the user has confirmed their booking, the engine renders a "Booking Confirmed" screen and stops.

**3. Calculate progress**
```js
const stepIndex  = config.steps.findIndex(s => s.stepId === currentStep.stepId);
const totalSteps = config.steps.length;
const progressPct = ((stepIndex + 1) / totalSteps) * 100;
```
This drives the animated progress bar at the top. If there are 6 steps and we're on step 2, the bar fills to 33%.

**4. Render this step's fields using the Field Registry**

This is the most important part. The engine loops over `currentStep.fields` and for each field, looks up which React component to render:

```js
const FIELD_REGISTRY = {
  text:     TextField,
  dropdown: DropdownField,
  date:     DateField,
  radio:    RadioGroupField,
  stepper:  NumberStepperField,
  summary:  SummaryField,
};

const Component = FIELD_REGISTRY[field.fieldType];
```

If a field in the JSON says `"fieldType": "dropdown"`, the registry returns `DropdownField`. The engine renders it. **There are no `if/else` statements for field types** — the registry object handles it all.

**5. Pass only what each component needs**
```jsx
<Component
  field={field}                        // the full field config object
  value={formData[field.fieldId]}      // the current stored value
  onChange={updateField}               // what to call when the user types
  error={errors[field.fieldId]}        // an error string, or undefined
/>
```

**6. Show navigation buttons**
- **Back button** — only visible when `history.length > 0` (you can't go back from the first step)
- **Next button** — shown on all steps except the summary
- **Confirm Booking button** — shown only on the summary step (detected by checking if any field has `fieldType: "summary"`)

**Files involved:** `src/engine/FlowEngine.jsx`

---

## Layer 5 — The State Manager (`useFlowState.js`)

**All the runtime memory of a booking session.**

`useFlowState` is a **custom React hook** — a function that uses React's built-in state system and packages it up cleanly for `FlowEngine` to use. The engine calls it once; the hook returns everything the engine needs.

### The four pieces of state it tracks

| State variable | Type | What it holds |
|---|---|---|
| `currentStepId` | string | The `stepId` of the step currently on screen |
| `formData` | object | Every value the user has entered, e.g. `{ city: "Paris", guests: 2 }` |
| `history` | array | A stack of past step IDs, e.g. `["destination", "stay-dates"]` |
| `errors` | object | Validation errors, e.g. `{ city: "City or Hotel Name is required." }` |
| `isSubmitted` | boolean | `true` once the user clicks "Confirm Booking" |

### Initial state

When the hook first runs, it scans the config for any fields that have a `defaultValue` and pre-populates `formData` with them:

```js
// If hotel-booking.json has: { "fieldId": "guests", "defaultValue": 1 }
// Then formData starts as: { guests: 1 }
```

This is why the guest stepper shows "1" by default without the user touching anything.

### The four actions it exposes

#### `updateField(fieldId, value)`
Called by a field component every time the user changes something (types a letter, picks a date, clicks a radio button). It updates `formData` and simultaneously clears any existing error for that field.

```
User types "Par" into city field
  → TextField calls: onChange("city", "Par")
  → updateField runs: formData.city = "Par", errors.city = cleared
```

#### `goNext()`
Called when the user clicks "Next →". Runs three steps in order:

```
Step 1: validateStep(currentStep.fields, formData)
        → if any field fails: setErrors(...), STOP HERE

Step 2: evaluateTransitions(formData, currentStep.transitions)
        → returns the ID of the next step

Step 3: push currentStepId to history[], set currentStepId = nextStepId
```

If validation fails, the user stays on the same step and sees red error messages. Nothing navigates.

#### `goBack()`
Called when the user clicks "← Back". Pops the last item off `history[]` and sets it as the current step. `formData` is never touched — all previously entered values remain intact.

#### `submit()`
Called when the user clicks "Confirm Booking ✓" on the summary step. Logs the complete `formData` to the browser console and sets `isSubmitted = true`. The engine then renders the confirmation screen.

**Files involved:** `src/engine/useFlowState.js`

---

## Layer 6 — The Navigation Logic (`evaluateTransitions.js`)

**Answers one question: given what the user has entered so far, which step comes next?**

This is a **pure function** — it takes inputs and returns an output with no side effects. It doesn't know about React or state. You could test it with just a JSON object and an array.

```js
evaluateTransitions(formData, transitions) → "next-step-id"
```

### How it works

It loops through the `transitions` array from the current step's config, **top to bottom**, and returns the `target` of the first transition whose condition is true.

```
transitions: [
  { condition: { field: "tripType", operator: "eq", value: "round-trip" }, target: "travel-dates-return" },
  { target: "travel-dates-oneway" }   ← no condition = always true
]

formData = { tripType: "one-way" }

→ Check transition 1: does "one-way" equal "round-trip"? NO → skip
→ Check transition 2: no condition → always passes
→ Return "travel-dates-oneway"
```

If the user had picked "round-trip", transition 1 would have matched and the function would have returned `"travel-dates-return"` — the return-dates step appears. Otherwise it's skipped entirely.

### The four supported operators

| Operator | Meaning | Example use |
|---|---|---|
| `eq` | Equals | `tripType` is exactly `"round-trip"` |
| `neq` | Does not equal | `tripType` is NOT `"one-way"` |
| `gt` | Greater than (numeric) | `adults` is more than `3` |
| `lt` | Less than (numeric) | `guests` is fewer than `2` |

**Files involved:** `src/engine/evaluateTransitions.js`

---

## Layer 7 — The Validator (`validateStep.js`)

**Answers one question: is the data on the current step acceptable?**

Also a pure function. It checks every field on the current step against whatever rules are declared in its JSON config, and returns a map of errors.

```js
validateStep(fields, formData) → { fieldId: "error message", ... }
```

If the returned object is empty (`{}`), the step is valid and navigation can proceed.

### What it checks

```
For each field in the current step:
  1. Skip it if fieldType === "summary" (display only, nothing to validate)
  2. If required === true AND value is empty → error: "X is required."
  3. If value exists AND minLength defined AND value is too short → error
  4. If value exists AND maxLength defined AND value is too long  → error
  5. If value exists AND min defined AND number is too small → error
  6. If value exists AND max defined AND number is too large → error
```

All rules come directly from the JSON config. There is no hardcoded list of "city must be 2 characters" anywhere in the code.

**Files involved:** `src/engine/validateStep.js`

---

## Layer 8 — The Field Components

**The six building blocks of every form step.**

Each component has the same interface:
- Receives: `field` (config object), `value`, `onChange`, `error`
- Renders: a labelled input
- Calls: `onChange(fieldId, newValue)` whenever the user interacts

None of them know about flights, hotels, or movies. They only know about their own config object.

### Quick reference

| Component | File | `fieldType` in JSON | What it renders |
|---|---|---|---|
| `TextField` | `components/TextField.jsx` | `"text"` | Standard text input |
| `DropdownField` | `components/DropdownField.jsx` | `"dropdown"` | `<select>` populated from `options[]` |
| `DateField` | `components/DateField.jsx` | `"date"` | Native browser date picker |
| `RadioGroupField` | `components/RadioGroupField.jsx` | `"radio"` | Styled clickable radio buttons |
| `NumberStepperField` | `components/NumberStepperField.jsx` | `"stepper"` | +/− counter with min/max limits |
| `SummaryField` | `components/SummaryField.jsx` | `"summary"` | Read-only table of all collected data |

### How a field gets connected to the engine

When a user changes a `TextField`, this is the exact chain of calls:

```
User types "Paris" in TextField
  → TextField's <input onChange> fires
  → TextField calls: props.onChange("city", "Paris")
  → That is: FlowEngine's updateField("city", "Paris")
  → That is: useFlowState's updateField("city", "Paris")
  → formData updates: { city: "Paris" }
  → React re-renders TextField with value="Paris"
```

The field component never stores the value itself — it always reads it from `formData` via props. This is React's **controlled component** pattern.

**Files involved:** `src/components/*.jsx`

---

## Data Flow — The Complete Picture

Here is every interaction a user can take and exactly what happens in code:

### User opens the app
```
Browser → index.html → main.jsx → <App /> → <Home />
Home renders FLOWS array as clickable cards
```

### User clicks "Movie Booking"
```
Click → React Router navigates to "/flow/movie-booking"
→ <FlowPage /> mounts
→ flowId = "movie-booking" (from URL)
→ config = CONFIG_MAP["movie-booking"] = movie-booking.json
→ <FlowEngine key="movie-booking" config={...} /> mounts
→ useFlowState initialises: currentStepId = "pick-movie", formData = { adults: 1, children: 0 }
→ FlowEngine renders Step 1: "What would you like to watch?"
→ Fields rendered: DropdownField (movie) + RadioGroupField (format)
```

### User selects "Interstellar" and clicks "IMAX", then clicks Next
```
Dropdown change → updateField("movie", "interstellar")   → formData updated
Radio click     → updateField("format", "imax")          → formData updated
Next click      → goNext() runs:
  → validateStep: both fields filled → no errors → {}
  → evaluateTransitions: transition has no condition → returns "pick-showtime"
  → history = ["pick-movie"]
  → currentStepId = "pick-showtime"
  → FlowEngine re-renders: Step 2 "Choose a date and showtime"
```

### User leaves a required field empty and clicks Next
```
Next click → goNext() runs:
  → validateStep: showDate is empty, required = true → errors = { showDate: "Show Date is required." }
  → setErrors(errors)
  → STOP — no navigation
  → FlowEngine re-renders: DateField now receives error="Show Date is required."
  → Red error text appears below the date input
```

### User fills the field and clicks Next again
```
User picks a date → updateField("showDate", "2026-09-15")
  → formData.showDate = "2026-09-15"
  → errors.showDate is cleared immediately

Next click → goNext() runs:
  → validateStep: all fields filled → {}
  → evaluateTransitions → "pick-seats"
  → history = ["pick-movie", "pick-showtime"]
  → currentStepId = "pick-seats"
```

### User clicks Back on Step 3
```
Back click → goBack() runs:
  → previousStepId = history.pop() = "pick-showtime"
  → history = ["pick-movie"]
  → currentStepId = "pick-showtime"
  → formData unchanged: showDate = "2026-09-15" still there
  → FlowEngine re-renders Step 2 with all previous values pre-filled
```

### User reaches the Summary step and clicks Confirm
```
isSummary = true → "Confirm Booking ✓" button shown
Confirm click → submit() runs:
  → console.log("[movie-booking] Booking submitted:", { movie: "interstellar", format: "imax", ... })
  → isSubmitted = true
  → FlowEngine re-renders: Confirmation screen with green ✓ icon
```

---

## The CSS System

All styles live in `src/styles/`. There are no inline styles anywhere except the progress bar width (which must be dynamic).

| File | What it styles |
|---|---|
| `globals.css` | **Design tokens** (colours, spacing, font sizes as CSS variables), reset, shared `.btn`, `.field-*`, `.stepper-*`, `.summary-*` classes |
| `Home.css` | The landing page: hero, flow cards, explainer section |
| `FlowPage.css` | Page header, flow body layout, engine wrapper card, progress bar, step title, navigation buttons, confirmation screen |

Every component uses class names from `globals.css`. Adding a new field component just requires applying the same `.field-group`, `.field-label`, `.field-input`, `.field-error` classes — the styles are already there.

---

## What Happens When You Edit a JSON Config

This is the central promise of the whole system. Here's proof it works:

**Example: add a "Meal Preference" field to `flight-booking.json`**

```json
{
  "fieldId": "meal",
  "fieldType": "dropdown",
  "label": "Meal Preference",
  "required": false,
  "options": [
    { "value": "standard",   "label": "Standard" },
    { "value": "vegetarian", "label": "Vegetarian" },
    { "value": "vegan",      "label": "Vegan" }
  ]
}
```

Add that object to the `fields[]` array of the `passenger-details` step. Save the file. The dev server reloads. A Meal Preference dropdown now appears on that step. No React code was changed. The engine, validator, and summary screen all handle it automatically because they read from the config.

---

## Common Questions

**Q: Where is the booking data actually saved?**

It isn't — this is a prototype. The `submit()` function logs `formData` to the browser console (press F12 to see it). In a real app, you'd replace that `console.log` with a `fetch()` call to the `submitEndpoint` declared in the JSON.

**Q: Why does the Back button preserve my data?**

Because `formData` is never cleared when navigating. `goBack()` only changes `currentStepId`. The `formData` object always holds everything the user has entered since opening the flow.

**Q: What if I use an unknown `fieldType` in the JSON?**

The engine handles it gracefully. If `FIELD_REGISTRY[field.fieldType]` returns `undefined`, the engine renders a yellow warning box: `⚠ Unknown field type: myType`. The rest of the form keeps working.

**Q: Why are `evaluateTransitions` and `validateStep` not inside `useFlowState`?**

They're separate because they're **pure functions** — they take inputs and return outputs with no side effects. This makes them independently testable. You can test `evaluateTransitions` by just calling it with a mock formData object and a transitions array — no React, no browser needed.
