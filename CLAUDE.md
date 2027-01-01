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
route from `src/web/routes`. Routes read data through TanStack Query (a feature's `api.ts`, or
`src/web/api` for what every feature shares), which calls the typed `apiClient`. The mock database
lives in localStorage under `ledgerline-db-v1`.

**Layers:** imports go one way, and `pnpm lint` fails on any that don't. Server and web tests may
cross layers.

- `src/contract`: the API's shapes (zod), one file per area, and its endpoints (`endpoints/`, one file
  per area). Imports nothing else.
- `src/domain`: business rules, as pure functions over the contract: validation, statuses, what
  a change does. No HTTP, storage, React or framework. A rule changes here, and only here. One
  folder per product area (`onboarding`, `compliance`, `account`, `banking`, `demo`), one module per
  concern inside it (`onboarding/id-checks`, `compliance/queue`…), imported by path with no
  `index.ts`; what several areas use (`field-problem`, `names`, `includes-text`) stays at the root.
  `onboarding/application-saves` puts a section's result into its application.
- `src/server`: the mock backend (MSW). `handlers/` turn requests into domain calls and answers,
  one file per area, never importing each other; `guards.ts` holds the checks they share,
  and `cases/` what a reviewer does to a compliance case.
  `store/` holds the database and the only code that reads or writes it; `seeds/` the demo data.
- `src/web`: the app, one folder per feature in `features/` (`onboarding`, `dashboard`, `entity`,
  `compliance`, `auth`, `shell`, `demo`, `settings`, `design-system`), each holding its queries, pages,
  components and helpers. A feature with several screens has a folder for each (`entity/transfer`,
  `compliance/queue`, `onboarding/people`), one level deep, with what they share at the feature's top.
  A component writes through a hook in its feature's `api.ts`, the only file in it that uses `apiClient` and
  `useMutation` (`auth`, `demo` and transfers still to move).
  What several features use is shared: `api/` (client, session, entities), `components/` (`ui/` is stock
  shadcn), `lib/` and `styles/` (tokens, then named design rules by area). Shared code never imports a
  feature; a feature uses another only through its `index.ts`. `routes/` are thin files that import a
  feature's files directly.
- `src/main.tsx` is the only file that brings `server` and `web` together.
- `scripts`: the performance checks behind `check:size` and `measure:load`. Node runs them as they are.

**Commands:** `pnpm dev` · `pnpm typecheck` · `pnpm lint` · `pnpm test` (Vitest, runs once) ·
`pnpm test:e2e` (Playwright on the production build) · `pnpm check:size` (a build's first load against its budget) ·
`pnpm measure:load` (load times of the live site) · `pnpm format` (Prettier, `.prettierrc.json`). A pre-commit hook in
`.githooks` formats the staged files; `pnpm install` turns it on, and CI checks the formatting.

**Rules:** `.agent/rules/engineering.md`. Every piece of code gets `/ponytail:ponytail-review`,
and every commit gets the review its size calls for ("Code review" there). One task per session.
