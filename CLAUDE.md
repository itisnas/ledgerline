# Ledgerline

A demo of a fictional business-banking app that runs entirely in the browser. Mock Service
Worker is the backend, in development and in production. It is a portfolio piece for
interviews: a presenter walks through demo journeys and breaks the backend live from Demo
controls.

**Primary user:** a business administrator (Andrew Mensah at Acme Corp) who pays suppliers,
approves payments and onboards new entities. The presenter is the second user.

**Sources of truth:** the product and engineering spec, the delivery plan (58 slices, built in
order) and the design canvas. The canvas wins where they disagree (`docs/decisions.md`).

**Main flow:** `src/main.tsx` starts the mock API (`src/server`), then TanStack Router renders a
route from `src/web/routes`. Routes read data through TanStack Query (`src/web/api`), which calls
the typed `apiClient`. The mock database lives in localStorage under `ledgerline-db-v1`.

**Layers:** imports go one way, and `pnpm lint` fails on any that don't. Server and web tests may
cross layers.
- `src/contract`: the API's shapes and endpoints (zod), one file per area. Imports nothing else.
- `src/domain`: business rules, as pure functions over the contract: validation, statuses, what
  a change does. No HTTP, storage, React or framework. A rule changes here, and only here. One
  module per area (`id-checks`, `company-details`…); `application-saves` puts a section's result
  into its application.
- `src/server`: the mock backend (MSW). `handlers/` turn requests into domain calls and answers,
  one file per area, never importing each other; `guards.ts` holds the checks they share.
  `store/` holds the database and the only code that reads or writes it; `seeds/` the demo data.
- `src/web`: the app: API client and queries, pages, components (`ui/` is stock shadcn), routes.
- `src/main.tsx` is the only file that brings `server` and `web` together.

**Commands:** `pnpm dev` · `pnpm typecheck` · `pnpm lint` · `pnpm test` (Vitest, runs once) ·
`pnpm test:e2e` (Playwright on the production build).

**Rules:** `.agent/rules/engineering.md`. Every piece of code gets `/ponytail:ponytail-review`,
and every commit gets `/code-review` first.
