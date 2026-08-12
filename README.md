# Booking Flow Engine — Prototype

> **TL;DR:** One JSON file fully describes a booking flow. One React engine reads it and renders the UI. Adding a new booking type means writing a JSON file, not writing new code.

## What Is This?

This is a teaching prototype for a college project titled:
> *"Implement a React App that Reads a JSON Config and Renders the Appropriate Booking Flow"*

The central idea is **Server-Driven UI** (SDUI): instead of writing a separate page/component set for each type of booking (flights, hotels, car hire, etc.), you write a JSON configuration file that describes the flow — its steps, the fields on each step, and the logic for where to go next. A generic **Flow Engine** reads that JSON at runtime and renders everything.

Two sample flows are included:
- ✈️ **Flight Booking** — with a conditional branch (one-way skips the return-date step; round-trip shows it)
- 🏨 **Hotel Booking** — linear steps (city → dates → room type → confirm)

Both flows use the exact same React components and the same engine. No per-flow code exists.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Folder Structure

```
src/
├── configs/                   ← JSON flow definitions (this is what you edit)
│   ├── flight-booking.json
│   └── hotel-booking.json
│
├── engine/                    ← The "brains" of the app
│   ├── FlowEngine.jsx         ← Renders the current step's fields; handles nav buttons
│   ├── useFlowState.js        ← Custom hook: owns all state (step, data, history, errors)
│   ├── evaluateTransitions.js ← Pure fn: which step comes next?
│   └── validateStep.js        ← Pure fn: are all required fields filled in?
│
├── components/                ← Reusable field components (no flow-specific logic inside)
│   ├── TextField.jsx
│   ├── DropdownField.jsx
│   ├── DateField.jsx
│   ├── RadioGroupField.jsx
│   ├── NumberStepperField.jsx
│   └── SummaryField.jsx
│
├── pages/
│   ├── Home.jsx               ← Landing page: pick a flow
│   └── FlowPage.jsx           ← Loads the right config, mounts the engine
│
└── styles/
    ├── globals.css            ← Design tokens, reset, all shared field styles
    ├── Home.css
    └── FlowPage.css
```

---

## Adding a New Booking Type

1. Create a new JSON file in `src/configs/`, following the schema in [`docs/CONFIG_SCHEMA.md`](docs/CONFIG_SCHEMA.md).
2. Import it in `src/pages/FlowPage.jsx` and add it to the `CONFIG_MAP` object.
3. Add a card for it in `src/pages/Home.jsx`.

That's it. No new components. No engine changes.

---

## Documentation

| File | What it covers |
|---|---|
| [`docs/CONFIG_SCHEMA.md`](docs/CONFIG_SCHEMA.md) | The JSON config format, field by field, with a fully annotated example |
| [`docs/FLOW_ENGINE.md`](docs/FLOW_ENGINE.md) | How the engine reads a config and navigates between steps |
| [`docs/COMPONENTS.md`](docs/COMPONENTS.md) | The six reusable field components and their config properties |

---

## Tech Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Vite + React | Fast to prototype; no SSR (server-side rendering) overhead |
| Routing | React Router v6 | Simple, well-established |
| State | `useState` + custom hook | No extra dependencies; easy to follow |
| Validation | Plain JS checks | More readable than a schema library for a teaching prototype |
| Styling | Vanilla CSS | Full control; no utility class noise |

---

## Commands

```bash
npm run dev      # Start the dev server at http://localhost:5173
npm run build    # Build production bundle to /dist
npm run preview  # Preview the production build locally
```
