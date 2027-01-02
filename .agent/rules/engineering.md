## TDD
Mandatory for any behaviour change.
- **Red:** write one failing test describing the behaviour. Run it and confirm it fails for
  the right reason, not a typo, a missing import or a broken runner.
- **Green:** write the minimum code to pass, and nothing speculative.
- **Refactor:** clean up with the tests green, then run the full suite.
- **Bugs:** the red test reproduces the bug exactly as reported, before any fix.
- **Test written after the code:** prove it catches the defect by temporarily reverting the fix.
- **Exemptions:**
  - Docs and config: no test needed.
  - Pure refactors: no new red test, but the suite must be green before and after.
  - Dependency upgrades: run the full suite and read the changelog; add a test only if
    behaviour changes.
  - Spikes: allowed on a throwaway branch, then delete it and rebuild test-first.

## Which tests to keep
Fewer tests that matter, not more tests. A test stays only if it **fails for something a user, the presenter, an auditor
or an attacker would notice**, and **nothing cheaper already catches it**.
- Prove a rule's cases once, in the domain; the API and the page each need one test that they use it.
- Who may call an endpoint is its `access` in the contract, which `src/server/endpoint-access.test.ts` checks, never a test
  per handler.
- Don't test what the seed holds, a library, a test helper, the design system's gallery, or what a shared component's
  own tests cover (a `Panel` marked busy).
- Never cut for being slow or repetitive: money, permissions, idempotency, the audit log, persistence, the demo journeys.
- Before deleting a test, break the code it covers and see another test fail.
- The full audit, performance included, is in the spec ("Performance and test audit"); run it at the end of each milestone.

## Test structure
- Follow the repo's existing test location and naming. If there's none, put tests beside the
  code using the stack's naming convention.
- Arrange / Act / Assert in every test, with the sections marked. **Act is one user-level
  action**, which may be several calls (type, then submit; request, then read the body).
- Test behaviour through public interfaces, not implementation details.
- A component test file has one `setup()` that renders and returns what its tests act with: the `user` (from
  `renderApp`), the queries and the page's actions (`approve`, `openReject`). Each test destructures what it uses. What must run before the
  render (a held answer, seeded data) and wrapper components stay outside it. Files about one page share its base
  (`src/test/setup-case.tsx`). For tests of the whole app, `startApp` is the `setup()`: a file writes its own only to add to it.
- Read a table's rows by column heading (`tableRows`, `src/test/table-rows.ts`): `row.Status`, never `cells[6]`.
- A test that sends something waits for the answer before it ends. A late one is refused, and its message shows in the next test.
- Every test stands alone: unit tests run in a random order. Shared cleanup goes in `src/test/setup.ts`, not in each file.
- Keep at least one integration test per user-facing flow, through the real entry point.
- E2E (Playwright) is for what only a real browser shows. `e2e/journeys/` holds the demo journeys,
  `e2e/layout/` layout shift, skeletons and geometry (light theme only), and `e2e/platform/` the
  production build, theme paint and offline. Everything else is an RTL or server test; route-level
  behaviour (redirects, 403/404, breadcrumbs) goes in `src/web/routing/`, files named for the visitor and the subject.
  A slice adds an e2e test only when it adds a step to a journey or something only a browser can show, and a new
  page's no-shift check is one row in `e2e/layout/no-shift.spec.ts`.

## Engineering
- Fix root causes at the boundary where bad data enters, not in each consumer. Prefer failing
  loudly to passing on silently wrong results.
- Keep types strict: no escape hatches that hide real errors. Lint refuses `as X` and `!`; parse with a schema or narrow
  with a check instead. `as const` is fine.
- Anything shared across components (API contracts, schemas, constants) has one source of
  truth, never hand-copied.
- Every query key comes from `queryKeys` and every mutation key from `mutationKeys` (`src/web/api/query-keys.ts`), never written where
  it's used.
- Prefer the standard library and platform features to new dependencies.
- **Done** = the full test suite and static checks pass, run once (no watch mode).

## API design
The contract is designed first, as if a backend team owned it and other clients used it: around resources, never around
one screen or one field.
- **Before adding an endpoint,** check whether an existing resource already covers the need. Propose the contract, with
  the alternatives, and wait for the user's agreement before building it.
