# Ledgerline

A demo of a fictional business-banking app that runs entirely in the browser. Mock Service
Worker is the backend, in development and in production. It is a portfolio piece for
interviews: a presenter walks through demo journeys and breaks the backend live from Demo
controls.

**Primary user:** a business administrator (Andrew Mensah at Acme Corp) who pays suppliers,
approves payments and onboards new entities. The presenter is the second user.

**Sources of truth:** the product and engineering spec, the delivery plan (58 slices, built in
order) and the design canvas. The canvas wins where they disagree (`docs/decisions.md`).

**Main flow:** `src/main.tsx` starts the mock API (`src/mocks`), then TanStack Router renders a
route from `src/routes`. Routes read data through TanStack Query (`src/api`), which calls the
typed `apiClient`. The mock database lives in localStorage under `ledgerline-db-v1`.

**Commands:** `pnpm dev` · `pnpm typecheck` · `pnpm lint` · `pnpm test` (Vitest, runs once) ·
`pnpm test:e2e` (Playwright on the production build).

**Rules:** `.agent/rules/engineering.md`. Every piece of code gets `/ponytail:ponytail-review`,
and every commit gets `/code-review` first.
