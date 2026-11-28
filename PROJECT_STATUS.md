# Project status

## Existing booking engine
- Next.js App Router application with reusable JSON-driven booking forms.
- Starter configurations: flight, hotel, movie, and railway.
- Flow schema validation with Zod and dynamic configuration discovery from `src/configs`.
- Demo booking endpoint; no real reservation or payment processing.

## Added in this version
- `/admin` configuration dashboard.
- `/admin/flows/new` visual booking-flow builder for non-technical users.
- Automatic JSON generation from flow name, steps, fields, field types, options, and basic validation settings.
- Server-side schema validation before saving a new configuration.
- New configurations saved into `src/configs` and discovered by the existing flow engine.
- Custom-flow deletion endpoint; starter demo flows are protected.

## Current limitations / next work
- Configurations are stored as local JSON files. Move to MongoDB or another persistent store before deploying to serverless hosting.
- Admin authentication and authorization are not implemented.
- Builder currently supports linear steps; conditional branching UI is not implemented.
- Availability, inventory, actual booking persistence, payments, observability, accessibility review, and embeddable widget remain future work.
- `npm install`, `npm test`, and `npm run build` should be run in the target environment before considering this build verified. Dependency installation could not be completed in the file-generation environment.