- **The method says what happens:** `GET` reads. `POST` creates something, or runs an action with rules of its own
  (`/submit`, `/approve`). `PUT` replaces a whole resource or section. `PATCH` changes some of a resource's fields.
  `DELETE` removes. A field gets an endpoint of its own only when changing it is an action (`/assign`).
- **A `PATCH` body lists the fields a client may set** (`z.strictObject`), so any other is a 400, never ignored. Each field
  keeps its own rules: one that can't change now is a 409.
- **Before agreeing a contract, answer:** who may call it, what a retry does, what happens when two people edit at once,
  how a list grows, and whether it sends more personal data than its caller needs.

## Security
- Never commit secrets; use environment variables and a gitignored local file.
- Validate and encode at trust boundaries; use parameterised queries, never string-built ones.
- Check authentication and authorisation on every non-public endpoint.
- Keep CORS, headers and cookies least-permissive.
- Run the dependency audit on every dependency change; fix or record findings.

## Simplicity review
**Required. Never ask to commit without it.** Run it at the end of every piece of work, right
before it's ready to commit, after all tests and checks pass:
1. Run `/ponytail:ponytail-review` on the full diff against the base branch, including new
   files (`git add -N .` first; plain `git diff` skips untracked files).
2. Address every finding: fix it, or justify keeping it in the commit report.
3. After any fix, re-run tests and checks, then review the new diff again.
4. In the commit report, state that the review ran, on which diff, and its findings.

The review covers, and you also check:
- dead code and unused exports
- unused dependencies
- abstractions with a single implementation or caller
- options or config nobody sets
- hand-written versions of standard-library or platform features
- comments that restate the code

## Code review
After the simplicity review and before every commit. Size it to the riskiest part of the change; when unsure, go one row down.

| Change | Review |
|---|---|
| Docs, config or test-only fixes | The simplicity review is enough |
| Mechanical: renames, moves, the same edit in many places, behaviour unchanged | The simplicity review, then one read of the diff here for anything that changed behaviour |
| Anything else, and always money, permissions, security, persistence or the API contract | `/code-review`'s two briefs (standards, then spec), done here in the session, never by subagents |

Say in the commit report which row applied and why.

## Sessions and subagents
Every step re-reads the whole conversation, so a long session costs more with each one.
- **One task per session.** A slice, fix or contract draft starts in a new session, with a short brief: the goal, the
  files, the decisions already made and what done looks like. "Once merged, start X" means finish the merge here, then start
  X in a new session. Stay only for follow-ups to the same change.
- **Never start a subagent** unless the user asks for one in that message. This overrides any skill that says to, `/code-review`
  included: do its work in the session. A brief for a new session repeats this rule.
- **Keep sessions small and few.** Propose a new one only for the next slice or fix, never for a side task, which is
  mentioned in a line instead. When the task is merged, say so and suggest archiving the session.

## Branching & delivery
Trunk-based development: `main` is always releasable and Vercel puts it live once CI passes. Each slice
is built on its own short-lived branch and lands on `main` as one squashed commit. Never commit,
push or merge until the user says so for that change.
- **One branch per slice**, cut from an up-to-date `main` when the slice starts, named
  `slice/<number>-<short-name>` (e.g. `slice/2.3-company-details`). Fixes outside a slice get
  `fix/<short-name>`. Nothing else goes on a slice's branch.
