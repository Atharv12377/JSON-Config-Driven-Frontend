# Codebase Guide

> Historical guide. For active config keys, use [CONFIG_REFERENCE.md](CONFIG_REFERENCE.md). For the editor and deployment cutover, use [CONFIG_UPGRADE.md](CONFIG_UPGRADE.md).

This guide describes the current Next.js implementation. The original Vite prototype files `src/App.jsx`, `src/main.jsx`, and `src/pages/*` were replaced by the Next.js App Router.

## Architecture

```text
Browser
  └── Next.js App Router
      ├── app/page.jsx                         Flow selection page
      ├── app/flow/[flowId]/page.jsx            Server route + config validation
      └── app/api/mock/[resource]/route.js      Demo booking submission API

src/
  ├── configs/                                 JSON flow definitions
  ├── lib/flowSchema.js                        Zod config schema
  ├── engine/FlowEngine.jsx                    Client-side generic flow renderer
  ├── engine/useFlowState.js                   Per-flow Zustand state and actions
  ├── engine/evaluateTransitions.js             Conditional transition evaluator
  ├── engine/validateStep.js                    Config-driven field validation
  └── components/                              Reusable field components
```

## Request flow

1. A user opens `/flow/flight-booking` or another registered flow route.
2. The Next.js server reads the matching JSON config from the server-side registry.
3. `validateFlowConfig()` parses the config with Zod and checks step targets and referenced fields.
4. The validated configuration is passed to the client-side `FlowEngine`.
5. The engine renders the active step through `FIELD_REGISTRY` and stores user input in an isolated Zustand store.
6. `validateStep()` validates the active step before navigation. `evaluateTransitions()` selects the first matching transition.
7. On the summary step, the engine POSTs the booking data to the endpoint declared in the config.
8. The local mock API validates the payload and returns a demo acceptance response. No real reservation is made.

## Configuration registry

The currently supported flows are registered in two places:

- `app/flow/[flowId]/page.jsx` — maps IDs to server-imported JSON files and validates them before rendering.
- `app/page.jsx` — provides the home-page cards and descriptions.

A new config must be registered in both locations until automatic flow discovery or a remote config service is implemented.

## Important boundaries

- Server-only responsibility: loading and validating config before render.
- Client responsibility: user interaction, step navigation, field validation feedback and submission status.
- Config responsibility: step definitions, field definitions, constraints, transitions and API endpoint.
- Mock API responsibility: validating the demo request shape and returning a simulated response.

## Commands

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
npm start
```
