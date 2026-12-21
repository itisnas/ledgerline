# Decisions

Where the design canvas and the spec (`Ledgerline_product_and_engineering_spec.md`, 18/12/26) disagree, these are settled. Decided 21/12/26: **the canvas wins on all nine**. Values come from the canvas's `project/ledgerline.css`.

| Topic | Decision (canvas) | Spec said |
| --- | --- | --- |
| Primary colour | Aubergine: fill #2E2733, hover #1F1A23, text #3F3448, tint #F1EFF2. Dark: off-white fill #EDE8F0 with dark text #15171C, text #D6CCE0 | Evergreen #0F5C4A, dark #1B7A5C |
| Logo | Brass note head on two short ink lines; Fraunces 600 wordmark, −0.02em | Three stacked bars, Geist wordmark |
| Active nav item | Index tab in the page colour, like a ledger divider | Primary tint and a 3px start bar |
| Account card | Small 10px colour square before the name. No band, no texture. Bands: #2E2733, #E3A535, #8C8494, #C9C4B9 (dark #D6CCE0, #F0B955, #8C8494, #5A5560) | 4px band and ruled-paper texture |
| Compliance shell | Outlined brass "Compliance" tag with a lock. No top border | 2px brass top border |
| Mu Trading's type | Private limited company (Companies House lookup, adds UBOs) | Sole trader |
| Mu Trading's identity check | Andrew, added to People as director and signatory | The signed-in user |
| Below 1360px | Low-priority columns hide (canvas page 8) | Not specified |
| Applications page | Cards for active applications, a table for closed ones | A table |

Extra tokens the canvas adds: `control` border (#C9C4B9 / #454C53) for inputs, checkboxes and radios; `subrow` (#F6F5F4 / #1A191B) for expanded child rows.

## No right-to-left support

Decided 21/12/26: Ledgerline is left to right only. The direction switch (Settings and Demo controls), the saved `ledgerline-dir` preference, the RTL-only layout rules and the RTL end-to-end tests are removed. This overrides the spec's direction preference, the delivery plan's slice 0.7 "Done when: RTL mirrors the shell correctly", and slice 9.4 (the RTL sweep), which is dropped.

## Sign-in (slice 1.1)

Decided 21/12/26:

- **Signed-out visitors** are sent to `/sign-in` from every page except the sign-in pages and `/design-system`. The design system is a presenter tool with no user data, and Demo controls link to it.
- **Reset demo data keeps the presenter signed in.** It reseeds everything else. The spec says the database is reseeded on reset; signing the presenter out mid-demo would only add a step.
- **The code page shows "•••• ••• 4821" for every user**, as the spec's copy does. No code is really sent, and Nadia has no phone number in the seed.

## Global dashboard (slices 1.2 and 1.3)

Decided 21/12/26:

- **`GET /activity` is a stand-in.** The spec builds Recent activity from a live query across the payments, trades and applications collections, and those arrive in later slices. Until then, a seeded endpoint returns the 8 newest events. Replace it when the collections exist.
- **The entities table fits its columns to their content.** At two thirds of a 1440px page, the canvas's fixed column widths overflow ("More information needed" runs into the progress bar). Every column but Name stays on one line, and Name takes the rest, truncating if it must.
- **Activity messages are one line each**, truncated, so every row matches its skeleton. The full text is still read out. The canvas's bold and monospace runs are left out.
- **"View all" on Recent activity is left out** until there is a page for it to open.
- **Tests act only as a user would.** They find things by role, name and visible text, and check what a user perceives, including ARIA states such as `aria-busy`. Nothing reads markup, test-only attributes or storage. So skeleton parity is checked on what is drawn, not on boxes in the markup. The e2e suite screenshots each panel in its skeleton (`?state=loading`) and with its content, leaves out what both draw identically, and requires one line of content for each placeholder bar, their middles within 1px. A bar and a line of text never have quite the same height, so edges can't match to 0px. Only the vertical is compared: a bar's width is a placeholder length, not the text's. On a screen, the skeleton and the content come from two loads of the page (`?state=loading`, then without it); the design-system gallery shows each pair side by side. It also checks that every frame keeps its size and that nothing shifts (CLS 0).
- **Recent activity shows when each event happened as a date and time** ("14/12/26 at 09:41"), as the canvas does, not the spec's "2h ago".
- **One exception to tests acting as a user:** `src/mocks/mock-api.test.ts` reads and writes `localStorage` directly, because storage is the thing it tests: that the mock database survives a reload, fills in missing fields and reseeds when corrupt.

## API contract (slice 1.3a)

Decided 21/12/26:

- **Slice 1.3a is not in the delivery plan.** It was added on GitHub (#81), before slice 1.4, so every later endpoint starts in the contract.
- **The contract is zod, not a hand-written OpenAPI file.** `src/api/contract.ts` declares every endpoint (method, path, summary, request and response schemas) and the types are inferred from it. The spec already requires zod, so each shape is written once. `openapi.json` (OpenAPI 3.1) is generated from the contract at build time and published with the site.
- **No generated client SDK.** `apiClient` takes an endpoint from the contract and returns its response type; TanStack Query does the rest.
- **Both sides check the contract at runtime.** The mock answers a request body that breaks it with a 400 naming each bad field. The app refuses a response that breaks it, so a backend that drifts fails loudly instead of rendering wrong data.
- **Tests that send bad requests send them raw** (`src/test/raw-request.ts`), since the typed client can't send a body the contract forbids. So do the failure-mode tests, which only read a status, from any path, including ones with no endpoint yet.
- **A wrongly typed body is a 400, not a 422.** Before, a non-string MFA code got the form's 422, and sign-in's 400 had its own title. Now the contract answers every malformed body the same way. The UI always sends strings, so no screen changes; the 422 for a string that isn't six digits stays.
- **Path params wait for slice 1.4.** `Endpoint` has none because no endpoint needs one yet. `/entities/:id/...` will add them.
- **The failure modes' service table stays as path patterns** (`src/mocks/health.ts`): it routes whole families of paths, most with no endpoint yet, rather than declaring endpoints.
- **Generic types, kept on purpose.** `Endpoint<Result, Body>` and the client's and mock's generic parameters are what let a call site get its types from the contract with nothing written by hand. They stay one level deep, and no other code needs to write them.
- **`tsconfig.node.json` uses bundler resolution**, like the app, so `vite.config.ts` can import the contract to build `openapi.json`. Vite bundles the config, so that is how it really resolves.
- **New dev dependency `@seriousme/openapi-schema-validator`**, for the test that the document is valid OpenAPI 3.1. `pnpm audit` found no vulnerabilities.