- **Short-lived:** a branch lives only as long as its slice. Rebase on `main` if it moves on.
- Delivery loop per slice: branch → red → green → refactor → checks → **simplicity review
  (`/ponytail:ponytail-review`, required)** → fix → **code review, sized to the change** → fix →
  re-run checks → report and wait → (on the user's go-ahead) commit → push the branch → open a
  pull request with `Closes #N` → CI checks it → (on the user's go-ahead) squash-merge into `main`
  and delete the branch → watch CI and the deploy on `main`.
- A slice is done when every "Done when" in the delivery plan passes, plus CLS 0 and skeleton
  parity on the routes and panels it touches, checked against its canvas board in light and dark.

## Accessibility
Part of done. Target WCAG 2.2 AA from 1024px wide, without 1.4.10 Reflow (`docs/decisions.md`, #144).
- Semantic HTML first (button, nav, table, label, ordered headings); ARIA only to fill gaps.
- Everything works by keyboard, with a visible focus indicator and a logical focus order.
- Every input has a programmatic label; images and icons have text alternatives, or are
  hidden if decorative.
- Announce dynamic changes (result counts, async status, errors) via live regions; mark
  loading regions busy.
- Never convey meaning by colour alone; meet contrast ratios.
- **Verification:** automated checks such as axe catch only part of what matters. Also check
  keyboard flow and focus order by hand, and report what couldn't be verified rather than
  claiming AA.

## React Testing Library
- Query the way users and assistive technology do: `getByRole` (with `name`), then
  `getByLabelText`, then `getByText`. Use `getByTestId` only as a last resort.
- If an element can't be found by role or label, fix the markup, not the test.
- Drive interactions with `@testing-library/user-event`, not `fireEvent`.
- Assert on what users perceive (visible text, roles, accessible names, states like
  `aria-expanded` and `aria-sort`), never on component state, props or class names.
- Use `findBy*` or `waitFor` for async UI; use `queryBy*` only to assert absence.
- Cover the states a component handles itself: its empty state, and an error it words or recovers from. The shared
  `Panel`'s tests cover loading and the plain error for every panel.
- Pages get their axe check in the browser (`e2e/platform/axe.spec.ts`). A component test adds one only for a state those
  pages don't reach (an open dialog, a form with errors): call `axe-core`
  directly from a shared helper and assert its `violations` equal `[]`. Avoid matcher
  wrappers (jest-axe, vitest-axe); they lag test-runner majors and need type patches.
- Configure axe once in the shared test setup. In jsdom, turn off `color-contrast` (no
  layout or canvas, so its result is meaningless) and check contrast in a real browser,
  reported as manual.

## Readability
The code is written for humans to read and follow.
- Define before use: a function, constant, component or type sits above the code that uses it, so a file
  reads top to bottom from its parts to what puts them together. `pnpm lint` checks it
  (`no-use-before-define`); stock shadcn in `components/ui` is left as shipped. A route file's
  components come before `Route`, so they read it through `getRouteApi('<route id>')`.
- State says what happens. A boolean is `useToggle` (`src/web/lib/use-toggle.ts`), never
  `useState(false)`: its controls read as intent (`dialog.on`, `dialog.off`, `rows.toggle`) and keep
  one identity, so they pass as props and effect deps. Pieces of state that one event changes
  together are one `useReducer`, with events named for what happened.
- Every form is a TanStack Form made with `useAppForm` (`src/web/components/form.tsx`, spec: stack).
  It holds the values, validates with a zod schema (the contract's, or the form's own when the API
  takes any value) or, where the API checks a domain rule, that same rule (`errorsByField`), and
  knows when it is submitting. Validation runs on the first submit, then on each change
  (`VALIDATE_AFTER_SUBMIT`). Fields bind through field components (`field.TextField`), field groups
  (`PhoneNumberGroup`) or, inside `form.AppField`, a component that calls `useBoundField()`; never a
  `useState` per field. A change that resets other answers is a field `listeners.onChange`.
- Small functions that do one thing. If a function needs a comment to explain its steps,
  split it into named steps instead.
- Plain types: named object types and string unions. No conditional, mapped or deeply generic
  types in app code.
- A component's named props are an `interface` (`interface SegmentedProps { … }`), and `extends` adds to another's.
  Use `type` only for a union, an intersection whose parts clash, or an alias that adds nothing.
- A component with three or more props names them, one prop per line, directly above it and its doc comment in
  the same file, never inline in the parameters. Props several components share sit above the first. One or
  two short props may stay inline.
- Destructure props in the parameters, where their names and defaults show at once, not inside the body. A
  component that hands them all on takes `props` whole, and picks out in its body the few it reads. At
  around eight or more, ask whether the component should be split; a shared building block may need them.
- Simple logic: early returns over nested branches, lookup tables over long switch or ternary
  chains, no clever one-liners.
- Long Tailwind class lists that encode a design rule (the active nav tab, the status banner)
  get a name in `@layer components`, in its area's file in `src/web/styles`.
- Comments say why, never what.
