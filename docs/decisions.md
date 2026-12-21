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
