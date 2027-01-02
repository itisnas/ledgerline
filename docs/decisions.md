# Decisions

Where the design canvas and the spec (`Ledgerline_product_and_engineering_spec.md`, 18/12/26) disagree, these are settled. Decided 21/12/26: **the canvas wins on all nine**. Values come from the canvas's `project/ledgerline.css`.

| Topic | Decision (canvas) | Spec said |
| --- | --- | --- |
| Primary colour | Aubergine: fill #2E2733, hover #1F1A23, text #3F3448, tint #F1EFF2. Dark: off-white fill #EDE8F0 with dark text #15171C, text #D6CCE0 | Evergreen #0F5C4A, dark #1B7A5C |
| Logo | Brass note head on two short ink lines; Fraunces 600 wordmark, −0.02em | Three stacked bars, Geist wordmark |
| Active nav item | Index tab in the page colour, like a ledger divider | Primary tint and a 3px start bar |
| Account card | Small 10px colour square before the name. No band, no texture. Bands: #2E2733, #E3A535, #8C8494, #C9C4B9 (dark #D6CCE0, #F0B955, #8C8494, #5A5560) | 4px band and ruled-paper texture |
| Compliance shell | Outlined brass "Compliance" tag with a lock. No top border. (Built without the tag's lock: beside the serif wordmark it ran under the collapse button; the top bar's "Internal" pill carries the lock.) | 2px brass top border |
| Demo controls switch | Card titled "Console" with a lock | "Mode" |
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
- **Sign out** (avatar menu, both sides) ends the session, opens `/sign-in` with no shell, and only then forgets the user's cached data, so the shell never asks for it on its way out. Signing out with nobody signed in is fine. If it fails, a toast says so and nothing moves.
- **Reset demo data keeps the presenter signed in.** It reseeds everything else. The spec says the database is reseeded on reset; signing the presenter out mid-demo would only add a step.
- **The code page shows "•••• ••• 4821" for every user**, as the spec's copy does. No code is really sent, and Nadia has no phone number in the seed.

## Global dashboard (slices 1.2 and 1.3)

Decided 21/12/26:

- **`GET /activity` returns the 8 newest events.** The spec built Recent activity from a live query across the payments, trades and applications collections. Applications now record theirs as they happen (see "Fix: live activity"); the seeded payment and trade events stand in until their slices record theirs.
- **The entities table fits its columns to their content.** At two thirds of a 1440px page, the canvas's fixed column widths overflow ("More information needed" runs into the progress bar). Every column but Name stays on one line. Name has the canvas's 29%, truncating within it, and never less than 160px. (Slice 2.1 fixed names vanishing on Linux, where wider fonts left Name no room.) Where the columns still don't fit, at 1280px with wide fonts or at 1024px, the table scrolls sideways inside its card rather than clipping as the canvas's card does; the spec asks for the page to be usable down to 1024px. The scrolling area is focusable, so the keyboard can reach the end columns.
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

## Sign-up and the first-time dashboard (slice 1.4)

Decided 21/12/26:

- **Boards came first.** The plan required the first-time dashboard to be designed before this slice. The canvas now has Sign up and Verify email (page 2 Access) and the first-time dashboard (page 3 Global), each in light and dark, signed off before building.
- **Sign-up is Sam's scripted path.** The form has no business name, yet the spec ends sign-up on "a new Draft application, Northlight Studio", and its seed lists Sam with that application. So the seed keeps Sam and Northlight Studio (0 of 7), and signing up with Sam's email always lands on his first-time dashboard, so the presenter can repeat it with no reset. An email that already has an account (Andrew's, Nadia's, Owen's) gets 409 "An account with this email already exists." Any other new email creates a client account and a Draft application named "<First name>'s business".
- **Nothing is created until the email code is entered.** Sign-up only remembers the form; verifying creates the account and signs it in. A sign-up never finished leaves no account behind.
- **Each user sees only their own entities.** Entities are stored with the one user who sees them, and Recent activity only covers those. The mock database moved to version 2 for this: a version 1 database is reseeded, which signs out anyone signed in before the deploy.
- **Terms are not pre-ticked**, though the board draws them ticked: consent is the user's to give. The Terms and Privacy names are plain text until Legal (slice 8.6) has pages a signed-out visitor can open.
- **The application card says "Last updated", not the board's "Started".** An entity has no creation date, and at 0 of 7 the two are the same day.
- **"Explore a preview of banking"** opened with preview mode (slice 4.6); until then it was disabled, with "Coming soon" beside it.
- **The third step reads "for your business"**, not the board's "for Northlight Studio", so it needs no data and draws at once.
- **`?view=new-user` is the only way to the first-time dashboard**, as the spec routes it. Sam opening `/` sees the standard dashboard with his one application.
- **No ruled lines on the brand half.** Decided by the user: the sign-in, code, sign-up and verify-email pages' primary half is a plain fill, overriding the spec's "faint ruled-line texture". The Sign up and Verify email boards were changed to match.
- **Sign-up opens filled in as Sam**, password included, as sign-in opens filled in as Andrew, so the presenter only ticks the terms.
- **The password chosen at sign-up is checked, not kept.** Authentication is mocked: every account signs in with the demo password, Sam's included.
- **Starting a session clears what the browser cached**, after the email code and after the sign-in code, so a new user never sees the last user's entities while theirs load.
- **A code that isn't six digits can't be sent from the page** (the boxes take digits only and Verify waits for six), so the page has no message of its own for the API's 422.
- **shadcn components stay as the CLI writes them.** Decided by the user: nothing in `src/components/ui/` is edited by hand, and the five edited in earlier slices (button, dropdown menu, sheet, tooltip, toaster) were reset. Ledgerline's look sits in our own components that wrap them in `src/components/` (button, select, checkbox, progress, sheet, tooltip, dropdown menu). A build alias points the stock files' `cn` import at `src/lib/utils.ts`, so they merge our theme's class names correctly; that replaces the old lint rule against importing `cn`. The sheet's backdrop gets the board's scrim from one unlayered CSS rule, as the stock sheet draws it itself.
- **No `next-themes`.** shadcn's sonner file needs it only to read the theme, and we have our own, so the toaster uses `sonner` directly and the stock file is left out.
- **The country code is shadcn's Select with the board's flags** (drawn in CSS, like the currency flags): the closed box shows flag and code, the list adds the country.
- **Text fields and the code boxes are shadcn's Input, Field and InputOTP** (user decision: shadcn first, for every control), styled by our wrappers `src/components/input.tsx`, `field.tsx` and `code-input.tsx`. The six code boxes are now one labelled field ("Verification code", "Email code") that takes digits only; a pasted "654 321" still works. Focus moving box to box is the library's job, so those tests went. The board's focus ring is shared as `FOCUS_RING`, as shadcn turns outlines off. Tests stub jsdom's missing `elementFromPoint`, which input-otp calls.
- **A wrapper's classes stay in the wrapper, not in a named `@layer components` class.** The rule about naming long class lists can't apply here: a named class sits in a lower layer than the shadcn file's own utilities, so it would lose to them. The wrapper's constant (`BOX`, `BASE`, `FOCUS_RING`) is the name.
- **Forgot password says the same thing for every email** ("If an account exists for …"), and so does the API, so neither reveals who has an account. The demo sends no email and has no page to choose a new password; neither the spec nor the plan asks for one. "Forgot password?" carries what was typed on sign-in as `?email=`, so it needn't be typed twice.
- **An application is its own record, shared with onboarding** (user decision): `GET /applications` returns each one with its sections, compliance's requests, the people and their ID checks, the stage dates, the reviewer and the onboarding contact. It shares its entity's id, and the dashboard's progress (sections complete, open requests) is worked out from it, so the two can't disagree. The mock database moved to version 3 and older ones are reseeded.
- **The list answers summaries** (user decision, superseding "returns each one" above): `ApplicationSummary` holds how far each
  application is and who it waits on. Answers, and everyone's date of birth, address,
  email and mobile, come only with a whole application. Not `?fields=` or `?view=`, which give one endpoint several shapes and still
  serve the details. It isn't paged: a client has a few, and the page groups and counts them all.
- **The Applications page draws once its list loads.** The list decides the whole layout (how many cards, the counts under the title), so it is the route's critical data: the loader awaits it and the cards draw together. Until then, its loading view shows (see "Fix: a skeleton while every page loads").
- **Dates on the cards are plain dates**, without the board's "2 days ago" and "day 4": the seed's dates are fixed, so those would drift from the board as real time passes. Whether a review runs late is still worked out, in working days.
- **Where the board's wording is one-off, the cards use a rule:** every all-verified ID check list says "Everyone named in the application has been verified", a section in progress links "Continue" and one not started "Start", and the closed table shows the full entity type ("Private limited company"). Mu Trading is a private limited company, as on the canvas, not a sole trader as in the spec's seed table.
- **"New entity" and ID-check "Resend" are disabled until their slices** (2.1 and 2.5), each with a tooltip naming the slice (user decision; both work now, and tooltips no longer name slices, see #148). Links to the overview and sections go to their placeholder pages.
- **shadcn's Avatar and Table** were added with the CLI and are styled by our wrappers `src/components/avatar.tsx` and `table.tsx`.

## Slice 1.7: Entity switcher popover

- **Onboarding rows show their status, not a Preview badge** (canvas wins): the board's "In onboarding" rows read "In review", "Action required" and "Draft · 43%", and the board adds an "Inactive" group (closed entities, then rejected applications) that the spec doesn't list.
- **Onboarding rows open the banking preview** since slice 4.6 (`bankingLink`); a rejected application has none, so its row opens its overview. The dashboard's table opens every application's overview (`entityLink`), as the spec says.
- **Live rows show the role, not a status badge** (canvas wins over the spec's "each with status badge and the user’s role"): every live entity is Active, so the badge would say nothing.
- **Role pills keep their icon**, as in the dashboard's entities table, although the board's popover draws text only: one role badge everywhere.
- **No layout-shift test for opening it:** the popover is an overlay in a portal, and the metric ignores shifts within 500ms of a click, so the test could never fail.
- **shadcn Popover added** with the CLI; `src/components/popover.tsx` gives it the board's look.

## Slice 2.1: Application overview, Draft

- **Paths can take parameters.** `GET /applications/:id` is the first endpoint with one: the client fills `:id` from `apiClient.get(endpoint, signal, { id })` and throws if a value is missing, mock routes receive the values, and the OpenAPI document writes `/applications/{id}` with a required string parameter.
- **Leaving a page doesn't cancel its requests.** TanStack Query cancels one when the last component using it goes, if
  the query took its `signal`, even while the next page's loader waits for the same data. That page then said "We can't
  reach Ledgerline right now". So only the Companies House search, which one component alone asks for, passes its signal.
  What's left: a request whose page goes stops retrying, so if it then fails, the next page says so without trying again.
- **"+ New entity" calls `POST /applications`**, which starts a Draft called "New entity" and its entity, then opens the overview. It works from the switcher, the Applications page and the global dashboard, whose "Your entities" header now has it beside "+ New sub-account" (disabled until slice 4.9), as on the canvas.
- **An entity has no type until its Entity type section is done**, so a new draft shows "—" in the dashboard's Type column and no type on its overview, rather than a placeholder that reads as fact.
- **An application records when it was last saved** (`savedAt`), and the mock database moved to version 4. The header shows it as a date and time ("Last saved 11/12/26 at 15:02"), as the board's More information variant does, rather than "2 min ago": slice 1.6 chose plain dates for the same kind of line on the Applications cards, and one style across both pages reads better than relative times next to fixed ones.
- **Only the Draft overview is built.** Every other status shows its name and a panel naming the slice that builds its view (Submitted 2.8; In review, More information needed and Rejected 2.9; Approved 3.8).
- **Disabled until their slices:** "Explore what you’ll get" (until the banking preview, 4.6) with a tooltip, and "Submit application" with its reason beside it ("Complete all sections to submit", or "Submitting arrives in slice 2.8." once every section is done).
- **The overview sits under Applications**, as on the board: its breadcrumb reads "Applications / Mu Trading" and the sidebar marks Applications. A route says so with `staticData.trail`, and a loader that returns `{ title }` names its own page.
- **Mu Trading keeps two sections in progress** (People and Verify your identity), as the Applications board needs for Andrew's own ID check, where the overview board draws only People in progress. The overview's legend reads "3 complete · 2 in progress · 2 not started".
- **The contact's role and hours are fixed copy**, as the demo has one onboarding team.
- **Fixed: a reset kept entities and activity added since.** The seed handed out its own arrays, so writes changed the seed; it is now a deep copy.

## Slice 2.2: Section page frame and autosave

- **One endpoint per section, at the spec's path:** `PUT /applications/:id/sections/entity-type`, so each section's body has its own schema. The answers live on the application (`entityType`), and the mock database moved to version 5.
- **The server keeps only the answers that apply** (switching away from Fintech drops the licence) and works out the rest: the section's status, the application's kind ("Fintech (EMI)") and the dashboard's Type. The rules are in `src/api/entity-type.ts`, which the mock and the page share.
- **A fintech answers the canvas's four questions:** licence type, regulator, licence number and whether it holds client money. The spec names only the number and the regulator. The licence type completes the kind.
- **A fund has no board.** Its card follows the fintech one: the fund administrator, and who invests in it (four kinds of investor).
- **Answers save on their own 0.8s after they stop changing**, one save at a time; the save buttons wait for one in flight, so an older save never lands last. A save that fails isn't retried until the answers change, so “Couldn’t save your changes” stays put rather than flickering. The footer says so, as on the canvas ("Saving…", "Last saved 14:20", "Couldn’t save your changes"), rather than in the header as the plan says.
- **No validation yet.** "Save and continue" saves and moves on, and an unfinished section stays In progress. Required answers and the error summary arrive with slice 2.3, whose board draws them.
- **Leaving with unsaved answers asks first**, as on the canvas, counting the questions on screen whose answers changed (switching away from Fintech is one change, not one per dropped licence detail). Closing the tab asks too, in the browser's own words.
- **The banner "Changing this later resets the sections that depend on it" is shown, as on the canvas.** The resets arrive with People (2.5) and Documents (2.7).
- **Answers can change while an application is a Draft or needs more information**; otherwise the API answers 409. Read-only sections for applications with compliance arrive in slice 2.9.
- **Later sections' pages name the slice that builds them.**
- **A section's breadcrumb is "Applications / Mu Trading / Entity type".** A loader can name its page and the page it sits under.
- **The leave dialog's backdrop is shadcn's**, which blurs the page; the canvas's is a flat scrim of nearly the same colour in light.

## Slice 2.3: Company details

- **What came from Companies House can't be changed here, as on the canvas.** The spec says each auto-filled field is editable; the board shows them read-only ("Wrong? Update Companies House first"). The server takes the register's details for a picked company, whatever the request says, so the record compliance checks is the register's.
- **"Enter your details yourself"** (the board's link under the results) makes the registered details the client's to fill in, and so does any country outside the United Kingdom, which has no register to search. A UK company entered by hand can go back with "Search Companies House instead".
- **The search** is `GET /companies-house/search?q=`, from 3 letters, at most 5 matches by name or number. Endpoints can now name query parameters, which the client, the mock and the OpenAPI document all read. A dissolved company is listed, as on the board, but can't be picked. Screen readers hear how many matched.
- **The mock register** holds every seeded entity and the board's two look-alikes for "Mu Trading". Every seeded application's Company details are picked from it, so the section's status follows from the answers (mock database version 6).
- **What's required:** the country; a company found or entered (legal name, number, incorporation date and registered address when entered); a trading address when it isn't the registered one; and a phone number. The website is optional, but must be a full web address when given (the board's error). The trading name and SIC code are optional.
- **A new entity takes its name** from its trading name, or its legal name, once Company details has one. It is "New entity" until then; an entity that already has a name keeps it.
- **The validation error state comes to Entity type too**, as recorded for slice 2.2. "Save and continue" saves, then stops at an error summary if anything still needs fixing: it takes focus, counts what to fix, and links each item to its field. Each field shows its error under it. The summary goes away as the answers are fixed. "Save and exit" saves without checking.
- **The incorporation date shows its full year** ("03/03/2021"), as on the board, unlike the app's other short dates.
- **Fields in error have a red border and message only**, as on the board; shadcn's red label and ring are turned off in our wrappers.
- **Shared section pieces:** one save hook and one form hook for every section page; the leave dialog and save state live in the frame. The phone field and country list are shared with sign-up.
- **Entering details by hand after a pick starts them empty**, so a register's company number can't carry edited details. A number not on the register is a 422 on `companyNumber`.
- **Countries:** the five the demo's entities are registered in. Only the United Kingdom has a register to search.
- **The website error's example is generic** ("like https://www.example.co.uk"). The board's example is Mu Trading's own address, which would be wrong for any other entity.
- **The invalid and focus styles stay as utility classes in our wrappers**, not named classes in `@layer components`. They must override shadcn's utilities through `cn`, and a component class loses to a utility.
- **The section hooks take type parameters** (`SectionRules<Answers, Field>`), like `Endpoint<Result, Body>`: one form for every section's answers, each a plain object type.
- **Mu Trading's Company details start empty**, so the first demo journey can fill them in with the Companies House search, as the spec's Journey 1 does. Mu Trading opens at 2 of 7 sections complete, not the spec's 3; filling in Company details makes it 3.

## Slice 2.4: Business profile

- **The canvas's questions, where they differ from the spec** (OnbS3Profile): one list of "Countries you'll pay or get paid from", not separate send and receive lists; volume bands from "Under 100k" to "Over 10m" in GBP, not "Under £50k"; payments per month in bands ("Under 50" to "Over 1,000"); and the board's six purposes (Paying suppliers, Receiving customer payments, Currency exchange, Payroll, Intercompany, Investments), not the spec's five.
- **Every question needs an answer** for the section to be complete. The description is at most 500 characters, counted under the field, which stops typing there. Longer breaks the contract, so the server answers 400 like any request that doesn't match the API, not a 422 field error a user could reach.
- **Industry and source of funds lists are ours.** The board shows one value of each.
- **One country list for the whole app**, now 16 countries: incorporation, dialling codes and Business profile all read it, so sign-up's phone codes grow too. Canada is left out because it shares +1 with the United States. The currency list moved into the contract as its one source.
- **Chosen countries and currencies keep the order they were added**, as the board lists them. "Add country" and "Add currency" open shadcn's menu with a tick per item, which stays open for the next pick.
- **The purpose-code note** shows under currencies while China or the UAE is chosen, naming the ones chosen ("Payments to China and the UAE need a purpose code").
- **Seeds:** Mu Trading's answers are the board's. The other finished applications get a short UK profile. Mock database version 7.
- **"Receiving customer payments" reads "From the businesses you sell to"**, not the board's "From retailers you sell to", which is Mu Trading's own case.
- **Germany keeps its own flag**, not the euro flag the board draws beside it; a country gets its country's flag.

## Slice 2.5: People

- **How an ID check fails:** neither the spec nor the boards say. Demo controls gain an "ID checks" setting, Pass or Fail (user decision). A link sent while it is on Fail ends Failed, with "Photo didn't match the ID", instead of Verified.
- **The card's "…" menu has Edit and Remove** (user decision). Edit reopens the drawer filled in; Remove asks first. You can be edited but not removed, since you verify yourself in Section 5.
- **ID checks finish on the backend's clock:** sending a link stores when it ends, 15 seconds later, or 3 at Fast time speed. Any read of an application stores the checks whose time has come, so a refresh never undoes one. The page asks again every 3 seconds while a link is out. Seeded links (Amara's) have no end: they stay "Link sent", as on the board.
- **One endpoint per action:** add, edit and remove a person, and send their link. Each saves at once, so the page has nothing waiting to autosave, and its footer only moves on. The API gains DELETE for removing a person.
- **People are complete** with at least one director, no more than 100% owned, and everyone but you verified. Your own check belongs to Section 5. "Save and continue" won't move on while ownership is over 100%; it moves focus to the warning.
- **The drawer asks the spec's details as the board lays them out:** roles, first and last name, date of birth, nationality, email, mobile and home address. Every detail is required. Ownership appears when Owner is ticked, from 25% to 100%; nobody else keeps a share. The client checks the same rules as the server, which answers a 422 per field.
- **The date of birth uses the browser's date field**, which shows dd/mm/yyyy in a UK browser, as on the board.
- **Home address is a plain text field.** The board's "Start typing a postcode" suggests an address lookup, which no slice builds, so it isn't promised.
- **Nationality** lists the app's 16 countries by their people ("British"), each with its flag.
- **The ownership bar** gives each owner a segment as wide as their share. Over 100% it is scaled to fit, and the share that tips it over turns red, as on the board.
- **Seeds:** Mu Trading's four people are the board's, you first. Every seeded person now has full details. Mock database version 8.
- **The send button's accessible name includes the person**, e.g. "Send ID check link to Ben Adeyemi", since every card has one.
- **A sent link goes to Verified or Failed, with no In progress step.** The plan says "Link sent, then Verified after 15s"; In progress is left to Section 5, where you verify yourself.
- **Changing someone's name, date of birth, nationality or email starts their check again**, Not sent, since the old check (or link) was for other details. Changing their roles or share keeps it.
- **A toast confirms each link sent**, naming the address, and says when a send or remove fails. The boards show neither, but the badge changing alone isn't announced to screen readers.
- **Editing uses the add drawer**, titled "Edit <name>" with "Save changes" and no "send them a link" note.
- **Your card shows "Go to section 5" until you're verified**, then nothing, like anyone verified.
- **The ownership bar has four colours** (the board's two, then the account bands), so up to four owners each get their own.

## Slice 2.5a: Layers

- **Four layers, imports one way:** `contract` (API shapes), `domain` (business rules), `server` (the mock backend) and `web` (the app). The server and the web app both use the contract and the domain, and never each other. `src/main.tsx` alone brings them together. A rule in `.oxlintrc.json` per layer makes a wrong import a lint error, including shadcn's `@/components/ui` and `cn` paths into the web app. Server and web tests are exempt, since they run the app and the mock backend together; domain tests are not.
- **Business rules live in `domain`**, apart from HTTP, storage and UI, so a rule can change or grow in one place. The checks the drawer and the forms run are the server's own, so they can't disagree. This first step (PR A) only moves code; the rules still inside mock handlers (ID checks, section saves, sign-up) move into the domain next (PR B).
- **The contract is one file per area**, read from `@/contract`, so an area's shapes are found together.
- **shadcn's files keep their own import path** (`@/components/ui/…`), which Vite and TypeScript map to `src/web/components/ui`, so they move without being edited.
- **Folders keep their names inside a layer** (`web/pages`, `server/handlers`), so the move changes paths, not how the code is found. Domain files are flat, one per area, until an area needs more.
- **Some pure rules stay in `web` while only the UI uses them:** the dashboard's status filters, the password-strength hint, formats and status colours. One moves to `domain` when the server needs it too.
- **The handlers hold no business rules (PR B).** Each one checks who's asking, loads through the store, calls the domain, and saves and answers. The domain gives back new values, or a reason a change isn't allowed (e.g. `'verified'`), and the handler turns that reason into the API's error; the domain knows nothing of HTTP.
- **Lifecycles are tables listing every status:** which ID check statuses a link can be sent from, and which application statuses can still be edited. A new status won't compile until the table says what happens to it. The web asks the same rules (`canSendIdCheck`, `canRemove`) to decide which buttons to show, so the page and the API can't disagree.
- **The clock and Demo settings are passed into the domain**, so a rule never reads the time or storage itself.
- **An entity takes its application's name on every save**, so the two can't drift apart. Company details is the section that names a new one.
- **Repositories:** only `server/store` reads or writes the database (users, session, entities, applications, activity, demo, idempotency); lint stops the rest of the server importing it. The store applies three domain rules itself, so no caller can skip them: an entity matches its application on every save, a change of status adds its line to the client's activity (#164), and ID checks that are due settle when applications are read.
- **Handler files stand alone:** each covers one area, and lint stops them importing each other. The checks they share (signed out, an application you may change, a six-digit code) live in `server/guards.ts`.
- **Demo controls follow the same split:** how an update changes the settings or health, and when a scheduled outage is down or over, are domain rules (`demo-controls`). How the mock fails while down, degraded or flaky stays in `server/health.ts`, since it's the fake backend's behaviour, not the bank's.
- **Sam may sign up again** (the scripted sign-up journey) stays in the sign-up handler: it's about the demo's seed data, not a banking rule.
- **Seeds share their common fields** through named defaults (`SOMEONE_ELSE`, `ANDREWS`), not a library: the demo's data is scripted, so every value is still written out where it differs. Faker can come when a slice needs bulk data such as payments.

## Slice 2.6: Verify your identity
- **A passport is its photo page only;** a driving licence and a national ID card ask for front and back (canvas OnbS5Identity).
- **Files are kept as a name and a size, never their contents.** The demo runs in the browser and stores everything in localStorage, so the upload shows a drawn ID card as its thumbnail. The type (JPG, PNG, PDF) and the 10 MB limit are checked by the same domain rule in the page and the API.
- **The selfie is a mock camera:** Capture takes a placeholder picture and keeps the time it was taken. "Use my phone instead" is left out; the aside still says you can finish from the link in your email.
- **Your own check runs on the same clock as everyone else's:** Submitted, then Verified after 15 s (5× faster at Fast speed), or Failed when Demo controls say so. A failed check says why and can be submitted again.
- **Your People card shows your identity check**, derived from Section 5 when the application is read, so the two can't disagree. Its caption sends you back to Verify your identity rather than offering a link. People's ID check statuses have no "Submitted", so while your check runs the card says In progress, as it does for anyone mid-check; Section 5's badge says Submitted, as on the canvas.
- **Changing the document clears the uploads**, so a licence's front is never kept as a passport's photo page.

## Slice 2.7: Documents
- **The checklist follows the entity type:** every business uploads a certificate of incorporation, proof of address, ownership chart and business bank statement; a fintech also uploads its regulatory licence. Other types show the licence as "Not needed", as on the canvas (OnbS6Docs). The spec names no other difference, so none is made. One table in `domain/onboarding/documents` lists every entity type, so a new type won't compile until it says what it needs.
- **Changing the entity type saves Documents again against the new checklist:** becoming a fintech adds the licence, so a complete section is In progress again; a fintech that becomes a company keeps no licence.
- **Files are kept as a name, size and upload date**, never their contents, with the same file rule as Verify your identity (`domain/onboarding/uploads`). A document left off the checklist isn't kept.
- **The upload is simulated in the page:** it counts up for about a second, with a progress bar and Cancel, so the board's in-progress state can be shown; only then is the file saved.
- **Mu Trading starts with no documents**, as on the overview board, which the first journey starts from. The Documents board shows a moment partway through it.

## Slice 2.8: Review and submit
- **The declarations are saved like any section:** each tick autosaves, and Section 7 is Complete once all three are confirmed. Submitting needs all seven sections Complete, the overview's rule, so "Submit application" works the same from the overview and from Section 7.
- **Section 7 shows its summary whatever is done:** the board's line "Shown here once every section is complete" is left out of the intro. Before then, each card's status says what's left and Submit says "Complete all sections to submit".
- **`POST /applications/:id/submit` answers 422 naming the sections that aren't complete**, and 409 once the application is with compliance. It marks the application Submitted and records when; sections count as finished then, unless they already were.
- **An entity's status follows its application's** whenever the application is saved (`domain/onboarding/application-saves`). The contract's entity statuses gain Submitted, which the spec lists for entities in onboarding.
- **The proof of address shows its upload date**, not "dated" as on the board: the app keeps a file's name, size and upload date, never what the document says.
- **Section pages have no read-only view yet:** once submitted, the overview's cards say View, but a section page still shows its form. A change there is refused (409) and the save bar says it couldn't be saved. Closed in slice 2.9: section pages are read only once submitted.

## Slice 2.9: Overview statuses
- **A request is answered when its section is saved again:** compliance marks the section Action required, and saving it recomputes its status. Resubmit waits until no request's section still needs action ("Resolve 2 requests to resubmit").
- **`POST /applications/:id/resubmit` answers 422 naming the sections still to fix, and 409 unless the application is waiting on more information.** It goes back In review with the same reviewer, its requests closed, and its review restarts then, so "in review for N days" counts from the resubmit. Submitting is for Drafts only: a sent-back application resubmits, from the overview or from Section 7.
- **The request's own words show on its section card,** where the board paraphrases them ("Upload a newer proof of address"). Compliance writes one message per request (spec, console), so there's no short form to show. "What happens next" says "Resolve 2 requests from compliance" for the same reason.
- **Lambda Pay's reviewer is Nadia Karim,** as the overview board says; the spec doesn't name one. Its request messages and Nu Ventures' reason keep the Applications board's wording, which the overview boards word differently, so the two pages agree.
- **Nu Ventures has the dates its board shows** (finished, submitted, reviewed), and its tracker ends in a red cross on Rejected.
- **Section pages are read only once the application is with compliance** (Submitted, In review, Approved, Rejected): every control is disabled, and the save bar says "Read only: this application is with compliance." A disabled fieldset covers native controls; Base UI's checkbox, radio groups and select read a `ReadOnly` context, since a fieldset doesn't reach them. This closes slice 2.8's gap.

## Fix: the shell paints at once
- **The app draws before the mock API is ready.** `main.tsx` used to wait for the service worker before rendering, so a refresh stayed blank until it, the session and the page's data had all loaded. Now every request waits for the worker in the API client (`waitForBackend`), and only the fonts hold the first frame, so text doesn't repaint in another font.
- **What needs no data draws at once:** logo, nav (the entity's id is in the address; its approvals count shows once the entity list is cached), the bell (its count likewise, since #139), the theme toggle, the health line and the footer. The entity card shows a skeleton, and Demo and the avatar hold their places, at their real sizes, until the session and entity load. The footer starts at the foot of the window and moves under the page when it arrives, as it already did while a page loads. Both the root route and the entity route show this starting shell while they load.
- **A page can draw its own loading view inside it:** a section page's back link, title and save bar (with "Last saved" as a skeleton and the buttons disabled, since there's nothing to save yet). The starting shell draws the opening page's `pendingComponent`, and marks its nav item, so a refresh shows them from the start too. A read-only application's section then drops its buttons when it loads, and Identity swaps "Save and continue" for "Submit identity check".
- **Fonts live in `src/web/fonts`,** with their OFL licences, not in `@fontsource-variable` packages: `index.html` preloads them by path, which would otherwise point into `node_modules`.
- **The starting shell reads no query a loader waits on;** it reads the cache instead. A watcher's unmount would end that request's retries (React Query stops retrying once nobody observes it), so one failure would fail the loader. Reading the cache also means that moving into an entity whose code is still downloading keeps the entity card and avatar it already knows. They only show there, as do Demo and the card: that shell is replaced when the page arrives, and anything opened in it would close.
- **Pending views wait 1ms, not 0.** At 0 the router shows them even while a cached loader answers, so every navigation flashed the starting shell.
- **The shell can be used a moment before the page arrives,** so a tooltip or the entity switcher opened in that moment closes when the page draws. Keeping one shell across both would mean moving it above the router's outlet; not worth it for now.

## Fix: a skeleton while every page loads

- **Every page that waits on data shows its frame and a skeleton,** never a blank area: each onboarding section, an application's overview, Applications, two-step verification and verify email. The dashboard already streamed its panels. Pages whose loader awaits critical data keep it (the layout is drawn once, complete) and get a route `pendingComponent`, against the spec's "not used for pages": the shell already draws at once, so this only fills the page's own area.
- **What needs no data is real, not a skeleton.** A section's intro and end column are fixed for six of the seven sections, so they moved from each section into one table (`section-copy.tsx`) that the page and its loading view share. Verify your identity names the applicant, so its intro and column are skeletons. Applications shows its title, New entity and the In progress heading; the auth pages their title, code boxes (disabled) and button.
- **Skeletons follow a new application's layout,** not each answer: the answers can add fields (a fintech's licence, a hand-entered company) or people, which then grow the page below. So they're close, not pixel-identical; the parity checks of slice 9 can tighten them.
- **The pending timing is the router's default,** set once (`PENDING_VIEWS`): after 1ms, so a cached page never flashes its loading view, and once shown for at least 300ms, so it never flashes for a frame (spec: skeleton timing). The root and entity routes keep no minimum: their loading view is the starting shell, the shell itself, so it can go the moment it's ready.
- **Each page's loading view is a busy region named for the page** ("Loading Company details"), so assistive technology knows it's coming, whether on a refresh or moving between pages. The overview's keeps a heading ("Application") while the entity's name loads.
- **Applications always draws two card skeletons,** not the last count: a list in the cache never shows a loading view at all, so there is no earlier count to use.
- **The root waits while any page below it loads,** so the starting shell wrapped verify email and two-step verification as they loaded, already on main. The root's loading view now draws only the page's own view on a page you open signed out.

## Fix: feature folders

- **The web app is grouped by feature** (`src/web/features/<name>`), so one feature's queries, pages, components and helpers sit together: a change to onboarding touches one folder, not `api`, `pages`, `lib` and `components`. This replaces "folders keep their names inside a layer" (slice 2.5a) for `web`; `contract`, `domain` and `server` are already one file per area.
- **The layers stay on top.** Features live inside `web`, not across layers, so the mock backend stays one folder a real API would replace, and the one-way layer rules are unchanged.
- **Applications is part of onboarding** (`onboarding/list`), beside `overview/` and `sections/`: they share the application queries, the section list and `required`. What both overview and sections use (`submit-dialog`, `overview-copy`) sits at onboarding's top. A feature's queries are in its `api.ts`, Companies House search included.
- **One factory holds every query key** (user decision): `queryKeys` in `src/web/api/query-keys.ts`, in place of one per
  resource. A key reaches those that start with it, so all of them are read side by side. One entity's keys are
  `queryKeys.entity(id)`. Mutation keys, which no refetch reaches, are in `mutationKeys` beside it.
- **What several features use stays shared:** `api/` (client, query client, query keys, session, entities), `components/` and `lib/`. The auth calls stay in `api/` too, unlike the plan: the session uses them to sign out. The save bar is shared (`components/action-bar`), since the shell holds it and onboarding fills it; in the shell it made the two features import each other. The error and placeholder pages belong to the shell, the app's frame.
- **Imports, checked by lint:** shared code never imports a feature. A feature reaches another only through that feature's `index.ts`, which lists just what others use (onboarding's New entity button and start action, the shell's entity type, Demo controls); never by its files' paths or a relative path. A feature's own files import each other by relative path.
- **Routes import a feature's files directly,** not its index, and lint doesn't limit which: an index's every export lands in the chunk of whoever imports it, so pages behind an index would load together (the first try put every onboarding section in the shell's chunk). With direct imports the build splits as before (101 chunks, the same total size).
- **Pure move:** no behaviour changed; the full suite passed before and after.

## Slice 3.6: request more information

- **One request per flagged field,** each under its section, in the reviewer's words. A section with two flags gets two requests. The client's card and the console's preview key them by section and message, not by section alone.
- **The preview follows the canvas** (CmpWorkspace, `open="request"`): a warning banner with "Compliance needs N things from you." and the note, then each request under its section badge. The client's overview keeps its own requests card (OnbOverview), so the two differ in layout, as on the canvas. The words the client reads are the same in both.
- **The note reaches the client.** The canvas's client card has no place for it. Because the preview promises it, the card shows it as one quoted line under its title (`Application.infoNote`). It clears on resubmit, with the requests.
- **One request per round.** A case already waiting on the client refuses another (409) until the client resubmits; one with nothing flagged refuses it (422).
- **While it waits, the decision bar says so** ("Waiting on Andrew Mensah: 2 requests sent…"). The canvas has no sent-back state for the bar. Blocking Approve while sent back waits for slice 3.8, where Approve arrives. Who sent the request is the case's reviewer; the audit log of slice 3.9 records it as an action.

## Slice 3.7: resubmission diff

- **What changed is worked out, not stored.** When a reviewer sends a case back, the review keeps the application as they saw it (`previous`). When the client resubmits, the changes are the fields whose answers differ from that copy, in the reviewer's order. The old value shows struck through beside the new one, and a screen reader hears it as "Previously: …". A field that wasn't there before, like a new person's, shows no old value.
- **A changed field is checked again.** Resubmitting takes back the reviewer's check on each changed field, so the section reads Not reviewed. The decision bar says "Verify the changed field in Business profile to decide." until it is checked (canvas CmpWorkspace, Rho).
- **Sending the case back again ends the resubmission.** The case stops counting as resubmitted, and the next comparison starts from what the reviewer sees then.
- **A changed section's tag takes its state's place** in the review nav, as on the canvas. The state stays in the link's name for screen readers.
- **The console's bell has two groups (canvas CmpBell),** each item linking to its case, and counts them both. Nadia sees 3, as on the canvas. "Resubmitted" lists every undecided resubmission, newest first, whoever reviews it. "Assigned to you" lists the reviewer's own cases: first those over the SLA, as a reminder each day at 08:00 until decided, then those someone else gave them, newest first. A case the reviewer claimed, or gave themselves, isn't news to them.
- **Assigning now records who and when,** on compliance's own record of the case, which the client never sees. Lambda Pay's seed has Owen Price as its assigner, as the canvas shows, even though only leads assign through the console.
- **The SLA reminder is dated by the last morning check** (08:00 UK on a working day). Before 08:00, or at a weekend, it shows the last check that has happened and the day count as of then. Its day and count follow the demo's clock, as the overview's stat cards do, so Kappa reads "5 working days in review" on the canvas's date and more later.
- **A resubmission that changed nothing says "Nothing changed"** in the banner, the bell and the overview, rather than "0 fields changed".
- **Mark all as read clears the count until the page reloads.** The client's bell keeps its static count until slice 6.4.
- **Stored data changed shape** (`previous` replaced `changedFields`), so the database version is now 16 and an older one is seeded again.

## Fix: segmented control height

- **A segmented control beside a text field is as tall as the field.** On the canvas `.seg` is 30px and `.input` 32px, so where they share a row (Entity type's "Do you hold client money?" beside the licence number) their bottoms sit 2px apart. The user asked for them aligned, so that control is 32px, its options 28px with the same 2px inset. Every other segmented control stays the canvas's 30px.
- **Options fill their track** (`h-full`), so a track's height alone sets the control's.

## Slice 3.9: notes and audit

- **Every action writes to one append-only audit log,** with no way to edit or delete an entry. Each entry carries two texts: a detail for the console's Audit log ("PEP · false positive · “note”"), and a sentence for the case's own log in the workspace ("Resolved the PEP hit as a false positive"), as the canvas writes them in each place.
- **A decision's or resolution's note is quoted in its detail,** as the canvas does for hits and risk overrides, so approvals and rejections read the same way.
- **The seeded log is rebuilt from our own seeded cases** (their submission, claim or assignment, checks, hits, overrides, requests, resubmissions and decisions), not copied from the canvas. The canvas's rows name clients we don't seed (Pi Consulting, Chi Imports) and count 214 entries; ours count what our cases did. A case with no seeded decider (Nu Ventures) has no decision entry. Kappa's own log shows the canvas's rows, with its two flags (Proof of address and Registered address), as the seed flags both.
- **Field names moved into the domain** (`compliance/field-names`), so the server's audit details and the workspace's rows name fields from one table.
- **Notes are internal:** any compliance staff member can add one to any case, and the client's API never returns them.
- **The Audit log filters live in the address,** like the queue's, so a view is linkable and survives a reload. It opens on the last 30 days, ten entries a page. Export CSV saves every entry the filters leave, not only the page, with times in full ISO form so a spreadsheet sorts them.
- **Stored data changed shape** (notes and the audit log), so the database version is now 18 and an older one is seeded again.

## Slice 4.1: entity dashboard

- **What waits for approval travels with the entity list** (`awaitingApproval` on each live entity), rather than in the summary as the spec has it. The list is often in the cache already, after the global dashboard, so the dashboard's loading view can draw the approvals banner where it will be and nothing moves when the page arrives. The banner, the sidebar's Approvals badge and the entity switcher all read this one count. The badge counts a bulk batch as one item: Acme's 3 payments and 1 batch make 4. Only Administrators and Approvers have anything waiting; for other roles the count is 0, so they see no banner. "Not your own payment" came with slice 5.1; approval limits arrive with Approvals (6.1).
- **The dashboard has a loading view,** drawn by the starting shell while the entity's loader runs: the header with its actions, the accounts row and both recent cards in their skeletons. What's cached draws as it will be (the name, the banner, the number of accounts). On a cold browser refresh nothing is cached yet, so the loading view has no banner, and on Acme the page below the header moves down once when the page arrives. That one move is accepted. Its skeletons guess 3 accounts, which a new entity opens with, until the summary says. The no-shift check still reads 0, because the page replaces the loading view rather than moving it. The view is a route's loading view (`pendingComponent`), as on the other pages here, though the spec says pages don't use one.
- **The summary counts the entity's accounts,** so the accounts row draws a card skeleton for each before the accounts arrive, and the page doesn't move when they do.
- **An account holds a balance in each currency it uses,** and its estimate converts them all at fixed mid rates (`banking/balances`). Acme's seeded balances are set so that the estimates in pounds come out at the canvas's figures to the penny: Vendors 1,245,987.50, Contractors 842,350.00 and Clients 2,015,234.20, which total 4,103,571.70. A test checks this.
- **IBANs are real UK IBANs,** built from the sort code and account number with valid check digits, so they differ from the canvas's made-up ones (GB29…). The sort code and account number shown are read from the IBAN, and every account has Ledgerline's BIC, LDGRGB2L. The card shows the IBAN's start and end; the copy button copies all of it.
- **A newly live entity's accounts are numbered after the seeded ones,** as if the seed weren't there, so the first entity to go live still gets the canvas's numbers.
- **Each panel has its own endpoint and latency** (accounts 200–400ms, payments 300–700ms, trades 500–900ms), as the spec sets, so they stream in a different order on each visit.
- **Rates are quoted to 4 decimal places, or 2 when buying yen,** as the canvas writes them (1.2716, 152.38).
- **Recent trades are read-only.** A payment row opens its side sheet (slice 5.3).
- **Copyable values stay on one line.** At 1280px the masked IBAN is wider than its column and wrapped, which made the cards taller than their skeletons.
- **Stored data changed shape** (accounts hold several balances; payments and trades are new), so the database version is now 19 and an older one is seeded again.
- **The dashboard's loader starts every panel's request** without waiting for it, so the panels load alongside the summary rather than after it.
- **The account count is critical data,** since it decides the page's structure: how many card frames to draw. The count and the accounts can't disagree: an entity's accounts open in the same step that makes it live. A count higher than the accounts fails loudly. Slice 4.9, which opens accounts later, will refresh the summary when it does.
- **The bell keeps its static 4** until notifications are served (slice 6.4). The banner, the sidebar badge and the switcher already read the summary's count.
- **Panel endpoints keep the occasional slow response** they had at the default latency. Each now has its own latency range.
- **The recent cards' empty states are built now,** since every data-driven panel covers loading, empty, error and success. Theta's full variant, with its own illustrations, is slice 4.2.
- **A button on a banner is the `banner` variant**, as in the design system (`.banner .btn-sec`): the banner's own tone at 16%, its border at 38%, darker on hover. Each banner class names its tone in `--banner-tone`, neutral by default, so one variant serves every banner. The Review and Retry now buttons use it, and the design-system page shows it on each tone.

## Slice 4.2: role, inactive and empty variants

- **The role Demo controls picks is the role the API answers with.** `GET /entities` gives each entity the chosen role (`roleIn`, in the domain), so every screen and count follows it; a role change refetches the entity list and everything under it.
- **Disabled actions name the action they'd take:** "Your role (Viewer) can't make payments." on New payment and "…can't book trades." on New trade. The canvas shows the payments line on both, which reads wrong on a trade button. (Superseded in part by "Access control" below: the rule moved, and Reviewers no longer trade.)
- **An inactive entity's deactivation date is its last update.** Nothing changes once it is inactive, so no separate field is stored. Its actions, including the empty states' buttons, are hidden; its role reads "You were an Approver".
- **Every action, the approvals banner's Review included, is hidden on an inactive entity.** `access()` hides whatever changes something there, so no caller can forget.
- **The loading view draws no actions until the entity is known.** They depend on its role and status, and they leave the header's height unchanged, so nothing moves when they appear.
- **Sub-accounts have their own panel endpoint** (`GET /entities/:id/sub-accounts`, spec: one endpoint per panel), asked for only when the entity list says the entity has children, so the card and its skeleton rows are known from the first frame. Its balance estimate is in pounds, as the canvas shows. "New sub-account" is disabled until its dialog arrives in slice 4.9; its tooltip says it is coming soon (#148).
- **Gamma has two accounts** (Operating, Client funds), as the canvas's Sub-accounts row says, not the spec's one. Every other live and inactive entity now has its canvas accounts; Gamma's and Zeta's payments and trades follow the spec's seed notes, since the canvas doesn't draw them.
- **An empty recent card keeps its skeleton's height** (`min-h-75`): `h-75` gave way to `flex-1`, so Theta's cards shrank by 28px when they arrived.

## Entity ids and addresses

- **An entity's id is `ent_` and eight random letters and digits** (`ent_f4jmqet8`), seeded ones included. A name
  as an id put the business in every address and let one entity's id be guessed from another's; a full UUID is
  unreadable in an address. The prefix says what the id names, as Stripe's do.
- **Entity pages live under `/entities/<id>`**, not `/e/<id>`, so an address reads as what it opens. Old `/e/`
  links aren't redirected: the demo has no saved links to keep.
- **Seeds, server, web and e2e tests name a seeded entity by its constant** (`ACME`, `KAPPA` in `src/server/seeds/entity-ids.ts`), the one
  place its id is written. Domain tests keep made-up ids: they test pure rules, and the domain imports no seeds.
- **This overrides the spec's route table** (`/e/:entityId` and the pages under it), at the user's request.

## Access control

- **Permissions are `thing:action`, one per row of the spec's roles table** (`payments:create`, `trades:book`,
  `sub-accounts:request`…), in `src/domain/banking/access.ts`. Code names each by a constant for what it lets someone
  do (`<Can do={BOOK_TRADES}>`), short enough to read as a sentence. `access(entity, permission)` answers allowed,
  disabled with its reason, or hidden; the approvals count asks the same table (`roleMay`).
- **Reviewers can't book trades**, as the spec's table says, so New trade is disabled for them. A quote-only flow, if
  wanted, comes with the trades slice.
- **An inactive entity hides what changes something and keeps what only reads** (`banking:read`,
  `exports:create`), so its history stays viewable and exportable.
- **Screens ask through `<Can do={…}>`** (`src/web/components/access.tsx`). It disables by default, as the spec's
  "stay visible but disabled" says; `otherwise="read"` makes a form read-only and `otherwise="hide"` removes it. Our
  `Button` and `ButtonLink` read its refusal and disable themselves with the reason, so a wrapped tree needs no
  props. Nested, the stricter answer wins.
- **`<Refused reason>` disables what a role may do but isn't built yet** (New sub-account until slice 4.9), or has
  nothing to act on (no live entity to put a sub-account under), through the same path, and a role's own reason comes
  first.
- **`EntityAccess` sits on the entity layout and reads the live entity list**, so a role picked in Demo controls
  shows at once.
- **`otherwise="read"` makes fields read-only, not disabled**, so they stay readable and in the tab order, and a
  Save button can still say why. On an inactive entity a read form still shows, read-only, as its history does.
- **`payments:approve` checks the role only.** What one person may approve also depends on the payment (5.3, below).
- **The API's 403 guard comes with the first write endpoint** (slice 4.3's virtual IBAN request), using the same
  `access()`. Today no endpoint writes on an entity's behalf, so a guard would have no caller.

## Slice 4.3: accounts page

- **Its own permission.** The spec's permissions table has one row for "request sub-accounts or virtual IBANs". In the
  code they are two constants with the same roles (Administrators only), `REQUEST_SUB_ACCOUNTS` and `REQUEST_IBANS`,
  so each disabled button's tooltip says what that button asks for.
- **The server checks it too.** `POST /entities/:id/virtual-iban-requests` answers 403 with the same reason the button
  shows (`refused` in `guards.ts`, over the domain's `access`). This is the first endpoint the role gates.
- **Applications can't change anything.** The API refuses a request from Mu or Nu with 403, as the spec's preview mode
  asks ("writes rejected by the API"). A rejected application's actions are hidden ("This entity isn’t live yet."); the
  others' are in view but disabled (slice 4.6).
- **What it's for.** The board shows one example ("Paying staff salaries"); the list is ours: paying suppliers, paying
  staff salaries, holding client money, treasury and reserves, something else.
- **Currency names** ("GBP · Pound sterling") live in `CURRENCY_NAMES` in `web/lib/money.ts`. Only the picker uses them.
- **A request stays Pending** until compliance decides it (slice 4.9). The summary counts the requests the page lists, so
  it draws a frame for each card in its first paint.
- **Search** runs in the browser, over names and IBANs, ignoring spaces and case, so "7892 56" finds Clients.
- **A hidden h2** ("Your accounts") sits over the grid: the board has no heading there, and the cards' h3s need one.

## Slice 4.4: account detail

- **Header actions on one row:** Send payment, Transfer, Convert, then Download statement as an icon button named for
  assistive technology; the board's four labelled buttons wrapped onto two lines. Below 1280px the actions sit under the
  balance, and on a phone Send payment takes its own row.
- **Narrow pages stack, tables scroll:** Balances and Account details sit side by side only when the page has room for
  the balances' columns; each table has a minimum width and scrolls sideways below it, so no row clips. The account
  cards go three, two, then one across by the grid's own width, so an IBAN never runs into the account number.
- **Account ids follow entity ids:** `acc_` and eight random characters (`shortId` in `server/store/short-ids`, which makes
  both), so an address shows no account number. Seeded ones are constants in `seeds/account-ids.ts`.
- **Pending is stored per balance** (`pending`, in minor units, absent when none), not worked out from payments,
  until approving one can change it (6.x). The Balances table's Total is available less pending, as the board
  shows it. Vendors' pending figures are the board's (−12,500.00 GBP, −2,100.00 EUR); a test checks them against
  the approved payments that leave Vendors.
- **The seed's balances, not the board's.** AccountDetail's per-currency figures don't add up to EntityDash's estimate
  (1,245,987.50 GBP); the seed keeps the balances that do, so every page agrees. Vendors holds the board's currencies (GBP, EUR,
  USD, CHF, SEK); its SEK is what its old SGD was worth, so the estimate stayed the same.
- **The beneficiary is on the account** ("ACME CORP LTD", as the board has it). Accounts opened when an entity goes live
  take its name in capitals: an application holds no legal name.
- **One ledger** (`Transaction`, the spec's six types) behind `GET /entities/:id/transactions`; the account page shows its
  own latest 25 lines, with "View all" when there are more. The Transactions page (slice 4.7) reads the same endpoint.
- **The account names the page.** The route waits for the accounts (usually cached from the dashboard or Accounts), so
  the breadcrumb reads "Acme Corp / Accounts / Vendors" and an unknown account is a 404; the ledger streams in.
- **No `GET /accounts/:id`.** The page reads the account from the entity's accounts, which the dashboard and Accounts
  page have usually fetched already, so it opens with no wait; one account's own endpoint can come when something
  needs it alone.
- **Transfer is gated like a payment** (`MAKE_PAYMENTS`): the spec's roles table has no row for internal transfers.
  Slice 4.5 keeps it, for both ends of a transfer.
- **Send payment and Convert link to their pages.** Filters opens the Transactions page on this account, and Export CSV
  saves its lines (slice 4.7).
- **Convert opens New trade, not yet "with this account".** New trade is still a placeholder (slice 7.4), so it takes no
  account yet. Convert is gated like the dashboard's New trade, on booking trades; the spec lets Reviewers ask for a
  quote, which slice 7.4 decides along with the trade form.
- **Bank and Bank address aren't copy buttons**, as on the board, though the spec says every value is a CopyField.
- **The account's badge is its entity's status**, so an inactive entity's accounts say Inactive.
- **Share details** copies every detail, Local and International, one per line, and says so in a toast.
- **Local and International** are tabs drawn as the board's segmented control (`SegmentTabsList`), opening on
  International as on the board. The tab is in the address (`?details=local`), as the spec asks of tabs.

## Slice 4.5: internal transfer

- **The receiving account gains a currency it doesn't hold** (user decision). Only the sender must hold it, and nothing
  converts.
- **The most it can move is Available,** before pending payments (user decision), as the board shows it.
- **Both ends need permission to make payments.** Accounts the user's role can't pay into are listed disabled, saying why
  (user decision); an inactive entity's are left out. The server refuses either way.
- **A transfer stays in the entity, or goes between a parent and its sub-account.** Two sub-accounts of one parent can't
  send to each other: that takes two transfers, through the parent.
- **The reference is required,** up to 140 characters: the board doesn't mark it optional.
- **It shows in the sending account's ledger.** Sent from the dashboard, or from another account, it opens that account's page
  (user decision). The row reads "Just now" and "Saving…"; if it fails, it stays at the same height with "Not saved",
  Retry and Dismiss beside the description. Balances change only once the server has saved it. The board now draws both.
- **A transfer the server turns down has no Retry,** only Dismiss, and the toast gives its reason: sent again, it
  would be turned down again until something else changes, such as the balance or the user's role.
- **Unsaved rows live until the page is reloaded,** the session ends or the demo is reset. One still being sent at that
  moment isn't cancelled, so if it then fails, its row and toast still show; accepted.
- **A retried row keeps its place while it saves,** by the time it was first sent. Once saved it has the server's time, so
  it moves above any line made since.
- **The form sends once per opening.** The dialog fades out for a moment, and a double click used to land in it and move
  the money twice; an e2e test covers it.
- **The summary counts `relatedAccounts`,** the parent's or sub-accounts' accounts, so the dialog's skeleton has the rows its
  form will have.
- **The optimistic-writes collection from slice 0.8 changed shape.** It assumed one new row in one list the server
  returns whole; a transfer writes two lines and two balances, and its list may not have loaded. It now holds only the
  rows the server hasn't saved, and `create` puts the saved one in the screen's own list. `@tanstack/react-db` stays.
- **`@tanstack/query-db-collection` is removed until something needs it** (user decision). It fills a TanStack DB collection
  from a list endpoint, and nothing did that any more. Install it, at an exact version that matches `react-db`, when a
  screen would otherwise hand-write what it does:
  - **Install it** when one screen joins or filters several lists live in the browser, such as payments with their payees and
    accounts, or an approvals count that follows each approval, and `useMemo` over the queries has become hard to follow.
  - **Install it** when a list of thousands of rows is filtered or sorted on every key press and is measurably slow: live
    queries update only what changed.
  - **Install it** when several screens edit rows of one list in place and each needs the same optimistic update and
    rollback, such as payees or users, and the endpoint returns that whole list.
  - **Don't** for a list one screen reads, a filter or sort the server does, or a count the summary already has: TanStack
    Query is enough.
  - **Don't** for a write that touches several lists, or can happen before its list has loaded, as a transfer does: the
    package expects one list and throws on a write before its first load. Use `createOptimisticCollection`.

## Fix: resubmit needs every section complete (#129)

- **Resubmit checks the sections as well as the requests.** Answering a request could still leave a section unfinished:
  correcting a person's date of birth starts their ID check again, so People goes back to In progress. Resubmit now
  needs every request answered and every section complete, as Submit does. The API answers 422 "Complete People
  first.", in Submit's words, and the overview and Section 7 say "Complete all sections to resubmit".
- **The resubmission journey corrects Daniel Osei's date of birth**, as Lambda Pay's request asks, then sends him a new
  ID check link and waits for it before resubmitting. It used to save his details unchanged.

## Fix: High risk approvals and the override (#130)

- **Two different people approve a High risk case, at least one of them a lead.** The second approval used to need a
  lead who hadn't given the first, and Nadia is the only lead, so a High case she reviewed herself could never be
  approved. Now Owen can give the second after Nadia's first, and Nadia after Owen's. Each approval records its
  approver's title, so the rule can see who gave the first; the database version goes to 26.
- **The decision bar says who the second can come from:** "Waiting for a lead's second approval." after an analyst's
  first, "Waiting for a second approval." after a lead's.
- **The rating locks once a case has an approval.** Overriding it then would change how many approvals the case needs,
  stranding it or skipping the second. The API answers 409, and a lead sees Override rating… disabled with "The
  rating can't change once the case has an approval."

## Fix: a sanctions hit a presenter can show (#131)

- **The mock sanctions list names Omicron Freight's director, Graham Whitlock.** Screening only ever found a PEP hit,
  so "a true sanctions match blocks approval" couldn't be shown. Claiming Omicron now finds his Sanctions match as well
  as the PEP one; marking it True blocks Approve. Omicron and Sigma still show screening running on claim, and Kappa's
  screening stays as the canvas draws it, so no case was added and no seeded screening changed.
- **Omicron's risk once claimed:** its two open hits make it 64, still Medium, so its usual journey needs one
  approval. Marking the Sanctions hit True makes it High ("Approve (1 of 2)"), but the true match blocks Approve
  anyway.

## Fix: Submitted in the dashboard filters and the switcher (#132)

- **A submitted application stays in progress and in compliance review.** The stat cards left Submitted out, so Mu
  Trading dropped out of both once Andrew submitted it in Journey 1. Each card's statuses are now one table keyed by
  status (`dashboard/filters.ts`), so a status added to the contract fails typecheck until it is placed.
- **The switcher sorts Submitted after In review**, ahead of Action required. Its order is a table keyed by status
  too; before, a status missing from the list sorted first.

## Fix: every POST honours the Idempotency-Key (#133)

- **Every POST route is idempotent, wrapped where routes are made.** `route()` and `routeWithBody()` register through
  one `handle()` in `src/server/http.ts`, which wraps POSTs in `idempotent()`. A POST without a key gets 400; a request
  sent again with its key gets the first answer, and the write doesn't run again. Whose a key is, and which answers are
  remembered: "Fix: whose an Idempotency-Key is", below. The OpenAPI document declares the header on every POST.
- **A form sent again keeps its key** (`useRetryKey` in `features/entity/api.ts`): the same details after a failure
  reuse the key until it succeeds, and changed details get a new one, since the server refuses a key already used for
  another request. Request virtual IBAN and Request sub-account use it; optimistic rows already use their id. The other
  mutations send a new key each time: their buttons are disabled while sending, and none is retried automatically (`mutations: { retry: false }`).
- **Two sends with one key at the same moment** both ran; now the second is refused: "The same request sent twice at once", below.
- **"POST needs a key" is one rule**, `needsIdempotencyKey` in the contract, read by the client, the mock, `sendRaw` in
  tests and the OpenAPI document.

## Fix: whose an Idempotency-Key is

Decided 28/12/26. It replaces #133's rule that a key alone finds its answer, 401 and 403 included.

- **A key belongs to the signed-in user, the method and the path.** The same key from another user, or on another path, is
  a new request. Before, it answered with the first user's data.
- **The same key with a different body gets a 422** saying the key was used for another request, and writes nothing.
  Before, it answered 200 with the first write, so the second was lost without a word. The body is compared by its
  SHA-256 hash, so a long form isn't stored again beside its answer.
- **Only a success is remembered.** A refusal (any 4xx) wrote nothing, so the same request sent again is decided afresh:
  a 401 goes through after signing in, and a 403 once the user's role allows it. A 5xx was never remembered. The app
  still offers no Retry on a transfer the server turned down.
- **With nobody signed in, nothing is looked up or remembered**, though the key is still required. Sign-in, sign-up and
  their codes run each time: a repeat creates no second account, as the code step answers 401 once it has been used.

## The same request sent twice at once

User approved the contract on 01/01/27. An answer is remembered once its write is done, so a repeat that came sooner ran
too, and a transfer could move its money twice. Only the app's disabled buttons stopped it.

- **A repeat gets a 409, `idempotency_key_in_use`, while the first is still running,** and writes nothing. Sent again once
  the first is done, it gets that answer. With a different body it gets the 422 a used key always got.
- **Waiting, then giving both the first answer, was turned down:** it holds requests open, and is harder for a backend with
  several servers. Stripe answers 409 too, and so does the draft standard for the header.
- **A transfer keeps its Retry for this 409,** unlike any other refusal: nobody knows yet how the first went. It says
  "This transfer is still going through. Try again in a moment.", not "Nothing was moved".
  Its row still says "Not saved", as the app has no answer yet. The virtual IBAN and sub-account forms keep their key and
  their usual words, "We couldn’t send the request. Try again."
- **The mock knows only its own page's running requests,** so one key sent from two tabs is missed. Each tab makes its own
  keys, so the app never does that. A real backend keeps them in its database.
- **Sign-in and sign-up are as they were:** nobody is signed in to own the key.

## Fix: an onboarding outage leaves banking up (#134)

- **The entity list isn't part of the onboarding service.** `GET /entities` was mapped to onboarding, and every entity
  page reads it, so a partial Onboarding outage took down the dashboards, the switcher and every banking screen. Now
  onboarding covers `/applications` and `/companies-house` only: the application pages degrade, and banking stays up.
  A routing test per service (Onboarding, Payments, FX) shows an entity's accounts still load, and the global and Acme
  dashboards load during an onboarding outage.
- **The entity list still carries an application's progress during an onboarding outage**, so the first-time
  dashboard and the switcher show it while `/applications` fails. Accepted: it's the list every page needs, and a real
  backend would serve it from its own store.
- **Left for slice 9.1 (failure handling sweep, #76):** the onboarding pages fall back to the full "can't reach
  Ledgerline" page during an onboarding outage, and Continue application and New entity stay enabled; the spec wants
  a degraded view and those actions disabled with a reason.

## Fix: pull requests run every e2e spec, and flaky tests (#135)

- **Pull requests run every e2e spec**, as `main` does. `--only-changed` ran only the specs a change touched, and specs
  reach the app through a browser, not its imports, so an app change ran no journey or layout test. The whole suite
  takes about 2.5 minutes on CI.
- **Pages permissions belong to the deploy job only**; the check job reads the repository and nothing else. (Both are gone
  since the move to Vercel: see Hosting on Vercel.)
- **A pull request that changes `pnpm-lock.yaml` runs `pnpm audit`.** Not on every run, so a new advisory for an
  unchanged dependency can't turn `main` red on its own.
- **Actions stay on their major-version tags**, not pinned to SHAs: they're all GitHub's own.
- **Flaky tests:** the whole suite ran several times on Linux in the Playwright image, as CI does. The global
  dashboard's frame check waited for skeletons after the page's load event, and a slow run had loaded the panels by
  then; it now takes the loading frames from the page held in its skeleton, as the entity dashboard's does.
  `openConsole` waited only for the URL, which changes before the console's shell replaces the client's; the client's
  placeholder bell is also "Notifications, 4 new", so a journey could click it and wait for a list that never opens.
  It now waits for the console's "Internal" pill. Repeated 24 times on Linux, it no longer fails (it had, 1 in 12).
  The way back has the same race: two journeys switched to the client app and went to a page at once, which could cut
  the switch off. `switchToClient` waits for Andrew's home first. Left as it is: the workspace's loading-view check
  after a click, which could miss a very fast load but hasn't failed.

## Fix: account detail's pending figures and skeleton rows (#136)

- **Pending is made of approved payments.** The canvas's caption ("Pending = payments approved but not yet sent") and
  figures stay. They were PAY-10482 and PAY-10481, which are awaiting approval; two older Acme payments, Approved and
  not yet sent, now make them up (12,500.00 GBP and 2,100.00 EUR), dated before the dashboard's recent list so it
  doesn't change. A test checks Acme's approved payments against Vendors' pending.
  Database version 27.
- **An account counts its ledger.** `GET /entities/:id/accounts` returns `AccountListing`: the account and
  `transactions`, how many lines its ledger has, counted when asked, never stored; `ledgerOf` in `domain/banking/ledger`
  is the rule for which lines the endpoint counts. Whatever adds lines (an
  internal transfer does) must refresh the accounts list too, or the skeleton draws the old count. The transactions skeleton draws that
  many rows, up to the 25 the page shows, so Contractors' and Clients' 2 no longer arrive into a 6-row frame; an empty ledger draws one blank row as
  tall as "No transactions yet". The count is the spec's "last known count", known before the ledger comes.
- **Frame tests** (skeleton held with `?state=loading`, then content): the transactions panel on a full, a short and
  an empty ledger; every account card, by the footer staying put; Beta's Sub-accounts card. Not a short ledger's row
  in `no-shift.spec.ts`: the panel is last on the page, so its shrinking moves nothing and that check passed on the bug;
  the frame test is what catches it. The transactions panel and Beta's sub-accounts also have their skeleton rows
  checked against their content's rows; the account cards' already are, on the entity dashboard.
- **Left:** an empty-state illustration and action for the transactions panel. The canvas draws one only for a whole
  page (Payments), not this panel, so nothing is invented here.

## Fix: roles per entity type (#140)

- **Each kind of business has its own roles, and one of them completes People** (user decision). Companies, fintechs
  and funds offer Director, Owner and Signatory. Sole traders offer Proprietor and Signatory. LLPs and partnerships
  offer Partner, Owner and Signatory. People is complete once someone holds the first role in the list (a director, the
  proprietor or a partner), no more than 100% is owned, and everyone but you is verified. Before the type is chosen,
  the drawer offers a company's roles. `rolesFor` in `domain/onboarding/people` is the one table. This replaces slice
  2.5's "complete with at least one director".
- **A sole trader's Type is "Sole trader"** (user decision), a new `EntityType`. It was "Company".
- **Changing the entity type checks People and Documents again** (user decision), and drops nobody. The banner reads
  "Changing this later checks People and Documents again against the new type." (the canvas's said "resets"). A
  company's directors on what is now a sole trader leave People in progress until someone is the proprietor. The
  drawer opens a person with only the roles the business offers, so saving them drops one it no longer has, and the
  server refuses a role the business lacks (422 on roles: "Choose only the roles this business has"). Screening's mock
  PEP match goes on the first person in the lead role, not only a director.
- **A rejected application's section pages read "Read only: this application was rejected."** (user decision).
  Submitted, In review and Approved ones still say it is with compliance.
- **A hand-entered incorporation date can’t be in the future**: “Enter the date the company was incorporated, which
  can’t be in the future”. Today is allowed.

## Fix: focus, page titles and navigation (#141)

- **Focus rings:** checkboxes and select triggers take `FOCUS_RING`, like the inputs; shadcn's `outline-none` had
  beaten the global `:focus-visible` rule. The canvas's Main board now draws the checkbox's focus state.
- **Tab titles** (the user's choice): the page, then the breadcrumb's first crumb, then "Ledgerline", from the crumbs the
  shell already builds (`tabTitleOf`), so the tab and the breadcrumb can't disagree. Signed-out pages and the design
  system and the outage page ("Unavailable") name themselves; the 404 and 403 pass their own title to `AppShell`, as no
  route names them, so they read "Page not found · All entities · Ledgerline" or "· Acme Corp ·" where the address
  led. The global dashboard is "All entities · Ledgerline", an application's section "Company details · Applications
  · Ledgerline". The loading shell leaves the title alone, so it never flashes "Ledgerline" between pages; opening an
  account sets one title, not its route's fallback first.
- **Page changes are announced** (the user's choice over moving focus to the h1): one polite live region at the root
  reads `document.title` whenever it changes, so whatever sets the title is what's announced. A cold load can read it
  out once too, on top of the screen reader's own reading of the title; accepted rather than tracked.
- **Skip link** (the user's choice: hidden until focused): "Skip to content", a secondary button 12px in from the top
  start corner, over the sidebar (`.skip-link`); `main` is its target. It moves focus itself, as following the hash
  would add a history entry and Back would take two presses. On the canvas's Main board and the design-system page,
  under Buttons.
- **404 and 403** make their empty state's title the page's h1 (`PanelEmpty`'s `heading`), with no change in look.
- **Tests:** tab titles, the announcement (focus staying put) and the h1s in `src/web/routing`; the outage page's
  title in the presenter journey, as it takes the retries' 7s to show; the checkbox, select and combobox rings and the
  skip link, in both themes, in `e2e/platform/focus.spec.ts`. Checked by hand in Chrome on the production build: in
  dark, one Tab reaches the skip link, Enter lands in the page and the next Tab is its first control ("New trade");
  in light, the select's ring. Tab order doesn't depend on the theme.

## Fix: layout from 1024 to 1440px (#143)

- **Columns give way by their card's width, not the window's.** The canvas's `hide-lg` and `hide-md` hide columns
  under 1360px and 1100px windows, but no queue, dashboard or audit board uses them, and window breakpoints miss the
  widths in between: the queue's 1280 set of columns needs a 1216px window, so it would still have overflowed from
  1100 to 1216. A table's columns now hide by a container query on the table itself, at the width the columns shown
  with them need, so the order the user chose holds at every width and whatever the shell around the page.
  `DataColumn.className` carries the query to the column's header and cells.
- **What gives way, in order** (chosen by the user; the canvas doesn't say):
  - Compliance queue: Type under 1240px, then Country and Submitted under 1068px. Under 908px (a 1024px window),
    Application ID goes, Assignee shows only the avatar, and "Changed since review" reads "Changed". Screen readers
    still hear the name and the whole tag. Without the shorter tag, the name had 144px for a 172px tag.
  - Audit log: Application under 900px. My reviews: Type under 900px. Recently resubmitted: the date under 768px.
  - Account ledger: Reference under 792px, as the canvas's Transactions drops it at 1024. Its fixed columns shrank to
    their content (Date 144, Type 128, Reference 144 and truncating, Amount 176) from 180–224px each. It had
    overflowed by 28px at 1280.
- **Dashboards stack under 1280px.** The global dashboard's Role hides when its card is under 760px, what every
  column and the name's 160px need. Role was meant to show at 1440, as on the canvas, but the app's content is about
  20px narrower than the canvas's, and with Linux fonts the table overflowed its 743px card by 12px, so the user chose
  the card's width over a smaller name. Under 1280px Recent activity moves under the entities table, and the stat cards go two by two,
  so the Action required badge fits. Without Role, the content-sized table needs about 628px, which its two-thirds
  column reaches only from a 1266px window (the user first chose 1100, which left 1100–1266 overflowing). The entity
  dashboard's recent payments and trades stack under 1280px too: side by side, the "Last updated" line wraps below a
  1260px window.
- **Checked** in `e2e/layout/widths.spec.ts` at 1024, 1280 and 1440: each must-show column header and the whole
  header row are in view, the lists' rows are whole, the payee and every recent row fit. A throwaway sweep from 1024 to
  1600px in 20px steps found nothing overflowing on any of the six pages. Both themes pass, on macOS and in the Linux
  Playwright image.
- **Left:** the entities table still sizes its columns to their content rather than having fixed widths and one
  flexible column. Moving it to `DataTable` (with its expandable child rows and its collapse-to-filter) is its own
  change. Keyboard reach of the scroll areas is #142's.

## Fix: compliance evidence — liveness, ID expiry, dated documents, every person (#138)

- **A document carries the date on it** (`datedOn`), the one a reviewer judges "under 3 months old" by (user
  decision). The mock never sees a file's contents, so it "reads" the date as two weeks before the upload: a new upload
  is always in date. The server sets it when a file is first saved; one already saved keeps its date, and a date a
  client sends is ignored. Seeds carry their own: Kappa's proof of address is dated 02/09/26 (canvas CmpDocs) and
  Lambda Pay's 28/08/26, the one Nadia asked to be replaced. Seeded document dates move with the seed's day, as
  timestamps do, so their age reads as on the boards. The row reads "1.1 MB · uploaded 18/11/26 · dated 02/09/26", the
  viewer "Uploaded 18/11/26 · 1.1 MB · dated 02/09/26". Database version 28.
- **The viewer has no page count or pager** (user decision): the mock keeps no file contents, so there is one
  placeholder page, and the board's "· 2 pages" and "1 / 2" are left out.
- **A finished ID check records its liveness score and the document's expiry** (`liveness`, `documentExpiresOn`, on
  each person and on your own Identity), fixed per outcome (user decision): a pass is 0.97 and expires 14/03/2031, a
  fail is 0.41 with no expiry. A new link or a resubmission clears them; a check still running has neither. Andrew's,
  Kenji's and Daniel's seeded checks passed with those findings.
- **ID results show every person on the application**, one card each, in People's order. The sheet's sub is the name
  for one person ("Andrew Mensah", as on the board) and "2 people" for more. A card shows the result, then liveness and
  expiry once the check has them. "Document" shows only on the applicant's own card: the others verify by link, and the
  demo doesn't know which document they showed. The People row reads "Passed · Passport · liveness 0.97".
- **The evidence sheet flags from its footer** (user decision, canvas CmpEvidence and CmpFlag): "Flag Registered
  address" (the first answer that doesn't match the register) and "Flag this document" close the sheet and open that
  row's own flag, so there is one way to flag. The page holds which field's flag is open. The flag opens once the sheet
  has finished closing: closing hands focus back to the sheet's trigger, which would shut a flag opened sooner. Neither
  shows on a case the reviewer can't check.

## Fix: seed data — account currencies, other entities' ledgers, internal transfers (#137)

- **Acme's Contractors and Clients hold the spec's currencies** (user decision; the canvas gives only their counts, 6
  and 7): Contractors GBP, EUR, USD, AUD, CAD, JPY and Clients GBP, EUR, USD, SGD, HKD, AED, CNY, so slice 5.7 has AED
  and CNY balances for its purpose codes. Their pounds are set again so each estimate, and Acme's total of
  4,103,571.70 GBP, still come out to the penny: the total rounds once over every balance, so AUD is 58,000.00 to keep
  it from landing a penny over.
- **Acme's trades are the canvas's Trades board** (user decision): TRD-5512 to TRD-5521, 2 Pending and 8 Settled, with
  its pairs (GBP/USD, GBP/EUR, USD/JPY, EUR/CHF, GBP/SEK, GBP/NOK, EUR/GBP, GBP/AED, GBP/CNY, USD/CAD), rates and booking
  times, not the spec's pairs. The five the dashboard shows are unchanged, but their ids now match the board (the
  USD/JPY trade is TRD-5519, not TRD-5518). Slice 7.3's table has all 10.
- **Vendors' ledger has the Transactions board's trade lines**: TRD-5521's buy line (+63,580.00 USD) beside its sell
  line, and both lines of TRD-5517 and TRD-5515. Account detail lists the account's whole ledger, so Vendors shows 11
  rows, where the AccountDetail board draws 6.
- **Money between Beta and its sub-account Gamma moves as internal transfers, not payments** (user decision, the spec's
  rule over the canvas's Beta row): PAY-20116 and PAY-20207 are gone, and each is two Internal transfer lines, out of
  one entity's account and into the other's ("Transfer to Gamma Services" −40,000.00 GBP and "Transfer from Beta
  Industries" +40,000.00 GBP). Beta's recent payments lose the canvas's Gamma Services row.
- **Beta, Gamma, Epsilon, Zeta and Delta each have 8 to 10 ledger lines** (user decision; the spec names the first
  four, and Delta's are its read-only history): their sent and completed payments, both lines of a settled trade or
  two, a fee, and Gamma's 42,000.00 EUR that Recent activity says it received. Every line is in a currency its account
  holds, which a test checks, so a seeded trade whose currencies its entity doesn't hold (Epsilon's USD/JPY) has no
  lines. Eta and Iota have no payments or trades, and stay empty.
- **Beta, Gamma, Epsilon and Zeta have 5 payments and 5 trades each** (spec: seed data). With the two transfers gone,
  Beta and Gamma get one older payment each (Harrow Steel Ltd, Calder Legal LLP), so Beta's recent payments still show
  5 rows. Gamma and Zeta, which the canvas doesn't draw, get three older trades each in currencies they hold. The
  canvas's own trades for Beta (GBP/CHF), Delta (GBP/USD, USD/GBP) and Epsilon (Acme's five, as the board reuses them)
  stay as drawn, though those entities hold no CHF, USD, SEK or JPY; those trades have no ledger lines.
- **TRD-5521 is booked at 07:58 and its ledger lines are at 08:05**, as the Trades and Transactions boards have them:
  the lines are when it settled, which Recent activity also says.
- **The virtual IBAN path is `POST /entities/:id/virtual-iban-requests`** in the contract and the spec alike; the
  audit's "virtual-accounts" isn't in either.
- **Stored data changed** (seed only), so the database version is now 29 and an older one is seeded again.

## Fix: live counts on the console's Applications badge and the client's bell (#139)

- **The console's Applications badge counts the queue's unassigned cases**, the same rule as the queue's Unassigned tab
  (`isUnassigned`), so a claim or an assignment brings it down at once. The console's shell watches the queue, as the
  client's shell watches the entity list, and the sidebar reads it. The Sub-account requests badge counts the
  requests in review the same way (slice 4.9).
- **The client's bell counts what waits for your approval until notifications arrive (6.4)**, from the entity list, as
  the banner, the Approvals badge and the switcher do: in the open entity it is that entity's count, and on the All
  entities level the sum across every entity, applications aside (user decision; an inactive one counts what its
  payments hold, 0 in the seed). Andrew sees 4 on both levels, as on the canvas
  (Topbar, ShellBell); a Viewer, Theta, Delta and Sam see a bare bell. This replaces slice 4.1's static 4.
- **Neither count shows until it is known** (user decision): the badge and the bell's count appear in their reserved
  places once the queue or the entity list is in the cache, as the Approvals badge already did, so nothing shifts and
  no count shows that the page then contradicts. On a cold load the bell reads "Notifications".

## Fix: names, contrast, scroll areas and landmarks (#142)

- **A control's name starts with the words it shows** (WCAG 2.5.3 Label in Name, user decisions). Copy buttons are
  "GB29 LDGR…7890 12, copy Vendors IBAN": the value first, then what it copies. The avatar button is "Andrew Mensah,
  account menu": it shows only his initial. The sidebar's entity card is "Acme Corp, Administrator, switch entity",
  and its tile's initial is drawn in CSS (`content: attr(data-initial)`), as decoration, so the card's label text is
  its name and caption alone; a whitespace between the two lines keeps them two words. axe found the card; the issue
  hadn't listed it.
- **Contrast on tints, on the tokens** (user decisions). The console's Compliance tag (warning text, 4.35:1 on the
  shell's frame) gets a `brass-tint` fill: 4.70:1, tint plus text. Muted text on a flagged or changed row's tint is
  `neutral` instead of `ink-muted`: "Message to the client" was 4.05:1 in light, an unselected Verify 4.46:1 in dark
  (and 3.93:1 in light). No token changed, so the canvas's tokens stand; its `ledgerline.css` has the tag's fill, and
  the CmpWorkspace board the `--neu` rule on its rows' tints.
- **A scroll area the keyboard can reach**: every shared `Table` draws its own scroll area, not shadcn's, as a
  focusable region named apart from its card ("Balances table", "Audit log table"), and the console overview's lists
  likewise ("My reviews list"). Named as the card is, axe reports two landmarks of the same name. `Table` takes a
  `label` for both. The account's transaction skeleton is `inert`, so its empty scroll area is no tab stop. Since
  #143 the tables fit at 1024px; they scroll from 200% zoom, where axe now checks them.
  Every table's scroll area is a Tab stop even when it has nothing to scroll, as the entities table's already was:
  whether it scrolls changes with the window and zoom, and a stop that comes and goes would move focus order.
- **Landmarks:** the sign-in brand panel is the page's `<header>` (banner); a page's sticky action bar, drawn outside
  `main`, is a "Page actions" section.
- **Reduced motion:** a busy button's spinner stands still (`motion-safe:animate-spin`). The toaster's own loading icon
  went: nothing shows a loading toast, and sonner's own loader already stops under reduced motion (its stylesheet's
  `prefers-reduced-motion` rule; checked by reading it, as no page shows one).
- **Focus in overlays, checked by keyboard in Chrome** (open, Tab and Shift+Tab 20 times each, Escape): the Demo
  controls sheet, Request virtual IBAN, Add person drawer, sidebar sheet (800px), evidence sheet, Request more
  information, Reject, screening hit sheet, the leave dialog and the account and person menus keep focus inside and
  give it back to what opened them. Two didn't, both fixed: the Flag popover let Tab walk onto the rows it covers (now
  `modal="trap-focus"`, Cancel its close part); the "Remove …?" alert dropped focus to the page on Escape once tabbed
  into, as it unmounted before it could hand focus back (now always mounted, opened by `open`). Approve and Submit
  application weren't reached (disabled on the seeded cases); they are the same dialog and alert components.
- **Checked** by `e2e/platform/axe.spec.ts`: axe (WCAG 2.0–2.2 A/AA, best practice and Label in Name, contrast on) on
  sign-in, the entity dashboard, accounts, an account, applications, an onboarding section, the console overview, a
  case with flags, a resubmission, its notes and the audit log, in both themes at 1280px and 640px (200% zoom).
  Reverting the fixes fails it with each finding.
- **Not checked:** screen readers, and 400% zoom (320px), below the widths the app is built for.

## Fix: what the audience sees first (#148)

- **No slice numbers in the app** (user decision, over the spec's "a tooltip naming it"). Tooltips say what is coming
  ("Statements are coming soon."), and a page not built yet says "Coming soon". The delivery plan keeps which
  slice builds what.
- **The console has no Screening page** (user decision, over the spec and the canvas's sidebar). Screening happens inside
  each case, and no board draws a page across cases. The old address is a 404.
- **Staff who open `/` land in the console.** The 403 and 404 pages lead home too: "Back to dashboard" for clients,
  "Back to overview" for staff.
- **The sign-in pages carry the footer line** (user decision, over their boards, which now have it).
- **"Resend" on an application's card sends the link**, as the People section does. It had stayed disabled after slice
  2.5 shipped. The page asks again every 3 seconds while a link is out, as People does, so the card shows the check
  finishing.
- **A demo control that fails says so** in a toast and keeps the old choice: role, time speed, ID checks, Backend health
  and Reset demo data.

## Fix: dashboards and links (#148)

- **The dashboard's stat-card filter and the Accounts search live in the address** (`?filter=live`, `?q=contr`), as the
  console's queue does. A change replaces the address, so Back leaves the page, and the page doesn't scroll. The
  search field keeps its own text, or the caret would jump to the end when a letter is typed mid-word; the console's
  queue and audit log searches had that bug and share the fix. The sidebar and the switcher ignore a page's filters when they mark where you are.
- **A sub-account names its parent** under its title, "Sub-account of Beta Industries", linked to it (user decision; the
  board had no sub-account, and now has Gamma).
- **Theta's empty cards have the board's two drawings**, a payment slip and two currencies. "No entities yet" offers
  "New entity". "No activity yet" has no action: nothing you do there starts activity.
  "No transactions yet" stays plain, as decided with the account page.
- **"Your entities" stays a hand-written table** (user decision, over the spec's "TanStack Table for every data table").
  Our `DataTable` has fixed columns and, until slice 5.1, had no expandable rows; this one's parents expand and its
  columns fit their content.
- **Applications in review don't poll** (user decision, over the spec). Each tab held its own copy of the mock database
  then, so nothing another tab did would show. Tabs share it since "Saves say which answers they have seen"; still no
  polling.

## Fix: compliance sheets in the address

- **The case workspace's side sheets live in the address,** as the spec asks of side sheets, in one `sheet` parameter
  beside `section`: `?section=company&sheet=companies-house`, `identity-results`, `proof-of-address`, or a screening
  hit's id. One parameter, because only one sheet is open at a time. A sheet the section or the case doesn't have opens
  nothing.
- **Opening a sheet replaces the address** (user decision), as filters and tabs do, so Back leaves the section rather
  than closing the sheet. The payment sheet follows the same rule.
- **Each screening hit has its own sheet,** so a link can open any of them; the panel's one button still opens the first
  hit left to resolve, and takes focus when any of them closes.

## Fix: the person drawer in the address

- **The People section's drawer lives in the address,** as side sheets do: `?person=<id>` for someone on the
  application, `?person=new` for "Add person". It replaces the address, so Back leaves the section. An id that isn't on
  the application opens nothing, nor does any link once the application can't be changed.
- **Only an id shows, never a name.** The seeded people on Andrew's applications had their first names as ids; they now
  have random ones (`src/server/seeds/person-ids.ts`), like a person added in the app. Mock database version 30.
- **Closing gives focus to the person's "More" button, or to "Add person",** also when a link opened the drawer.
- **What is typed in the drawer isn't kept** by a reload or Back, as before: only who it is open for is in the address.
- **A case's address with an unknown `section` opens its first section,** where it used to fail the page.

## Desktop only (#144)

- **Ledgerline is built for windows 1024px wide and up** (user decision). Phone layouts stay out of scope, as the spec
  says: the audit's overflows at 390px on the sign-in pages, and the clipped dashboard and application cards, aren't fixed.
- **WCAG 2.2 AA is the target at those widths, without 1.4.10 Reflow,** which asks for a 320px-wide layout. A 1280px
  window at 400% zoom is that wide too, so this leaves out people who zoom that far, not only phones. 200% zoom stays
  in the target.
- **Below 1024px the sidebar is a sheet** the top bar opens, not the collapsed rail.

## Fix: live activity (#164)

- **An application's activity is recorded where its status is stored.** `storeApplication` compares the application before
  and after each change, and `src/domain/onboarding/activity.ts` says what the change reads as, if anything. No handler
  has to remember it, and the first of two approvals adds nothing, as the status doesn't change.
- **A line says only what the client's own application shows:** never the risk, screening, notes, reviewer or reason for
  a rejection. A reviewer taking a case adds no line, as #164 doesn't list it, though the seed has the
  canvas's "Kappa Logistics went into compliance review" for one.
- **Going live adds its line when the accounts open,** timed then, whichever request the backend's clock is noticed by.
- **The wording:** "Compliance asked Kappa Logistics for 2 more items" is the canvas's (GlobalDash). The canvas has none for
  the others, so these are a user decision: "… was submitted to compliance", "… was resubmitted to compliance",
  "Compliance approved …", "Compliance rejected …" and "… is live", the last as its OnbApproved board's title.
- **The dashboard fetches its activity each time it opens,** and asks for its entities every second only while one is
  Approved, the few seconds until it goes live. Nothing else changes there by itself, so nothing else polls.
  A new line is read out to screen readers.
- **Payments and trades** add theirs when their slices ship. The stored shape is the same, so the mock database keeps its
  version.

## Fix: the design-system page's missing components (#165)

- **The page shows the form controls, account cards, tables and overlays,** in the order of canvas board 0. States a
  control really has are shown, and no others: the canvas's mixed checkbox, switch, date picker and selected or dimmed
  rows wait for the slices that need them. The combobox, phone field, multi-pick, menus, popover and
  progress bar aren't on it: the issue didn't ask for them.
- **The preview account card** came with preview mode (slice 4.6).
- **Focus states are forced with `data-demo-focus`,** which our `focus-visible` variant now matches, as `hover` already
  matched `data-demo-hover`.
- **The account cards are written out, not fetched,** since the page opens signed out. A test holds them to the seed.
- **Showing every state exposed seven bugs in the shared components,** fixed with it: disabled checkboxes, radios and
  choice chips are dimmed; a read-only textarea looks like a read-only text field; a tab and its panel show the standard focus ring; a field's label stays
  ink when its answer is wrong, as on the canvas; and the dark danger fill is `#D43E34`, not `#D9443A`, so white text on
  it reaches 4.5:1.

## Fix: staff on client addresses

- **One shell per side, chosen in one place.** `AppShell` draws the console for compliance staff and the client app for
  clients, from the side (`me.kind`) the root puts in the route context, which the 403 check reads too.
- **Settings, Help & Support and Legal are both sides' pages** (`routes/_shared`): staff get them in the console, and the
  staff account menu now has Settings, which it hid while the console had no such page (user decision).
- **Every other client address is a 403 for staff, in the console** (user decision): applications, onboarding and
  entities, whether or not the id exists, as clients get on console addresses. `/` still opens the console. The 403 tells
  staff the page is for clients. `onlyFor` checks both ways before any loader runs, so no data is asked for.
- **A 404 is in the console too**, a case that doesn't exist included; both had been in the client's shell.
- **The last side signed in is remembered** (`ledgerline-side` in localStorage, user decision), so a refresh draws the
  right shell before the session is known. It picks the loading shell only; the session decides access. With nothing
  remembered, the address decides, as before. With both sides open in two tabs, a refresh can draw the other tab's
  side for a moment; accepted.
- **`POST /applications` answers 403 for staff** (user decision). It took anyone signed in, so staff could have started a
  client application of their own. Every read was already limited to the signed-in user's own data.

## Fix: dead code and unused dependencies (#147)

- **The optimistic-writes collection stayed, unused, for slice 4.5** (user decision), which is its first screen and
  reshaped it (see Slice 4.5).
- **`VIEW_BANKING` and `MANAGE_USERS` stay exported** (user decision). Only tests use them yet, but they are two rows of the
  spec's permissions table, which the access test checks whole.
- **`cn` is a real dependency,** though the audit listed it as unused: `src/web/lib/utils.ts` builds our class merger from
  `cn/config`. The alias covers only a bare `cn`, which shadcn's files import, and sends it to ours.
- **`shadcn`, `tailwindcss`, `tw-animate-css` and `@tailwindcss/vite` are devDependencies:** only the build reads them,
  for `index.css`.
- **Handlers get the signed-in user from their guard** (`withUser`, `withStaff`, `withApplication`, `withEditable`), so
  none reads the session again or checks for a user the guard already let through.
- **Production code has no test-only hooks.** Tests replace `server/latency.ts` so the mock answers at once, pin
  `Math.random` itself, and refresh the page with `refreshPage`, which starts the mock backend again from localStorage.
- **Sign-in and sign-up keep an `errorMessage` each.** They share a name, not a rule: each has its own status and words.

## Fix: house rules and boundary checks (#145)

Decided 26/12/26:

- **The stored database is checked against a schema when the app loads** (`src/server/store/db.ts`), built from the
  contract's schemas and the domain's own records, whose types come from the same schemas. One of this version that
  breaks it is seeded again and the reason goes to the console (user decision): the presenter starts signed out on
  fresh demo data, as with an older or corrupt one, and no message shows on screen. Missing top-level fields are still
  filled in from the seed. Fields no schema declares are dropped: a case's earlier copy loses whose it was, which
  nothing reads.
- **Loading panels are named.** The queue's panel is named after its tab ("All in review") and an account's card by its
  place ("Account 1 of 3", "Account request 1 of 1"), since its account isn't known until it loads. The name stays once loaded, around
  the card's own ("Vendors"), and under a search it counts the cards found.
- **Toasts and form state go through our own files:** `toast` from `src/web/lib/toast.ts`, with an interface of our own,
  and `useStore` from `src/web/components/form-context.ts`. Lint refuses `sonner` and `@tanstack/react-form` anywhere
  else in `src/web` but the wrappers and tests.
- **Lint refuses type assertions (`as X`) and non-null `!`,** tests included; stock shadcn files are left as shipped.
  `pnpm lint` fails on any warning.
- **`as const` and simple derived types stay** (`keyof typeof`, `Omit`, `Partial`, `ReturnType`; user decision). They
  hide no errors, and writing them out would list names such as the statuses twice.
- **Values the canvas repeats are tokens** (`src/web/styles/tokens.css`): `text-compact` (12.5px), `text-tag` (11.5px),
  `rounded-control` (7px), `rounded-bar` (3px) and `tracking-title` (−0.01em); 10px and 12px corners use `rounded-lg`
  and `rounded-card`. Grid columns, column widths, breakpoints, state selectors and one-off sizes stay as they are
  (user decision), as do values that repeat only within one pattern, such as the segmented control's 9px track and
  its raised option's shadow. A new text size, corner, shadow or spacing name also goes in `cn`'s list
  (`src/web/lib/utils.ts`), or a stock class it should replace stays beside it. That had held three card skeletons in
  onboarding (the overview's and Verify your identity's) at 8px corners; they now have their cards' 12px.
- **The ID card and portrait drawings keep the same colours in both themes** (user decision), as on the canvas: they
  picture real things. The camera's view is always in the dark theme's colours, through a `dark` class of its own.

## Fix: client changes reviewers weren't told about

- **A resubmission reports a change to any answer.** Country, SIC code, trading address, currencies, payment purposes and
  home address used to come back as "nothing changed", and an old Verified check stood. A person the client removes is
  still not reported: they have no row left to mark.
- **Each of the answers without a row gets one,** where the canvas has none: Company details has 10 rows (canvas 7),
  Business profile 8 (6) and a person 5 (4). A reviewer can't verify what they can't see.
- **One list of fields per section,** in `compliance/field-names`: what is checked, in which order, and its name. It is
  keyed by the contract's answers, so a new answer fails the typecheck until it has a field or is left out by name.

## Fix: focus lost when the page changes

- **Focus moves only when it is lost.** #141's choice stands: page changes are announced, and focus stays on the link
  followed, as in the sidebar. But a link, menu item or button that goes with its page took focus with it, leaving it on
  `<body>`: dashboard links, account cards, breadcrumbs, New payment and account menu items, the entity switcher, Back,
  sign-in and "Save and continue". Focus now goes to the new page's `main`, the skip link's target, so the next Tab is
  the page's first control. `main` draws no ring, for keyboard or mouse, as with the skip link.
- **Once, at the root** (`shell/use-rescue-lost-focus`), when the router has drawn the new page, or the old one again
  after Back during a slow load. It does nothing on a first load (the skip link stays the first Tab stop), when only the
  search changes (`?filter=`, `?q=`, `?details=`), or when something still has focus: a sidebar link, or the narrow
  window's menu button. A page's `main` needs `id="content"` and `tabIndex={-1}` to take it; the shell's, the signed-out
  pages' and the design system's have them.
- **Not the outage page:** it replaces the root, and the hook with it. Its alert is still read out.
- **Tests:** in `src/web/routing`, for a link, a menu item, a signed-out page, Back during a slow load, a first load and
  a search-only change; #141's test covers the sidebar link. Checked in Chromium on the production build, by mouse and
  keyboard, at 1440px and with the sheet at 800px, and with slice 4.5's transfer dialog. Not checked with a screen
  reader.

## Fix: opening an entity from the dashboard showed the outage page

- **The starting shell answers `Can` for the page it draws,** from the cached entity. The dashboard's loading view draws
  its real header once the entity is known, actions included, but only the entity's layout gave them an entity to ask
  about, so opening one from the global dashboard threw, and the root's error page showed until its summary arrived.
- **It has its own `CachedEntityAccess`,** as `EntityAccess` watches the entities and this shell reads no query a loader
  waits on. `Can` with no entity above it still throws: that is a bug to hear about. No other page's loading view uses
  `Can`.
- **The header's actions work before the page arrives,** so New payment opened in that moment closes when the page
  draws, as the shell's tooltips already do.

## Fix: readability

- **One subject per file, one folder per screen.** Files that held several unrelated components are split, and a
  feature's files are grouped by the screen or task they serve (`entity/transfer`, `compliance/decision`,
  `onboarding/people`).
- **Folders in a feature go one level deep,** because lint lets a feature's file import only from its own folder or one
  above. So onboarding's sections are folders beside `sections/`, which keeps what they share (the frame, the form and
  save hooks, the shared fields), not folders inside it. What several of a feature's folders use is at its top.
- **What a reviewer does to a case is in `server/cases`,** since handler files can't import each other: `case-file` finds,
  stores and answers with a case, `review` and `decision` change it. `handlers/compliance.ts` holds only the routes.
- **Styles are one file per area** (`src/web/styles`), imported by `index.css`.
- **Tests split with the code they cover.** A helper that several test files use is in `src/test`, where lint's
  components-only rule is off: it serves fast refresh, which tests don't use.
- **Two routing tests wait for the page before they click.** They took a link from the starting shell, which is replaced
  as the page loads, and passed only because an earlier test in the same file had loaded that page.
- **Pure move:** no behaviour changed. The same 1,279 tests pass, and the built CSS rules and `openapi.json` say the same.

## Fix: CI

- **Why:** a refactor that changed no behaviour turned CI red. Some tests passed only after an earlier one in the same
  file had run, or only on a fast machine.
- **Unit tests run in a random order** (`vite.config.ts`), so a test that needs another fails where it's written, not in
  the change that moves it. A run prints its seed, and `pnpm test --sequence.seed=<seed>` repeats the order. The first
  tries found five such tests.
- **The cleanup every test needs is in `src/test/setup.ts`:** the page, the toasts, the clock and what the browser would
  remember. A file puts back only what it alone changes.
- **Whole-app tests load every page's code before they start** (`src/test/start-app.tsx`). The first test to open a page
  used to wait for it, and ran out of time on a slow machine.
- **Component tests wait up to 3s,** not Testing Library's 1s, and a test may take 15s, not 5s. Only a failing test takes
  that long.
- **CI's checks run side by side** (static, unit on two machines and e2e on three), and each static check runs
  whatever the one before it found, so a run shows every failure. The deploy waits for them all. E2E tests are shared
  out test by test (`fullyParallel`).
- **A failed e2e test keeps its trace,** which CI uploads for 7 days.
- **No automatic retries:** they would turn a flaky test green and hide why.

## Faster tests, easier to reuse

- **Tests don't sit through the waits that are there for people.** React keeps content back for 300ms after it shows a
  loading view, and so do our panels and routes, so nothing flickers. A page test spent most of its time in that wait:
  without it, the unit tests' own time roughly halves. React's is removed in `src/test/unthrottled-react.ts` and ours
  (`MIN_PENDING_MS`) in `src/test/setup.ts`; the panel's own tests keep it. The browser tests run the real thing.
- **A test that needs a request to fail keeps it failing until it has seen the error,** then puts the server back. The
  ledger page asks again by itself if the failure comes before the page is up, so failing only once was a race.
- **`API_WAIT=40 pnpm test` finds tests that read a page before its data is in.** Without the 300ms, such a test fails
  only now and then, as `main` did after #199; with every answer 40ms late, most of them fail every time. Run it when adding or
  converting page tests.
- **`renderApp` gives each test its `user` and the app's toasts,** and `tableRows` reads a table by its column headings,
  so moving a column changes no test.
- **E2E uses every core of CI's machines,** where Playwright's default is half, and CI downloads only the headless
  browser it runs.
- **An e2e test may take 60s, not 30s.** With every core busy, the longest journeys come close to 30s, and one ran out of
  time on `main` after #201 with nothing wrong in the app.

## Preview mode (slice 4.6)

- **Which entities have one:** Draft, Submitted, In review and More information needed (`isInPreview`). A rejected
  application, or an approved one not yet live, has no banking pages: its address is a 404.
- **Every action is disabled, not hidden,** with "Available once Mu Trading is live". `access` answers this for every
  permission but viewing, exporting included, so buttons and the API's 403 give the same reason.
- **One sample set for everyone,** as the EntityMu and EntityKappa boards share theirs. It is fixed seed data, never
  stored in the mock database, so its version doesn't change. The contract's sample shapes have no field for a bank
  detail or a date.
- **Muted by colour, not opacity.** The boards fade sample cards to .72, which takes their secondary text under the
  4.5:1 contrast AA asks for. Sample text is in the muted ink instead.
- **The application card** says what's next in general words ("Next: People. Your progress is saved as you go."), not
  the board's one written for Ben Adeyemi. The boards show Draft and In review; More information needed says how many
  requests are open, and Submitted reads like In review but with "In onboarding" in the subtitle.
- **The total isn't tagged or muted,** and the collapsed sidebar has no locks: both as the boards draw them.
- **A cold refresh draws the usual dashboard's skeletons first,** with no banner, until the entity list says it's a
  preview: the same accepted move as Acme's approvals banner. The accounts, payments and trades requests start before
  that is known too; an application has none, so they come back empty and nothing shows them.
- **It is a panel of its own,** so an onboarding outage stays inside it and the sample data still shows.
- **The Accounts page has a preview** although no board draws it: the same cards, findable by name. Sample accounts have
  no page of their own. So do Transactions (slice 4.7) and Payments (5.1). The other banking pages start with the banner over "Coming soon" until their slices.

## Transactions (slice 4.7)

- **Every filter shows in one row:** search, account, currency, type and dates, then Clear. The boards had some of them
  as chips and the rest behind a Filters button; one row needs no second place to look. A filter in use is tinted and
  stays a menu, with no ×, so focus never goes with it. The canvas is updated to match.
- **Any date by default,** not the board's "December 2026", so the count is the whole ledger's.
- **The view is in the address:** filters, page and the open line, so a view can be shared. A value a link gets wrong is
  dropped, never an error page.
- **The running balance is worked back from the account's balance today** over its whole ledger in that currency, so
  another filter hides lines without changing the figures. The figures follow the seed's balances, not the board's, as on
  the account page. The API works it out for every line (`balanceAfter`), so it and the lines come from one answer. Vendors has 12 GBP lines: the board leaves out the SWIFT fee it draws on the other board.
- **The type is "Payment in"** where the board says "Inbound payment" for Corvo: it is the spec's name for the type. The
  side sheet keeps the board's title.
- **TRD-5519 and TRD-5516 have no lines,** though settled: the ledger has the trades the Transactions board draws, and
  its 30 lines. No account holds TRD-5516's NOK either.
- **Left out of the side sheet:** "This matches invoice INV-0039", which waits for invoices (Milestone 8), and "Download
  advice", which no slice plans.
- **Export CSV saves every line the filters leave,** not only the page shown, with times in ISO and amounts as plain
  numbers, and the running balance when it shows.
- **A filtered link waited for the ledger** before drawing its rows, so nothing shifted. Superseded by "Paged tables keep
  their size": nothing shifts now, so it no longer waits.
- **Descriptions wrap at 1024px** where the board's fit: the fixed columns keep their width, and nothing is cut short. There
  the skeleton's one-line rows are shorter than the wrapped ones; nothing below them moves in view.
- **Simulate inbound payment** (Demo controls) shows on an entity with a live account to pay into. The payer's bank
  details are made up from the currency. It skips the client's permissions, as no client is acting, and adds no activity.

## Statements (slice 4.8)

- **The dialog is the AccountStatement board's,** which has more than the spec's month and format: the account, opening on
  the page's own, and "All 5 currencies in one statement". Unticked, a Currency field appears under it, which the
  board doesn't draw; an account with one currency has neither.
- **PDF is chosen first, as on the board,** and prints the statement through the browser's print dialog, where "Save as
  PDF" is one of the printers. The app draws no PDF itself.
- **No board draws the printed statement,** so it follows NewInvoice's A4 page: the logo and "Statement" at the top, the
  account's holder and bank details, a table for each currency between its opening and closing balances, and the bank's
  address at the foot. It also has the day it was issued, and the app's "All data is fictional." line. It has the CSV's lines without their type, status and time.
- **White paper keeps the light theme's colours in both themes** (`.white-paper`), and the sheet's margins are white in dark
  too, when the browser prints backgrounds.
- **The tab takes the statement's name while it prints,** e.g. `statement-vendors-2026-11`, as browsers name a saved PDF after
  it. The dialog closes first, and the page comes back when the print dialog does.
- **Months run back from this one to the account's first transaction,** in UK time. Nothing says when an account opened
  or what it held before its ledger starts. It opens on the last full month, as on the board, or on this month when the
  account has no other: Vendors' ledger starts in December on the seed's day, so it opens there, not on "November 2026".
- **This month can be downloaded before it ends:** the list says "(so far)" and the file's name ends in "so-far", so it
  isn't taken for a whole month.
- **A month with no transactions still has a statement,** as a bank's does: each currency opens and closes on the same
  balance. The line under Month says so before the download, and counts the transactions otherwise.
- **Pending payments aren't in a statement.** They have no line in the ledger until they are sent, so this month closes on
  Available, not on the Balances table's Total. A transfer still saving isn't in it either.
- **The CSV has Export CSV's columns with the running balance,** grouped by currency and the oldest line first, between an
  "Opening balance" and a "Closing balance" row. Those two have no time or amount, so summing Amount gives the month's
  movement. Times are UTC, as in Export CSV, while the month is the UK's: in summer, a line in the first hour of a month
  reads as the day before.
- **The CSV file is `statement-<account>-<month>.csv`,** e.g. `statement-vendors-2026-11.csv`, with the currency after the
  month when only one of several was asked for.
- **The API makes the statements** (user decision), where the page used to work them out from the whole ledger.
  `GET /entities/:id/accounts/:accountId/statements` lists the months, this one not `complete`; `…/statements/2026-12` answers
  each currency's opening balance, lines and closing balance. A month without one is a 404. Balances and lines
  come from one answer, so they can't disagree, and the dialog's "Updating the balances…" is gone.
- **A statement's lines leave out who paid in:** nothing printed or saved shows a payer's IBAN or bank.
- **A statement isn't paged.** It is one month of one account, and a page of one would have no closing balance. Nor is the
  list of months, which grows by one short row a month.
- **The dialog keeps its form while it gets another month or account,** with Download disabled and "Getting the statement…"
  under Month. If that fails, Retry opens the form afresh, on the page's own account.
- **A statement from before a transfer is never offered.** Download waits while a newer one is fetched, and if that fails the
  dialog shows the error, not the old figures.
- **A chosen radio card's description is `neutral`,** not `ink-muted`, which was 4.38:1 on its tint in a dark dialog.

## New sub-account (slice 4.9)

- **A request is its own record, not an entity,** until compliance approves it, as a virtual IBAN request is. The
  switcher, the stat cards, transfers and the entity pages therefore never meet a sub-account with no accounts.
- **`GET /sub-account-requests` lists them across the user's entities,** in one call, since the dashboard draws them
  under several parents at once. Asking is `POST /sub-account-requests`, with the parent as `entityId` in
  the body, so a request is made where it is listed. It was first built as `POST /entities/:id/sub-accounts`, which
  lists the sub-accounts that are open, and moved on 01/01/27 (user decision).
- **Acme Europe and Beta Payroll are the two seeded requests,** as on the console's board. Its purposes are free text
  ("Monthly salaries, kept apart from trading"), but the dialog's board offers a list, so they are Subsidiary and
  Payroll from that list (user decision).
- **A sub-account can't have sub-accounts of its own.** The API answers 422: the tables and the switcher draw one level.
- **A request is a Pending or Rejected row under its parent in Your entities,** on the tinted sub-row, with no link and no role: it
  has no page, and nobody has a role in it yet. "(1 child account)" and the stat cards still count entities only, so a
  stat card's filter leaves requests out. A parent with only a request can be collapsed too (canvas GlobalDash updated).
- **"New sub-account" is disabled with a reason when there is no parent to offer:** "You need to be an Administrator of a
  live entity." The dialog opens with no purpose chosen, nor a parent when there are several, so
  neither is sent by accident.
- **If only the requests fail to load, the whole table says so, with Retry.** Showing the entities without them would
  make a request just sent look lost, and be sent again.
- **Dialogs are never taller than the window.** Their height was capped at 820px only, so at 200% zoom a tall one ran off
  both ends and its buttons couldn't be reached.
- **An entity's Sub-accounts card lists its requests too,** after the live ones: a row with its status, its purpose and the
  day it was asked for, opening nothing (canvas EntityDash updated). Its "New sub-account" opens the same dialog with
  the entity already chosen, as any single possible parent is.
- **The card still needs a sub-account to appear.** Acme, with only a request, has no card; that request shows on the
  global dashboard.
- **The entity's summary counts the requests its card lists,** as it does virtual IBANs', so the card's skeleton has a
  row for each and nothing moves when they load, bar a long reason (below).
- **Compliance has one list of requests, `GET /compliance/requests`,** with both kinds in it, newest first, each marked
  Sub-account or Virtual IBAN. Decided ones stay in it, as the board has a Status column. `POST …/:id/approve` and
  `…/:id/reject` decide either kind.
- **Anyone on the compliance team may decide a request, once.** Nobody claims it first, as they do a case: the board has
  no reviewer on it.
- **Approving opens the account at once,** with no wait as when an application goes live. A sub-account gets one empty
  "Main account" in the currency asked for, and its requester administers it. A virtual IBAN becomes an account of the
  entity's, under the beneficiary name its other accounts have.
- **A decision is a line in the parent's Recent activity,** "Sub-account Beta Payroll is now active" or "Compliance
  rejected the sub-account Beta Payroll", and an entry in the audit log under the parent's name. The entry has no
  application, so it is in no case's own log.
- **A rejected request stays where it was asked for, with compliance's reason in full** (spec: "stays as Rejected"): a
  second line under its row in Your entities, in its row on the entity's card, and on its card on the Accounts page.
  An approved one leaves the lists, as the account it opened is there instead. The client can't dismiss a rejected one;
  the spec has no way to. The boards show no rejected request, so its look is ours.
- **"N requests in review" on the Accounts page leaves rejected ones out,** so the summary has that count
  (`ibanRequestsInReview`) beside the number of cards.
- **A long reason can move the entity's page as it loads.** Two lines fit the row the skeleton draws. A longer one makes
  the row taller, as nothing knows its length before it arrives. Your entities also grows by a
  line for each rejected request, as it does by a row for each new one: its skeleton draws a fresh demo's rows.
- **The requests page's tabs count what is still in review,** as the sidebar's badge does. Decided requests stay in the
  table, newest first with the rest, with their status and no buttons.
- **Approve acts at once, with no dialog,** as the board has it; its line under the table says what it does. Rejecting
  asks for the reason in a card under the table. One card at a time: another row's Reject… or the other tab starts afresh.
- **After a decision, the keyboard goes to the tab's panel,** as the button it was on is gone; Cancel returns it to
  Reject…. It stays put if the reviewer has already moved on to another request.
- **In a narrower card Requester goes first (under 1088px), then Requested (under 940px)** and the other columns
  tighten, so a 1024px window shows the names, purpose, currency and status whole. Long names wrap rather than being cut.

## Payments table (slice 5.1)

- **The tab counts are in the entity's summary** (`payments`: 26, 5, 2, 2 and 3 for Acme), as the spec has it, so the tabs
  are right from the first frame. A bulk batch counts as one. They count whoever created a payment; what waits for the
  user's own approval stays on the entity list.
- **What waits for you leaves out what you created.** Acme has 4 single payments awaiting approval and Andrew made one of them,
  so the rule moves here from Approvals (6.1): without it, the banner and badge would say 5 rather than 4.
  It compares names, as the seeded colleagues have no user accounts.
- **A single payment and a batch are two shapes** (`kind`). A batch carries its payments, each with its own payee and
  currency but no status or id: until it is approved they stand or fall together. Its `amount` is its pounds alone;
  other currencies are added up from its payments.
- **BATCH-2207 pays in three currencies,** 48,920.00 GBP, 6,300.00 EUR and 2,840.00 USD, as the canvas has it, where the
  spec had GBP and EUR. It is "December suppliers", after the board's reference DEC-SUPPLIERS.
- **Acme has 2 Approved payments and 6 Completed,** where the spec had 8 Completed. The account page's board shows 12,500.00
  GBP and 2,100.00 EUR approved but not yet sent from Vendors, and these are those. The total and the tabs are the spec's.
- **Three payments are created earlier on 13/12/26 than their boards had them:** PAY-10480 at 14:02 (was 18:02), PAY-10479 at 13:45
  (was 17:45) and BATCH-2207 at 12:30 (was 16:30). At the old times they would have been among the five last updated,
  which the dashboard's board doesn't show. The canvas is updated to match.
- **PAY-10466 is Sent with no ledger line.** The spec has 2 Sent payments, and the ledger's 30 lines hold one. Every
  payment out in the ledger has its payment.
- **Left for the slices that show them:** why a payment failed and its timeline (5.3), and who has approved it so far, Priya
  Shah's first approval of PAY-10482 among them (5.3, 6.1). The board's failed sheet says PAY-10477 came back on 12/12/26
  at 16:20; the ledger, the dashboard and Recent activity say 14/12/26 at 09:41, so 5.3 follows those.
- **25 rows a page,** as the spec and plan have it. The board's "Showing 1–15 of 26" counts the rows it had room to draw.
- **Newest created first,** as on the board. ID, amount, status and created sort, as the spec has it, over every page.
  Amounts sort by their number, whatever the currency.
- **The tab and page are in the address,** as in Transactions, and so are the filters (5.2). A new tab starts from its
  first page.
- **From → To is the account, then the currencies** ("Vendors", "GBP → GBP"), as on the board, where the spec had the payee's
  bank country. The country is under Address.
- **Columns give way by the card's width:** Address and Reference at 1280px, then IBAN and Created at 1024px. The board
  keeps Reference at 1280px, where payees' names would then need three lines.
- **A bulk batch is one row** with what it comes to in each currency. It starts closed, so the table loads at the height
  its skeleton has; the board draws it open. Opened, it shows its first three payments, then "Show all 22 payments", as on
  the board; closed and opened again, it is back to three. They stay under it however the table is sorted, and count for
  nothing in the pages or the footer.
- **A payment in a batch has no status or date of its own:** "In batch", and its batch's row says when. Its number (#01) is
  its place in the uploaded file.
- **After "Show all" the focus goes to the batch's own button,** as the one pressed is gone. It closes what was opened.
- **A preview has no tabs or Filters:** they sort real payments, and its samples are three. Its other actions show disabled, with the reason.
- **Not drawn yet:** the board's checkboxes and selection bar come with 6.4.
- **A failed load is as tall as its message,** not its rows: 25 rows' height would put Retry off the screen. The payments
  and the account names load together, so if either fails the table says so, rather than leave From blank.
- **Only an IBAN is shortened:** a sort code and account number, or a short foreign account number, fits whole.
- **An IBAN is shortened to whole groups,** so a 24-character one ends "…1332", not "…05 1332".

## Payment history and approvals (slice 5.3)

- **Opening one payment says more than the list does:** `GET /entities/:id/payments/:paymentId` adds its `history`, the
  `approvalsNeeded` and the `approvers` who can still approve it. The list stays as it was, as no row shows them.
- **The history is stored; the rest is worked out** from it and the team, so neither can disagree with what it counts.
- **The caller's own limit is on the entity** (`approvalLimit`), beside their role. Nobody else's is ever sent: `approvers` only
  says who can.
- **An entity with no limit set has none.** One that has just gone live has a single user and nowhere yet to set a limit.
- **A new sub-account keeps its parent's limit** for whoever asked for it, so opening one is no way round it.
- **What waits for you now respects your limit, and leaves out what you have approved.** The banner, badge and bell still
  say 4 for Acme.
- **A batch is held to the rules by its total,** every currency turned into pounds at the app's fixed rates. BATCH-2207 is
  worth about £56,447 and needs two people.
- **Priya Shah's limit is £75,000,** where the spec had £50,000 (user decision). Sara created BATCH-2207 and Tom may approve
  up to £25,000, so at £50,000 only Andrew could have approved it, and it would have waited for ever.
- **A payment's last update is its last event,** so three seeded ones move: PAY-10482 to 14/12/26 at 09:05 (Priya's approval),
  PAY-10478 to 13/12/26 at 11:48 and PAY-10476 to 12/12/26 at 10:31.
- **Two payments failed before the money left,** PAY-10463 (the IBAN is wrong) and PAY-10459 (the payee's bank refused it), as
  neither has a line in the ledger.

## Payment bank details (slice 5.3)

- **They are only on a payment opened on its own.** Every payment gains its `valueDate`; a single one, `payeeBank`, `payeeBic`,
  `rail` and, where they apply, `purposeCode` and `conversion`. A batch has none of these: it pays many banks.
- **The bank, BIC, purpose code and conversion are stored,** as facts about what was sent. The rail and value date are worked
  out from the payment, so they can't disagree with it.
- **The rail follows the currency that arrives and the payee's country:** pounds to the UK go by Faster Payments, euros to a
  SEPA country by SEPA, and anything else by SWIFT. SEPA is its full list of 41 countries, so euros to the UK or Switzerland
  count.
- **The value date is the day it is scheduled for, else the day it was sent, else the day it was created,** in UK time. So
  PAY-10479, created on 13/12/26 and not sent, says 13/12/26 where the board said 14/12/26.
- **A purpose code is for the UAE and China only** (spec: rails), by country, not currency. The board gave PAY-10469 one, to
  Australia; it now has none, and PAY-10466, to Dubai, has "GDDS". It is the only code until payments can be created.
- **A conversion appears once the payment is sent,** since until then no rate is fixed. It holds what was sold, the rate and the
  fee; the inverse rate is left to the app.
- **Conversions agree with the ledger.** PAY-10469 cost 3,632.48 GBP and a 15.00 GBP fee (the board said 0.00, but the ledger
  has the fee as its own line). PAY-10471 cost 3,201.12 GBP at 1.693157, with no fee, as the ledger has none.
- **Every payee bank is made up.** Names the boards already use keep their codes.

## Payment side sheet (slice 5.3)

- **The sheet lives in the address,** as `?payment=PAY-10482`, and opening it replaces the address, as every side sheet does.
  A link opens a payment whichever page of the table it is on, and even if the table can't load.
- **An ID that isn't the entity's opens nothing,** as in Transactions.
- **It opens at once on what its row says** (amount, status, payee), and the rest loads into it. If that fails, the sheet stays
  open and offers Retry.
- **The timeline lists the steps to come,** the next one marked "Next", until the payment is over. A scheduled payment gains a
  "Scheduled" step with its day.
- **The timeline is drawn by progress** (asked for by the user). Each step has a small marker on one line, its time at the end
  of the row and who did it below. Steps done have a green tick and a green line. The current one has its status badge's tint,
  with a dot, then a tick or a cross once the payment is over. Steps to come are one line each with a grey dot. The words say
  the same, so nothing rests on colour. The dashboard's Recent activity keeps its own look.
- **Buttons that do nothing yet are shown disabled, with the reason** (user decision): Approve and Reject until 6.1; Cancel, Repeat
  and Download until 5.8. Someone whose role or limit rules the action out is told that instead. The board's "More
  actions" menu had nothing to hold, so it is gone.
- **Whoever made a payment sees only Cancel,** until processing starts, drafts included. Someone who has approved it
  already sees no buttons.
- **The currency conversion shows once the payment is sent.** Until then no rate is fixed and the API sends none, so the sheet leaves
  the block out.
- **The failure callout says where the money is:** back in its account if it had been sent, or never gone if it hadn't.
- **PAY-10469 shows its account number without the BSB,** which waits for payee details (5.5).
- **A batch opens in the same sheet** (board PaymentsSheetBatch, agreed with the user): its total in each currency, the same
  approvals, timeline and footer, what its payments share, then the payments. They don't open sheets of their own. Its timeline
  names no rail or bank, as each payment has its own.
- **Clicking a batch's row opens its sheet; only the chevron expands it** (user decision), so every row does the same thing.
- **A batch's sheet lists all its payments, last** (user decision). The sheet scrolls as a whole above its footer, with no
  "Show all" button. The keyboard can scroll it too, as the scrolling area takes the focus.
- **A payment on the dashboard is a link to Payments with its sheet open** (user decision): it opens in a new tab like any link,
  and Back returns to the dashboard. Closing the sheet leaves you on Payments.
- **Pointing at a row, or focusing it, loads its sheet ahead,** through the router's own preload and its short delay, so a
  pointer crossing the table asks for nothing. The route sets `shouldReload`, as the router otherwise skips the loader for a
  link to the page already open.

## Payment filters (slice 5.2)

- **The Filters button opens one row,** as on the board: search, status, currency, account, created and amount, then Clear
  all. It starts open on a link that has filters, and closed otherwise.
- **The button counts the search too.** The board shows 2 beside a search and two filters. The search hides with the row,
  so left out of the count it would narrow the table with nothing to say so.
- **A filter in use is tinted and stays a menu, with no ×,** as in Transactions, whose controls these are.
- **Filters stay on from tab to tab,** and the tabs' counts stay whole: they are the summary's. The footer counts what the
  filters leave.
- **Status shows only on All.** Every other tab is a status already, so opening one drops the filter.
- **A batch is found by whoever it pays,** their references and any currency it pays in, as its row doesn't list them.
- **Amounts compare as whole units,** whatever the currency, as the column sorts: from 1,000 keeps 1,000 GBP and 1,000 JPY.
  A batch matches by its total in any one currency, or in the currency chosen.
- **The dates are the days payments were created,** as on the board, not the days scheduled ones go.
- **A year before 2000 filters nothing,** here and in Transactions: a date field reads "26" as the year 26, which showed as
  2026 and matched nothing. An amount that isn't one filters nothing either, and its field says so.
- **The currencies offered are those the entity pays in,** not those it holds: Vendors pays AUD from GBP. The summary
  names them.
- **A filtered link waited for the payments,** as in Transactions. Superseded by "Paged tables keep their size".

## Payments export (slice 5.2)

- **A batch is exported one payment to a row,** each with its `Batch ID` and the `Batch reference`, as the batch's own row sums up several currencies
  and payees, which no cell can hold. Its payments are `#01`, `#02`… as in the table, and take the batch's account, status,
  creator and time. A single payment leaves both blank.
- **Export CSV saves every payment the tab and filters leave,** not only the page shown, and always the newest first: the
  table's sort isn't in the address, and a spreadsheet sorts for itself.
- **A batch that matches is exported whole,** as the table shows it: a search for one of its payees, or a filter on one of
  its currencies, saves the others too.
- **It has more columns than the table:** the IBAN or account number in full, city, country and currencies apart, and
  `Scheduled for` and `Created by`. Times are in ISO and amounts plain numbers, as in Transactions.

## Payees data (slice 5.4)

- **A payment names the saved payee it pays by id,** `payeeId`, in a batch too, and has none when the payee isn't saved.
  It keeps its own copy of the name and bank details, so changing or deleting a payee never changes what was paid.
- **The list masks the account on the server:** the sort code or the IBAN's first four characters, then the last four.
  Nothing that lists payees needs the rest; it comes with Edit.
- **Payments and Last paid are worked out from the payments,** never stored. Payments counts every one, whatever its
  status, each in a batch too. Last paid is when money last left and didn't come back: Sent or Completed.
- **A payee carries its open payments:** Awaiting approval, Approved, Scheduled and Processing, each with its id, or its
  batch's. They are what stops it being deleted. The spec named only the first and last, but money is still to go out for
  the other two.
- **The summary has how many payees there are, their countries and their currencies,** so the page's caption and filters
  are drawn with it.
- **The seed's figures come from Acme's seeded payments,** so Mei Lin has none. The board had made up its own, and ended
  Al Noor Trading's account 5501, not 3456 as on its payment; it was corrected with the page. Only the board's 12 are
  saved: BATCH-2207's payees and the other entities' aren't.

## Payees page (slice 5.4)

- **Managing payees has its own permission,** `payees:manage`, held by the roles the spec names: administrator, approver
  and reviewer. A viewer sees the actions disabled, with the reason.
- **Each country has its own flag,** and its name. The board draws the EU's for Germany, the Netherlands and France. The
  Netherlands' was added for this: Ledgerline pays people there, but doesn't onboard companies from there.
- **A narrow page leaves out Last paid and Payments,** so a name keeps to one line at 1024px.
- **With no payees, or in preview, the caption is "The people and businesses you pay",** so nothing below it moves. Preview
  shows sample payees with no bank details.
- **The page's loading view is checked by position,** in `e2e/layout/payees.spec.ts`. The browser doesn't count it as a
  shift when a page replaces its loading view whole, so a caption 8px too short passed every no-shift test.

## Payees filters and export (slice 5.4)

- **The export holds the account masked, as the table does** (user decision). Full numbers, as in the Payments export, would
  need the API to send every payee's bank details to a page that only lists them.
- **Its other columns are the table's,** with the type in one of its own, the country as its code and the time in ISO, as in
  the Payments export.
- **Filters stay out of a page with no payees,** which has nothing to filter; Export CSV stays there, disabled. Preview
  shows both, disabled with the reason, as on Transactions.
- **The countries and currencies offered are those of the entity's payees,** countries by name. One that only a link names is
  offered too, so its filter can be read.
- **Every CSV file now starts with UTF-8's byte order mark.** Without it Excel garbled the masked accounts' dots, and the
  accents in any export.

## Deleting a payee (slice 5.4)

- **A deleted payee is marked, not removed:** `deleted` on the stored record, which never leaves the server. The list, its
  filters and the summary leave it out, and `restore` takes the mark off. No time or name is kept: nothing shows them.
- **Both endpoints answer with the payee as the list shows it,** masked, and the same again when repeated. Restoring one
  that was never deleted changes nothing. One already deleted isn't checked for open payments again.
- **An open payment answers 409 `payee_has_open_payments`,** checked as the payee is deleted, by the same rule that gives the
  list its `openPayments`. The answer doesn't name the payments: the page reads the payee again, which does.
- **An unknown payee and another entity's both answer 404 `payee_not_found`,** so ids can't be probed. Whether the user may
  manage payees is checked first, so a viewer gets the same 403 for any id.

## People are ids, with the name beside them

A client could sign up as "Nadia Karim", and the audit log took what they did for the reviewer's. Compliance's rules (whose
case it is, whether a second approval comes from someone else) compared names too.

- **`Person` is `{ id, name }`** (user decision), wherever compliance's API says who did or holds something: the queue's
  `reviewer`, and `by` on entries, notes, approvals, assignments, resolved hits and overrides. Not `byId` beside `by`, which
  leaves names there to compare; nor ids alone, which need an endpoint that exposes people, and rename old records.
- **Rules compare ids; a record keeps the name as it was then.** `Who` in the audit log shows each person's newest name.
- **A client's application still gives only their reviewer's name.** Compliance's own record of the case holds the id
  (`ReviewRecord.reviewer`), and clients never receive that.
- **The addresses of the queue and the audit log hold ids.** Someone they don't know, as in an old link with a name, is
  ignored: left in, they would hide every row.
- **Two people of one name look the same in a menu,** though they are two choices.
- **Payments' `createdBy` and account requests' `requestedBy` are `Person`s too.** What waits for someone's approval leaves
  out what they made, by id: by name, it also left out what a namesake made. Sample creators have ids and no sign-in.

## Database versions

The mock database (`src/server/store/db.ts`) carries a version. When its shape or seed changes, `DB_VERSION` goes up by
one, an older database is seeded again, and the change is added here. A shape changed without it is caught on load only
where the stored data breaks the new schema.

| Up to version | What it had, or lacked |
| --- | --- |
| 1 | No per-user entities |
| 2 | No applications |
| 3 | No save times |
| 4 | No section answers |
| 5 | No Company details |
| 6 | No Business profile |
| 7 | No people's details |
| 8 | No identity check |
| 9 | No documents |
| 10 | No declarations |
| 11 | The older Lambda Pay and Nu Ventures seeds |
| 12 | No compliance reviews, and fixed seed dates |
| 14 | A stored risk rating in place of screening and the automatic one |
| 16 | Live applications with no time they went live |
| 17 | Seeded cases with no history in the audit log |
| 18 | An account balance in one currency, and no payments or trades |
| 19 | No accounts, payments or trades for the entities other than Acme |
| 20 | Names as entity ids |
| 21 | No virtual IBAN requests |
| 22 | No ledger |
| 23 | Account numbers as account ids |
| 24 | SGD in Vendors where the canvas has SEK |
| 28 | Acme's older currencies and trades, and no ledger for the other entities |
| 29 | First names as person ids |
| 30 | Seeded checks with none on the country, SIC code, trading and home addresses, currencies and purposes |
| 31 | Acme's shorter ledger, and payments in that didn't say who paid |
| 32 | No sub-account requests |
| 33 | No reason on a rejected request |
| 34 | Payments with no account, payee details, reference or creator, and only 9 of Acme's 26 |
| 35 | Idempotency keys shared by every user and path, with no hash of the body |
| 36 | Reviewers, and who did what on a case, by name only |
| 37 | Who made a payment or asked for an account, by name only |
| 38 | No versions on sections and people |
| 39 | Onboarding answers and countries as the words on screen, not codes |
| 40 | Statuses as the words on screen, not codes |
| 41 | Section names as the words on screen, not codes |
| 42 | Verdicts, ratings, screening, rejection reasons, audit actions and staff titles as words, not codes |
| 43 | Banking and access values as the words on screen, not codes, and a payee's `UK` |
| 44 | Payments with no history, and entities with no approval limit or colleagues |
| 45 | Single payments with no bank, BIC, purpose code or conversion |
| 46 | No saved payees, and payments that don't say which one they pay |
| 47 | No mark on a deleted payee, which was still listed |

## Performance and test audit

- **It is a regular practice,** in the spec under "Performance and test audit": what to measure, the budgets, and the bar a
  test must pass. Run it at the end of each milestone.
- **The mock backend no longer holds up the first paint.** The app's code imported it, so every page downloaded and ran it
  before drawing anything. It now loads beside the app, and requests wait for it as before. If its code can't be
  fetched, every panel shows its error until a refresh, where the whole app used to stay blank. It has no chunk group of its
  own: one pulled the code it shares with the app (zod, the contract) back into what the page waits for.
- **TanStack DB loads only where it is used.** Signing out imported it to forget failed writes, so that is now in its own
  file (`api/failed-writes`), and the transfer form loads once its page has drawn, so its dialog still opens without a skeleton. It uses the router's lazy component,
  not React's, which can't fetch again after a failure.
- **Load times, before and after,** in ms: both builds served locally over HTTP/2, 4× slower CPU, 10 Mbps, median of 3.
  The live site isn't comparable with these; run `pnpm measure:load` once this is deployed for the next audit to compare.

  | Page | First paint | Heading |
  | --- | --- | --- |
  | Sign-in | 1048 → 812 | 1416 → 901 |
  | Global dashboard | 1040 → 768 | 1458 → 1453 |
  | Entity dashboard | 1068 → 796 | 2001 → 1959 |
  | Transactions | 1044 → 764 | 1452 → 943 |

- **CI fails a build over 420 kB** of JavaScript and CSS (gzip) for a first visit (`pnpm check:size`). It was 652 kB and
  became 394 kB.
- **Code nobody needs at first loads just after the page appears** (user decision: trim before adding codes' wording). It was
  419 kB and is 399 kB. Demo controls and "New sub-account" load their forms then, as Internal transfer does, so they are
  ready before anyone opens them. The two code pages draw their loading views without the form code (`mfa-frame`,
  `verify-email-frame`): a page's loading view is in the first load, so it must not share a file with a form.
- **No memoisation was added.** At 4× slower CPU the slowest interaction took 72ms, so there was nothing to fix.
- **Who may call each endpoint is one table** (`src/server/endpoint-access.test.ts`), in place of the same checks in every
  handler's tests. It is typed by the endpoints, so a new one doesn't compile until it says who may use it. Since replaced
  by each endpoint's `access`: "The OpenAPI document says who may call what", below.
- **Axe checks 200% zoom in the light theme only,** and focus rings are checked in one theme: contrast is checked in both
  themes at full size, and zoom changes the layout, not the colours.
- **What the cuts were checked against:** 250 or so small breaks of the app's code, and both ownership checks removed. What
  the deleted tests caught and the rest missed was put back.

## Hosting on Vercel

- **Vercel hosts the site at `ledgerline.itsnas.me`, in place of GitHub Pages.** It builds each pull request a preview and `main` the live site,
  from the connected repository, so GitHub holds no deploy token and CI has no deploy job.
- **`main` still goes live only once every CI job passes.** CI's last job, `passed`, is green only if all the others
  are, and the Vercel project's settings require it as a Deployment Check. A new job is added to its `needs`.
- **Vercel builds with CI's versions:** Node from `engines` in `package.json`, and pnpm from `packageManager`, which Vercel
  follows only with `ENABLE_EXPERIMENTAL_COREPACK=1` in the project's settings.
- **The site is at the root of its address,** so the base path (`BASE_PATH`) is gone from the build, the client and the mock.
- **`vercel.json` answers any page's address with the app,** so a deep link survives a refresh. A missing file under
  `/assets` or a request under `/api` that the mock didn't catch stays a 404, not the app's HTML. Files under `/assets` are
  named by their content, so browsers keep them for good.
- The demo data lives in the browser per address, so the new one starts from the seed.

## Fix: rename a Draft from its overview

- **A Draft's name is edited in its heading** (user decision): click it, or press Enter on it, and it becomes a text field in
  the same place. Enter or clicking away saves, Escape cancels, and a blank name keeps the old one. Before, a name taken
  from Company details could never be corrected.
- **Draft only.** Compliance reviews an application under its name, so it's fixed once sent, even if it's sent back
  (`PATCH /applications/:id` answers 409).
- **The name is a field of the application, so it's changed with `PATCH /applications/:id`** (user decision), the API's first
  `PATCH`. It was first built as `PUT /applications/:id/name`, which would have meant an endpoint per field. `PUT` on the
  whole application would send back people, documents and status, and could undo someone else's change; the entity only
  copies its name from the application. The body is plain JSON holding the fields to change. `entityName` is required while
  it's the only one, so an empty body is a 400.
- **A field a client can't set is a 400, not ignored** (`z.strictObject`), so allowing one is always deliberate. The older
  endpoints still drop unknown fields, and Demo controls' two `PUT`s still change only the fields sent.
  The API design rules are in `.agent/rules/engineering.md`.
- **Company details never overwrites a name the client typed** (user decision). This is the rule from slice 2.3, that an
  entity with a name keeps it, so nothing records where a name came from. "New entity" still means unnamed: a client who
  types exactly that gets Company details' name.
- **The typed name becomes the live entity's name.** The legal name is a separate answer, and doesn't change.
- **Submitting waits for a new name that's still saving**: the dialog's button is busy until it has saved or failed
  (`mutationKeys.rename`). A failed one shows the old name again, so the client never sends a name they didn't see.
- **It isn't a TanStack Form.** It's one uncontrolled field with nothing to validate: a blank name is a cancel, and the
  field stops at the contract's 160 characters, Companies House's limit. It's a textarea, so a long name wraps in it
  as it does in the heading and nothing moves.
- **Page headings break a word too long for the line** (`PageHeader`), as a client can now type one.

## Writes follow one path

- **Every write goes the same way** (user decision): a component calls a named hook from its feature's `api.ts`, the hook
  sends it with `apiClient`, and the answer goes in the cache before what it affects is fetched again. Reads already
  worked like this. Onboarding's writes were spread over ten components and three hook files, so following one meant
  opening several.
- **A section's autosave keeps its own hook** (`useSectionSave`), which decides when to save; `useSendSection` in `api.ts`
  sends it. Each section's rules name its `send…` function from there.
- **Lint guards the path** (user decision): outside the shared `src/web/api`, `apiClient` and `useMutation` can be imported
  only in a feature's `api.ts`.
  `auth`, `demo` and `entity/transfer/transfers.ts` don't follow it yet, and are listed as exceptions in
  `.oxlintrc.json`: each leaves the list when it moves.
- **The mutation hooks open the next page where that has to happen** (a started or submitted application), since the
  component that asked can be gone before the answer is back.

## Saves say which answers they have seen

Saving a section replaces all of it, so with one section open in two tabs the older tab silently overwrote the newer
answers.

- **Each section and each person has a `version`**, up by one whenever their answers change, whatever changed them: a
  company that stops being a fintech loses its licence, so its Documents go up too. An ID check's progress isn't an
  answer, and doesn't count.
- **Saving a section, and changing or removing a person, sends the version in `If-Match`.** The endpoint says so with
  `versioned: true`, which the client, the mock and the OpenAPI document all read. Without it the answer is a 428; with
  one that is out of date, a 412, and nothing is saved.
- **Bringing the answers already stored succeeds whatever the version,** so a save sent again after its reply was lost
  isn't taken for a conflict. Removing a person brings no answers, so it has no such exception.
- **On screen,** autosave stops, what was typed stays, and the save bar offers "Load latest", which replaces it. The
  person drawer does the same. Removing someone who has changed shows their latest details first. Someone taken off
  somewhere else goes from the page once a change to them is refused. With nothing typed, a section takes in newer
  answers when the page refetches, and asks nothing.
- **Tabs share the mock database.** Each loaded its own copy and wrote all of it back, so a second tab never saw a
  conflict and its next save undid everything the first had done. A tab now takes in what another saves (the browser's
  `storage` event). Who is signed in stays each tab's own until it is refreshed, as before.
- **Not chosen:** one version for the whole application (tabs on different sections would conflict, and so would an ID
  check that finishes meanwhile); the version in the body (it mixes with the answers, and a removal has no body); merging
  both tabs' answers.
- **Known limits.** A tab left open can still submit without showing the latest answers. If a save's reply is lost and the
  client then changes the same section again, they see the message though nobody else changed it.

## Errors have a code

An error was told apart only by its title, so rewording one changed the API, and every 409 looked the same to the app.

- **Every error has a `code`** from one list, `ProblemCode` (`src/contract/problems.ts`), which the OpenAPI document shows.
  A code keeps its meaning once published; the title is for people, and can change. Nothing should match on a title.
- **Code names a code through one object,** `PROBLEM_CODE.email_taken`, made from that list (user decision). Tests write the
  plain string, so renaming a published code fails them.
- **`src/contract/problem-status.ts` gives each code its status,** so a code can't be answered with two and the OpenAPI
  document can read it. `src/server/problems.ts` gives it its title.
  A refused transfer or role takes its code and its title from the domain rule that refused it, because the title names
  the role or the account, and the app shows the same words. Elsewhere the server turns a rule's answer into a code.
- **Four titles changed,** none of them on screen: an applicant's own ID check now reads as anyone's does, "waiting on the
  client" lost its "already", and an unknown field's name is in `detail`.
- **The unused `type` is gone.** RFC 9457 identifies a problem by that URL; a short code is easier to read and check
  (user decision).
- **The app still reads the status** where it is enough: 401, 404, 412, and a refusal (4xx) from an outage (5xx).
- **Values follow** (user decision): onboarding's answers and countries first (below), then statuses and section names, then the rest.
  Each waits for a go-ahead.

## Onboarding answers are codes

The API sent the words on screen (`Private limited company`, `100k–500k`), so rewording a choice changed the API and the
stored data.

- **Fifteen sets are codes** (user approved the list): the answers of Entity type, Company details, Business profile,
  People and Verify your identity, and the entity's type made from them. Countries are ISO 3166-1 codes (`GB`), for
  nationality too. Currencies already were codes.
- **Each set names its codes through one object,** `INDUSTRY.retail`, as errors do. Nothing needs `INVESTOR_TYPE` yet; it is there so
  that no set is an exception. Tests write the plain string.
- **The words are the app's,** one list per set in `src/web/lib/answer-labels.ts` (an entity's own page has
  longer ones for its type, in `type-label.ts`); a code without a label fails the
  typecheck. A country's name is with its flag and dialling code, in `src/domain/onboarding/countries.ts`. The typecheck
  can't see a code shown as it is, so a page's tests read its words.
- **A risk factor carries the answer it counted, as a code,** and the page words it ("£100k–500k a month"). An answer not
  given is absent; it was "Not given".
- **The reviewer reads "Under £100k",** as the risk panel said already; the answer's own row said "£Under 100k".
- **The queue's filters list types and countries by their words,** not their codes. An old link's type and country filters
  are dropped, as any value the address can't hold is.

## Statuses are codes

An entity's, an application's, a section's, a person's ID check, your own identity check, a payment's, a trade's, an
account request's and the company register's (user approved the list): `in_review`, `awaiting_approval`.

- **One list of words for them all,** `STATUS_LABEL` in `src/web/lib/status.ts`: a code several things share reads the
  same on each. A badge still takes the words, as some it shows are the app's own ("Preview", "Low risk").
- **Some places word one their own way:** compliance reads "Waiting on client" for `more_information_needed`, and "Passed"
  for a verified check. Your own identity check and the company register have words apart, as each has a status no badge
  shows.
- **Payments sort by status in the same order:** the codes sort as their words did.
- **An old Payments link loses its status filter,** as any value the address can't hold is dropped.
- **The audit log's sentences stay as they were:** they are written once, when something happens.

## Section names are codes

The seven onboarding sections (user approved the list): `entity_type`, `company_details`, `business_profile`, `people`,
`identity`, `documents`, `declarations`.

- **Their words are in the domain,** `SECTION_LABEL` in `src/domain/onboarding/section-names.ts`, not in the app as other
  labels are: the API's refusals ("Complete People first.") and the audit log name sections too.
- **The compliance console keeps its own short label,** "Declarations", beside its address keys in `review-sections.ts`.

## Compliance values are codes

Staff titles, a section's review state, a field's verdict, risk ratings and factors, screening lists and verdicts, rejection
reasons and audit actions (user approved the list): `needs_information`, `true_match`, `field_verified`.

- **Five sets have their words in the domain,** `src/domain/compliance/labels.ts`, as the audit log's sentences say them:
  the field's and the hit's verdict, the rating, the screening list and the rejection reason. The app holds the rest.
- **The screening risk factor no longer carries a sentence** (user decision). The API sent "1 open PEP hit"; the page now
  says it from the case's own screening (`screeningFinding`). The factor still says what it adds to the score.
- **The audit log's CSV has the words,** as the page does, not the codes.
- **An old link to the queue loses its risk filter, and one to the audit log its action,** as any value the address can't
  hold is dropped.

## Banking and access values are codes

Roles, the kinds of request, what an account or a sub-account is for, transaction types, the rail a payment came in by
and single or bulk payments (user approved the list): `administrator`, `virtual_iban`, `payment_in`.

- **A role's and a request kind's words are in the domain,** in `access.ts` and `requests.ts` under `src/domain/banking`: a
  refusal ("Your role (Viewer) can’t make payments."), the client's activity and the audit log say them too. The rest are in
  `src/web/lib/banking-labels.ts`.
- **What a sub-account is for is one of its set** wherever it is sent. Entities and sub-accounts sent any text.
- **A payee's country is its ISO code,** `GB` and not `UK`; the table still says "UK". It is any ISO code, not one of
  `Country`: that is the list the app onboards from, and payees are in Spain and the Netherlands too.
- **An old link loses its transaction type filter,** as any value the address can't hold is dropped.

## Long lists come a page at a time

Payments, transactions and the audit log.

- **Numbered pages, not cursors** (user decision): `{ items, page, pageSize, total }`. The tables show page numbers and
  totals and link to `?page=`, which a cursor can't answer. A payment made while someone pages can move a row to the next
  page. The spec said cursors, and is updated.
- **A page past the end answers the last one,** and says which it is, so an old link still shows payments.
- **The server filters and sorts, with the same domain rules** the page used to run itself. Equal rows go by id, so no page
  repeats or misses one.
- **A query is a strict schema in the contract.** A parameter it doesn't name, or a bad value, is a 400: ignored, a mistyped
  filter would answer with the wrong payments. A client that sends one throws before it asks.
- **`GET /entities/:id/payments/:paymentId` reads one payment,** whichever page it is on. The side sheet (5.3) is the first
  to need it, and adds the history and approvals to it.
- **The summary names the currencies payments pay in** (`paymentCurrencies`), for the currency filter. One page can't.
- **A new page shows placeholder rows at once** (user decision), and so does a new filter or order, under the same headings, until its rows are
  here; the footer says "Loading payments…". It used to keep the last rows, muted under a thin progress line. A page already
  loaded shows straight away. The page buttons turn at once, so a second press goes on from the first, and a refresh of the
  same rows changes them in place. A batch that was open is open again when it comes back.
- **How the table is sorted is not in the address,** as before. Pressing a sorted column a third time gives the API's own
  order, the last updated first.
- **The footer's "BATCH-2207 counts as one item" shows only on the page that has the batch.** Before, every page said so.
- **Each letter typed in the search is a request,** as in the company search. Answers are kept by question, so a late one
  never replaces a newer one.
- **A batch still comes with all its payments.** They can move to `GET …/payments/:paymentId` when batches get large.
- **Transactions are always the latest first** (user decision). `GET /entities/:id/transactions` has payments' rules without
  `sort`: a running balance only reads in the ledger's own order. A line of the ledger never changes, so only a new one
  can move a row to the next page.
- **Every line says what it left its account with** (`balanceAfter`), worked out over the whole ledger before any filter. A
  transfer's answer has it too, as it is a line of the ledger. The column still shows only for one account in one currency.
- **A list never holds a payer's IBAN or bank** (user decision): `GET /entities/:id/transactions/:transactionId` does, for one
  line. The side sheet opens at once on what its row says, and the payer's details follow. A link opens a line whichever
  page it is on; one that isn't in the ledger, or a line on another
  page that can't be loaded, opens nothing. A failure to load the payer keeps the rest of the sheet, with Retry.
- **After money moves, lists nobody is looking at are dropped,** not kept as stale: a page opened after a transfer never
  shows the ledger from before it. The page in view keeps its rows until the new ones arrive.
- **Export CSV fetches the lines a hundred at a time** (user decision) and saves one file. A line made meanwhile moves
  another to the next page, so each is kept once, by its id. The API has no export of its own; a ledger of many
  thousands of lines would need one.
- **The audit log pages like the others** (user decision). `GET /compliance/audit` takes `q`, `action`, `by`, `from`, `to` and
  `sort` (`-at` or `at`). An entry never changes, so only a new one can move another to the next page. Export CSV fetches the
  entries a hundred at a time, as transactions' does (`everyItem`).
- **`GET /compliance/audit/people` names who can be chosen under Who** (user decision): one page can't, and the reviewers list
  leaves out the clients, who are in the log too. It isn't paged; with thousands of clients, Who would need a search.
- **"Last 30 days" starts with a UK day,** the one 30 days ago, whole. It used to start at this very time that day.
- **React's note that it recovered from an API error isn't reported** (`onRecoveredError`). When a filter's answer is an
  error, React sometimes goes back to what it was showing before the panel shows the error, and says so. It failed CI about
  one run in 25. Anything else React recovers from is still reported.

## Paged tables keep their size

Transactions, Payments and the audit log (user decision).

- **The table is there from the first frame** (user decision), on a refresh too: its own headings over a full page of
  placeholder rows, which the data then fills. The page's loading view and the panel's skeleton draw the same table, so
  they can't differ. The buttons and fields above it are the real ones, each drawn as a bar of its own size (`ControlsSkeleton`). Until the entity is here nobody knows
  that it has no payments, or is a preview, whose samples have no tabs: on a refresh those two still change on Payments.
  The code for both is now needed at once, so the first load is 417 kB, from 400, of its 420 kB budget. It would be 421 kB
  with each icon in a file of its own, so the ones it needs are one file (`vite.config.ts`).
- **A paged table always has the room of a full page of rows.** A page with fewer ends in empty rows, which screen readers
  skip, and "No payments match" takes the same room. An empty Payments tab does too. So
  do an entity with no transactions and a preview's few samples.
- **Every table's rows scroll under its headings,** which stay (spec: sticky header). A table is never taller than the
  window leaves it, so at 1440 × 900 Transactions and Payments fit without the page scrolling too. A short table is as
  tall as its rows. The dashboard's "Your entities" does the same.
- **A panel that fails keeps its height** (spec: skeleton rules). Its error is laid over its skeleton, unseen.
- **Another page, filter or order starts from the table's top.** A refresh of the same rows stays where it was scrolled.
- **The router never replaces the page when its search changes.** `loaderDeps` made each `?page=` a new match, whose
  loading view hid the page for 300ms and then showed the skeleton, headings and all. The
  loaders read the address instead. Unit tests set that 300ms to nothing, so only a browser test sees it
  (`e2e/layout/paged-tables.spec.ts`).

## The OpenAPI document says who may call what

User agreed the contract on 01/01/27, in four parts: access, shared errors, each endpoint's own errors, and 201s. All four are built.

- **Every endpoint has an `access`:** `public`, `signed_in` or `compliance`. It is required, so a new endpoint doesn't
  compile without one. The OpenAPI document and `endpoint-access.test.ts` both read it; the test had a table of its own,
  which said anyone could call `switchDemoMode` when it answers 401 signed out.
- **Ownership is read from the path:** a `signed_in` endpoint that names one thing in its path answers 404 to anyone but
  its owner.
- **The document describes a session cookie, and says this demo sends none.** The mock keeps who is signed in in the
  browser, and OpenAPI can't say "no credential is sent". A bearer token was turned down: page scripts would have to hold
  it. Prose alone was too: tools can't read it.
- **The errors endpoints share are worked out, never listed.** A body or a query means `invalid_request`; `access` gives
  the 401 and 403; a POST has the three Idempotency-Key refusals, and a versioned endpoint the 412 and 428. Any endpoint
  can fail (`5XX`) except the health check and Demo controls: `isAlwaysUp` tells both the mock and the document.
- **Each endpoint lists its own `errors`,** and the document adds the shared ones: one response per status, as OpenAPI
  allows, whose `code` is an `enum` of every code it can hold. The lists are complete, so there is no catch-all `default`.
  Summaries no longer give statuses in prose. What an endpoint shares is in `endpoint-errors.ts`, as the mock's types read
  it as well as the document.
- **The typecheck holds a handler to its endpoint's list.** An error carries its code in its type (`ProblemResponse`), and
  `route` takes only the shared codes and the declared ones. It works one way: a declared code no handler answers still
  compiles. Checking both ways refused valid handlers, so that direction is checked by hand when a list changes. Nor
  does it know which shared codes fit an endpoint: a public one answering `compliance_only` would compile.
- **Two codes are listed that today's data can't bring about:** `application_not_found` on `resolveHit`, as a hit is only
  ever on a submitted case, and `entity_not_live` on `internalTransfer`, as accounts open when their entity goes live.
  Both handlers have the check, so the contract says so.
- **An endpoint that creates something answers 201:** the eight marked `creates` in the contract, which the mock and the
  document both read. Every other success is a 200, and there are no 204s, as every answer has a body. A repeat with the
  same Idempotency-Key keeps the 201, as it is the first answer again.
- **The document has the `Retry-After` and `Idempotent-Replayed` headers,** which the server already sent. It lists the
  replay, and its 409 and 422, on sign-in and the other public POSTs too, though only a signed-in caller can get them:
  the server keeps answers by user.

## Fix: CSV exports save formulas as text

- **Every export saves a formula as text.** A payee name, reference or audit detail starting with `=`, `+`, `-`, `@`, a tab
  or a line break could run when the file is opened in a spreadsheet. `csvOf` puts an apostrophe before it, so no export
  has to remember to. The apostrophe shows in the cell: the price of a value nobody can run.
- **A `+` or `-` followed only by digits, spaces and dots is left alone,** so amounts such as `-50000.00` stay numbers that
  sum, and `+44 20 7946 0958` is saved as typed. Any other value starting with one gets the apostrophe, harmless or not.
- **Only how a value starts is checked.** Full-width signs (`＝`), which some East Asian versions may run, and a `;` inside a
  value, which splits cells where that is the list separator, are left as they are.
