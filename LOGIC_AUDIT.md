# Whole-Application Logic Audit

## Round 4 status update

Round 4 ran on 2026-12-02 against the current working tree and the already-running production build at `http://127.0.0.1:3200`. Browser checks connected to the supplied headless Chrome DevTools endpoint at `http://127.0.0.1:9222` through `playwright-core`; no browser or application server was launched, rebuilt, or restarted. Each browser case used a new context with synthetic localStorage data. Typecheck and Vitest were rerun; the production build was not rerun as instructed, and its Round 3 PASS remains the latest executed build result.

| ID | Round 4 status | Verification | Round 4 evidence |
|---|---|---|---|
| QA-001 | **Resolved** | **Passed** | `npm run typecheck` exited 0. The Round 3 production build remains PASS and was not rerun while the supplied production server was active. |
| QA-002 | **Resolved** | **Passed** | The complete template-export regressions passed within the current 159 passing Vitest assertions. |
| QA-003 | **Open — Requires Review** | **Failed** | The two executed QA assertions still prove that validated import and Recycle Bin restore accept legacy Done logs with blank output. Live entry-form and table-status writes correctly rejected the same state. Live localStorage tampering also loaded a Done/blank record. |
| QA-004 | **Requires Review** | **Not rerun by design** | Single-tab double-click protection passed in Chrome. Simultaneous cross-tab writes remain deliberately open; no revision/CAS/merge was added and no claim of cross-tab atomicity is made. |
| QA-005 | **Open — Requires Review** | **Partially passed / failed** | Live localStorage rejected duplicate project codes, duplicate log IDs, and orphan active-log relationships. Both Vitest and live browser loading still accept an orphan action-plan project reference by the stated compatibility decision. |
| QA-006 | **Resolved** | **No regression observed** | Typecheck passed and delete/restore notifications operated normally. The older settings-specific Undo repair remains unchanged. |
| QA-007 | **Resolved** | **Passed** | Current dependency regression passed in Vitest; browser project/action delete confirmations also executed. |
| QA-008 | **Resolved** | **Passed** | Chrome executed all nine tour steps using keyboard navigation. Repeated Tab presses stayed inside the tour dialog; Previous, Next, Finish, Escape, persistence, and Settings restart all worked. |
| QA-009 | **Resolved** | **Passed** | The exact Round 3 reproduction (`Done`, `Not started`, `On hold`, no `In progress`) finished a standalone timer as `In progress`, added that status, and created one entry. |
| QA-010 | **Requires Review** | **Partially passed** | Existing-log timers accumulated over multiple sessions, survived reload while running, and resisted a same-tab Finish double-click. Workspace application and timer removal remain separate persistence writes without a durable consumed-session transaction. |
| QA-011 | **Requires Review** | **Not tested** | CSV formula injection remains deliberately open; no spreadsheet application execution was performed. |
| QA-012 | **Resolved** | **Passed** | Current date/report regressions passed; no browser regression was observed at the tested widths. |
| QA-013 | **Requires Review** | **Partially passed** | The phone tour card stayed inside `390x844`, and no horizontal overflow occurred. Phone-only destination steps still intentionally highlight the menu trigger rather than opening the relevant drawer destination. |
| QA-014 | **Requires Review** | **Not tested** | Large-workspace performance remains deliberately open; no near-limit profiling was performed. |
| QA-015 | **Resolved** | **Passed** | The nine-step tour executed without transition-related functional regression; the source still limits the transition to `top`, `left`, `width`, and `height`. |

### Round 4 open-defect count

- Critical: **0**
- High: **3** (QA-003, QA-004, QA-005)
- Medium: **2** (QA-010, QA-011)
- Low: **2** (QA-013, QA-014)
- Total open or Requires Review: **7**

No new defect was found in Round 4. QA-009 is closed by executed browser evidence, and QA-008 is closed by executed focus/keyboard evidence. The five areas the developer deliberately left open remain Open/Requires Review: legacy Done compatibility, simultaneous cross-tab writes, imported orphan plan references, CSV formula injection, and large-workspace performance.

## Round 3 status update

This table supersedes the older status lines below for the current working tree. Round 3 ran on 2026-12-02 against the real diff. The production server was reachable at `127.0.0.1:3100`, but browser execution remained blocked by the managed macOS host: installed Chrome aborted, privately downloaded Playwright Chromium failed at `MachPortRendezvousServer` registration with `Permission denied (1100)`, privately downloaded Firefox aborted, and the computer-use browser host was unavailable.

| ID | Round 3 status | Verification | Round 3 evidence |
|---|---|---|---|
| QA-001 | **Resolved** | **Passed** | `npm run typecheck` and `npm run build` both exited 0. The corrected `Unstable_TrapFocus as FocusTrap` import compiled in client and SSR bundles. |
| QA-002 | **Resolved** | **Passed** | Template-export regressions passed in the executed suite; the prior monthly report crash did not recur. |
| QA-003 | **Open — Requires Review** | **Failed** | Executed assertions still show that validated import and Recycle Bin restore accept legacy Done logs with blank output. These are deliberately retained compatibility exceptions. |
| QA-004 | **Requires Review** | **Blocked** | A storage listener exists, but there is still no revision/CAS/merge. The required simultaneous two-tab execution could not run because no browser process can start. |
| QA-005 | **Open — Requires Review** | **Partially passed** | Duplicate project codes and duplicate project/log IDs are rejected by passing tests. The executed orphan-plan-reference assertion still fails by the stated compatibility decision. |
| QA-006 | **Resolved** | **Static/type verification passed; runtime blocked** | The current two-argument undo closure typechecks. Snackbar Undo could not be clicked without a browser. |
| QA-007 | **Resolved** | **Passed** | Executed project/action-plan dependency regression passed. |
| QA-008 | **Open — Verification blocked** | **Blocked** | The corrected trap import typechecks/builds and the card is wrapped in `Unstable_TrapFocus`; actual Tab cycling and focus restoration could not execute. |
| QA-009 | **Open** | **Failed by source/data-flow inspection; browser blocked** | The attempted fix is incomplete. `WorkspaceApp.tsx:506` first chooses any status that is neither Done nor Not started. A normal imported list such as `Done`, `Not started`, `On hold` therefore finishes a standalone timer as `On hold` and never inserts `In progress`, contrary to the stated fix. |
| QA-010 | **Requires Review** | **Blocked** | Latest-ref timer starts are repaired, but workspace application and timer removal remain separate writes without a consumed-session transaction. Interruption testing requires a browser. |
| QA-011 | **Requires Review** | **Not tested** | CSV formula injection remains deliberately open; no spreadsheet execution was performed. |
| QA-012 | **Resolved** | **Source regression passed; browser blocked** | Mon–Sun source labels remain corrected; rendering could not execute. |
| QA-013 | **Requires Review** | **Blocked** | Viewport overflow and mobile tour targeting could not execute. Source still falls back to highlighting the menu trigger for phone-only destinations. |
| QA-014 | **Requires Review** | **Blocked** | Large-workspace profiling remains deliberately open and requires a browser. |
| QA-015 | **Resolved** | **Source regression passed; browser blocked** | The transition still lists only `top`, `left`, `width`, and `height`; computed-style verification could not run. |

### Round 3 open-defect count

- Critical: **0**
- High: **3** (QA-003, QA-004, QA-005)
- Medium: **4** (QA-008, QA-009, QA-010, QA-011)
- Low: **2** (QA-013, QA-014)
- Total open or Requires Review: **9**

## Round 2 regression note

Round 1 evidence below is retained. Round 2 statuses reflect the 2026-12-02 regression run against the actual working tree. Browser verification was attempted through the computer-use browser, Next dev (Turbopack and webpack), installed Google Chrome with an isolated profile, and loopback HTTP. The application could not be served: the new `FocusTrap` import fails typecheck/build, Turbopack dev panicked on FSEvents, webpack dev exhausted file watchers and never returned HTTP, the browser-control host was unavailable, and headless Chrome exited 1 without output.

## QA-001

- **Classification:** Confirmed defect
- **Issue ID:** QA-001
- **Title:** Typecheck and production build fail
- **Module:** Workspace UI / build pipeline
- **Category:** Regression / release blocker
- **Severity:** Critical
- **Location:** `features/workspace/components/WorkspaceApp.tsx:522`, `features/workspace/components/WorkspaceApp.tsx:546`, `features/workspace/components/WorkspaceApp.tsx:556`, `features/workspace/lib/template-export.ts:109`
- **Description:** The implementation does not pass TypeScript validation, and Next.js aborts the production build during its TypeScript phase.
- **Root Cause:** `outputRequired` is used but not imported; Settings still calls the old three-argument undo helper after its signature changed; monthly allocation sorting sends non-log objects to `loggedHours`.
- **Preconditions:** Run current uncommitted source through TypeScript or `next build`.
- **Reproduction Steps:** 1. Run `npm run typecheck`. 2. Run `npm run build`.
- **Expected Behavior:** Both commands exit 0.
- **Actual Behavior:** Both fail with eight TypeScript errors; build compiles bundles but fails type checking.
- **Evidence:** Exact command outputs in `TEST_REPORT.md`; TS2304, TS7006, TS2554, and TS2741 diagnostics.
- **Recommended Solution:** Import `outputRequired`; migrate Settings undo to the current callback API with typed parameters; sort allocation rows by `item.hours`; rerun all gates.
- **Status:** Open
- **Verification Status:** Failed (Round 2)
- **Round 2 Evidence:** `npm run typecheck` fails with TS2305 because `@mui/material` does not export `FocusTrap`. `npm run build` fails with the same missing export before producing a usable application. The original eight diagnostics are gone, but the release gate remains red due to this newly introduced compile defect.

## QA-002

- **Classification:** Confirmed defect
- **Issue ID:** QA-002
- **Title:** Monthly Word report data generation crashes
- **Module:** Template export
- **Category:** Calculation / export regression
- **Severity:** High
- **Location:** `features/workspace/lib/template-export.ts:109`
- **Description:** Monthly report allocation maps projects to `{project, hours}` and then calls `loggedHours(b) - loggedHours(a)`. Those objects have no `status`, so `isNotStarted(undefined)` calls `.trim()` on `undefined`.
- **Root Cause:** A mechanical replacement changed a numeric `hours` sort into a WorkLog-specific helper call.
- **Preconditions:** Any monthly report with at least one project having counted hours.
- **Reproduction Steps:** 1. Run `npm test`. 2. Observe `template-export.test.ts` crash while constructing `monthData`.
- **Expected Behavior:** Projects sort by their numeric aggregated `hours`; DOCX data and template tests complete.
- **Actual Behavior:** `TypeError: Cannot read properties of undefined (reading 'trim')`; the entire test file reports 0 tests.
- **Evidence:** Vitest stack: `hours.ts:6` → `template-export.ts:109` → `monthlyReportData`; TS2741 errors at the same line.
- **Recommended Solution:** Sort with `b.hours - a.hours`. Add an explicit regression test containing Not started and active logs across multiple projects.
- **Status:** Resolved
- **Verification Status:** Passed (Round 2 automated regression)
- **Round 2 Evidence:** The allocation sort now uses `b.hours - a.hours`. The complete template-export test file imports and passes as part of the 13-file run; the prior initialization crash and TS2741 errors did not recur.

## QA-003

- **Classification:** Confirmed defect
- **Issue ID:** QA-003
- **Title:** Done-without-deliverables can enter active data through multiple workflows
- **Module:** Validation / restore / Settings / JSON import
- **Category:** Business rule / invalid state transition
- **Severity:** High
- **Location:** `features/workspace/lib/validation.ts:6-23`, `features/workspace/lib/trash.ts:72-80`, `features/workspace/hooks/useWorkspace.ts:84`, `features/workspace/lib/export.ts:27`
- **Description:** Direct add/edit/status writes call `assertLogRules`, but workspace validation, JSON restore, Recycle Bin restore, and status rename do not. Renaming a used status to `Done` changes all matching logs without checking outputs.
- **Root Cause:** The rule is implemented as an opt-in write helper rather than a workspace invariant or versioned migration rule.
- **Preconditions:** Import a schema-valid workspace containing `status: "Done", output: "   "`; restore such a trash log; or rename an in-use status to Done.
- **Reproduction Steps:** 1. Run the failing tests “rejects a tampered workspace…” and “enforces Done deliverables when restoring a log”. 2. For Settings, rename an in-use status whose logs have empty output to `Done`.
- **Expected Behavior:** Every workflow that creates/changes/restores Done data rejects blank/whitespace output with the standard message.
- **Actual Behavior:** Validation and restore accept it; Settings maps the status without validation.
- **Evidence:** Two failing QA tests; source references above. CSV contains a check but currently does not compile because `outputRequired` is missing from imports.
- **Recommended Solution:** Centralize invariant enforcement in `validateWorkspace` and restore/status-rename commands. To preserve genuinely old backups, version the workspace or explicitly migrate legacy records instead of permitting all validated imports indefinitely.
- **Status:** Open — Requires Review
- **Verification Status:** Failed (Round 2; partial fix only)
- **Round 2 Evidence:** UI status renaming is now guarded and `Done`/`Not started`/`In progress` are reserved in Settings. Executed tests still prove that `validateWorkspace` accepts imported Done entries with whitespace output and `restoreFromTrash` restores them. Per the developer's stated compatibility decision, these two paths remain deliberately open.

## QA-004

- **Classification:** Confirmed defect
- **Issue ID:** QA-004
- **Title:** Cross-tab workspace writes are stale last-writer-wins
- **Module:** Workspace persistence
- **Category:** Race condition / data loss
- **Severity:** High
- **Location:** `features/workspace/hooks/useWorkspace.ts:24-48`
- **Description:** `latestRef` serializes actions only inside one mounted hook. There is no `storage` event listener, revision, lock, merge, or compare-and-swap for the workspace key. A second tab keeps a stale snapshot and can overwrite projects, logs, trash, and timer-derived hours from the first tab.
- **Root Cause:** Local synchronous state was described as protecting “two tabs,” but refs are not shared across documents and localStorage writes replace the entire workspace.
- **Preconditions:** Two tabs open the app, then mutate from their independent snapshots before reloading.
- **Reproduction Steps:** 1. Open two tabs from the same initial workspace. 2. Create a project in each with the same generated code, or finish the same existing-log timer in each. 3. Allow both effects to write. 4. Reload both tabs.
- **Expected Behavior:** Simultaneous project codes cannot conflict; timer completion is at-most-once; unrelated changes are retained.
- **Actual Behavior:** Each tab validates locally, and the later full-workspace write replaces the earlier state. Uniqueness and at-most-once guarantees do not span tabs.
- **Evidence:** No workspace `storage` listener in `useWorkspace`; timers do have one at `useTimers.ts:27-31`, highlighting the mismatch. Browser reproduction was blocked by socket restrictions.
- **Recommended Solution:** Add a monotonic workspace revision and storage-event reconciliation, then perform conflict-aware retry/merge before write. For at-most-once timer application, persist a consumed session ID in the workspace transaction.
- **Status:** Requires Review
- **Verification Status:** Blocked (Round 2 browser); source confirms residual race
- **Round 2 Evidence:** A workspace `storage` listener now adopts completed saves, which mitigates stale tabs. There is still no revision, lock, merge, or compare-and-swap, so two writes based on the same revision can overwrite one another before either storage event is adopted. Multi-tab execution was blocked because no usable app server/browser session could be established.

## QA-005

- **Classification:** Confirmed defect
- **Issue ID:** QA-005
- **Title:** Workspace validation accepts duplicate codes/IDs and orphan action-plan projects
- **Module:** Workspace schema and validation
- **Category:** Data integrity / tampered import
- **Severity:** High
- **Location:** `features/workspace/lib/validation.ts:6-14`, `features/workspace/model.ts:12-75`
- **Description:** Case-insensitive duplicate project codes, duplicate project IDs, duplicate log IDs, and non-empty plan `projectId` values that reference no active project all pass `validateWorkspace`/JSON import.
- **Root Cause:** Relational validation checks only project names, active log relationships, option lists, half-hour steps, and trash IDs.
- **Preconditions:** A tampered or corrupted JSON backup that remains schema-shaped.
- **Reproduction Steps:** Run the failing tests “rejects duplicate codes…”, “rejects duplicate entity identifiers…”, and “rejects action-plan references…”.
- **Expected Behavior:** Ambiguous identifiers/codes and orphan references are rejected with clear errors.
- **Actual Behavior:** All inputs are accepted.
- **Evidence:** Three failing QA assertions; `validation.ts` contains no corresponding checks.
- **Recommended Solution:** Enforce unique project/log/plan/report IDs, normalized unique non-empty project codes, unique category/status values, and valid active plan project references. Decide whether orphan plan projects should be cleared only during an explicit migration, not silently accepted.
- **Status:** Open — Requires Review
- **Verification Status:** Failed (Round 2; partial fix only)
- **Round 2 Evidence:** Executed tests now pass for case-insensitive duplicate project codes and duplicate project/log IDs (the test expectation was updated to the implementation's consolidated `duplicate identifiers` message). The orphan action-plan project assertion still fails, matching the developer's deliberate compatibility decision.

## QA-006

- **Classification:** Confirmed defect
- **Issue ID:** QA-006
- **Title:** Undo after deleting a category/status uses the removed API and fails
- **Module:** Settings / undo
- **Category:** Regression / error handling
- **Severity:** Medium
- **Location:** `features/workspace/components/WorkspaceApp.tsx:460`, `features/workspace/components/WorkspaceApp.tsx:546`
- **Description:** `offerUndo` now accepts `(message, undo)`, but Settings passes `(message, conflictCheck, mutation)`. JavaScript ignores the third argument, so clicking Undo invokes the conflict predicate with no `current` argument and attempts `current[key]`.
- **Root Cause:** Partial refactor of the undo API.
- **Preconditions:** Delete an unused category/status, then click Undo.
- **Reproduction Steps:** 1. Add an unused category. 2. Delete it. 3. Click Undo.
- **Expected Behavior:** Category/status is restored at its original index, subject to conflict checks.
- **Actual Behavior:** Typecheck fails; at runtime the retained predicate dereferences `undefined` instead of restoring.
- **Evidence:** TS2554 and implicit-any diagnostics at line 546; function definition at line 460.
- **Recommended Solution:** Provide a typed undo closure that reads `latest.current`, checks conflicts, applies `data.update`, and reports errors without throwing from the Snackbar action.
- **Status:** Resolved
- **Verification Status:** Blocked (runtime); static/type regression cleared
- **Round 2 Evidence:** The Settings undo call now supplies a two-argument callback that reads current state and restores at the original index. TypeScript no longer reports the old arity or implicit-`any` diagnostics. The actual Snackbar Undo interaction could not run because the application does not compile/serve.

## QA-007

- **Classification:** Potential risk
- **Issue ID:** QA-007
- **Title:** Deleting a project can orphan active action-plan items
- **Module:** Projects / action plans / Recycle Bin
- **Category:** Relationship integrity
- **Severity:** Medium
- **Location:** `features/workspace/lib/trash.ts:40-45`, `features/workspace/lib/workFilters.ts:26-29`
- **Description:** Project deletion is blocked only by active logs. Active weekly/monthly plan items may retain the deleted `projectId`, display “Unknown project,” and disappear under project/type filters until the project is restored.
- **Root Cause:** Project dependency checks ignore plans; workspace validation also permits orphan plan references.
- **Preconditions:** An active plan item references a project that has no active logs, then the project is deleted.
- **Reproduction Steps:** 1. Create project and plan action. 2. Do not create a log. 3. Delete project. 4. Inspect the plan and filters.
- **Expected Behavior:** Relationship is explicitly preserved/resolved: block deletion, clear with consent, or retain a stable deleted-project representation.
- **Actual Behavior:** Source allows deletion and leaves a non-empty missing reference. Browser verification is blocked.
- **Evidence:** `trashProject` checks only `workspace.logs`; `filterPlan` requires a resolvable project for filters.
- **Recommended Solution:** Include active plans in dependency confirmation and define a single policy (block, clear with warning, or snapshot project metadata).
- **Status:** Resolved
- **Verification Status:** Passed (Round 2 automated regression)
- **Round 2 Evidence:** `trashProject` now counts weekly and monthly action-plan references and rejects deletion. A new executed regression test passed with the message `used by 1 action plan item`.

## QA-008

- **Classification:** Confirmed defect
- **Issue ID:** QA-008
- **Title:** Onboarding modal does not contain or restore keyboard focus
- **Module:** Onboarding UI
- **Category:** Accessibility / focus management
- **Severity:** Medium
- **Location:** `features/workspace/components/OnboardingTour.tsx:66-71`, `features/workspace/components/OnboardingTour.tsx:87-101`
- **Description:** The tour renders a custom fixed `Paper` with `role="dialog"`/`aria-modal`, but it is not a MUI Dialog, has no focus trap, does not make the app inert, and does not restore focus to the launcher. The visual backdrop blocks pointer clicks only; keyboard focus can leave the tour and enter obscured controls.
- **Root Cause:** Modal semantics were added without modal focus behavior.
- **Preconditions:** Use keyboard navigation while tour is open, especially after restarting from Settings.
- **Reproduction Steps:** 1. Open/restart tour. 2. Press Tab repeatedly. 3. Observe focus leave the tour. 4. Finish and inspect focus location.
- **Expected Behavior:** Focus begins inside the tour, cycles within it, Escape/Finish closes consistently, and focus returns to the initiating control.
- **Actual Behavior:** No containment/restoration code exists. Functional browser reproduction was blocked.
- **Evidence:** Source review; only a global Escape listener and `autoFocus` on Next/Finish are present.
- **Recommended Solution:** Use MUI `Dialog`/`Modal` focus management or add a tested focus trap, inert background, initial focus, and return-focus reference. Keep highlighted target visual-only while modal semantics remain correct.
- **Status:** Open
- **Verification Status:** Failed to build; browser verification blocked
- **Round 2 Evidence:** The attempted fix wraps the card in `FocusTrap`, but this installed `@mui/material` entry point has no such export. Typecheck and build fail, so focus containment/restoration cannot execute. The accessibility defect is not independently closed.

## QA-009

- **Classification:** Confirmed defect
- **Issue ID:** QA-009
- **Title:** Standalone timer completion is not guaranteed to create an In progress entry
- **Module:** Timers / editable statuses
- **Category:** Invalid state transition / configuration edge case
- **Severity:** Medium
- **Location:** `features/workspace/components/WorkspaceApp.tsx:503-507`, `features/workspace/hooks/useWorkspace.ts:84-86`
- **Description:** Settings permits renaming/deleting `In progress` when unused. Finishing a standalone timer then chooses any status that is neither Done nor Not started, or finally the first status. It may create a custom-status entry or select Done and fail the deliverable rule, contrary to “status In progress by design.”
- **Root Cause:** A required workflow status is stored in a freely editable list with no canonical status identity.
- **Preconditions:** Rename/delete In progress, leaving only Done/Not started or unrelated custom statuses; finish a standalone timer.
- **Reproduction Steps:** 1. Remove/rename In progress while unused. 2. Start a standalone timer for over one minute. 3. Finish it.
- **Expected Behavior:** Entry is created as canonical In progress, or Settings prevents removing the required semantic status.
- **Actual Behavior:** Fallback selects a different status or `addLog` rejects Done with blank output.
- **Evidence:** Status selection expression at line 505; editable Settings methods.
- **Recommended Solution:** Model semantic statuses with stable IDs, reserve In progress, or recreate/ask for the required status before completing the timer.
- **Status:** Open
- **Verification Status:** Failed (Round 2 import-boundary regression)
- **Round 2 Evidence:** Settings prevents renaming/deleting the three reserved names, but `validateWorkspace` accepts a backup whose statuses omit `In progress`. The new executed assertion expecting rejection fails. After such an import, standalone timer completion still falls back to a different status, so the fix is not invariant across supported import workflows.

## QA-010

- **Classification:** Potential risk
- **Issue ID:** QA-010
- **Title:** Timer creation and persistence are not transactional
- **Module:** Timer hook / workspace persistence
- **Category:** Race condition / interrupted session
- **Severity:** Medium
- **Location:** `features/workspace/hooks/useTimers.ts:27-48`, `features/workspace/components/WorkspaceApp.tsx:487-509`
- **Description:** `start` computes from captured `timers` rather than a functional update, so two different starts before a render can overwrite one another. Finishing writes workspace and removes the timer through separate React effects/localStorage keys; a crash or quota failure between them can lose or replay time.
- **Root Cause:** Timer list mutation and log-time application are separate non-transactional state/persistence operations.
- **Preconditions:** Rapid same-tick starts, abrupt termination during finish, or storage quota/write failure.
- **Reproduction Steps:** Trigger two `start` calls before rerender; or interrupt immediately after addTrackedTime/before both persistence effects complete.
- **Expected Behavior:** Both starts survive; finish is recoverable and at-most-once.
- **Actual Behavior:** Static code permits stale overwrite and split persistence. Normal pause/resume/reload unit tests pass.
- **Evidence:** `start` uses captured `timers` at line 44; workspace and timer writes occur in different hooks/effects.
- **Recommended Solution:** Use functional timer updates and persist a durable pending/consumed timer-session transaction ID with the workspace update.
- **Status:** Requires Review
- **Verification Status:** Blocked (Round 2 browser)
- **Round 2 Evidence:** `start` now reads and synchronously updates a latest-list ref, resolving the same-tick stale-array issue by inspection. Workspace application and timer removal remain separate persistence effects without a durable consumed-session ID; interruption/at-most-once behavior could not be exercised in a usable browser.

## QA-011

- **Classification:** Potential risk
- **Issue ID:** QA-011
- **Title:** CSV export does not neutralize spreadsheet formulas
- **Module:** CSV export
- **Category:** Security
- **Severity:** Medium
- **Location:** `features/workspace/lib/export.ts:6-11`
- **Description:** User-controlled task/project/output/notes values are quoted but not neutralized when starting with `=`, `+`, `-`, or `@`. Spreadsheet applications may evaluate these as formulas when the CSV is opened.
- **Root Cause:** CSV escaping handles delimiters/quotes, not spreadsheet formula injection.
- **Preconditions:** A local user or imported backup stores formula-like text and exports/opens CSV in a spreadsheet program.
- **Reproduction Steps:** Save a task such as `=HYPERLINK(...)`; export CSV; open in a spreadsheet with formula evaluation enabled.
- **Expected Behavior:** User text remains inert text.
- **Actual Behavior:** Output cell begins with the formula marker inside quotes. Office execution was not tested.
- **Evidence:** `csvCell` only doubles quotes and wraps the value.
- **Recommended Solution:** Prefix risky leading characters with an apostrophe/tab according to the target spreadsheet policy, and test round-trip/display behavior.
- **Status:** Requires Review
- **Verification Status:** Not Tested (Round 2; deliberately left open)
- **Round 2 Evidence:** `csvCell` remains unchanged and still only quotes delimiters/quotes. No spreadsheet application execution was in scope/available; the risk remains documented.

## QA-012

- **Classification:** Confirmed defect
- **Issue ID:** QA-012
- **Title:** Monthly week ranges are labeled Monday–Friday although calculations include Sunday
- **Module:** Monthly report UI tables
- **Category:** UI/UX inconsistency / date boundary
- **Severity:** Low
- **Location:** `features/workspace/components/WorkspaceApp.tsx:285-288`, `features/workspace/components/ReportTables.tsx:51`
- **Description:** Monthly buckets correctly include every log whose `monday(log.date)` matches the week, including Saturday/Sunday, but the displayed range ends at `addDays(week, 4)` and the column is labeled “Dates (Mon – Fri).”
- **Root Cause:** Labels retained a five-day workweek assumption after requirements standardized Mon–Sun.
- **Preconditions:** Monthly report with weekend work.
- **Reproduction Steps:** Add work on Sunday; open monthly table; compare included total with displayed range.
- **Expected Behavior:** Range and header say Mon–Sun and end at `week + 6`.
- **Actual Behavior:** Weekend hours are counted under a row visually labeled only through Friday.
- **Evidence:** Source lines above; date tests confirm Monday/Sunday grouping.
- **Recommended Solution:** Use `addDays(week, 6)` and rename the header to “Dates (Mon – Sun).”
- **Status:** Resolved
- **Verification Status:** Blocked (browser); source correction confirmed
- **Round 2 Evidence:** The table header now says `Dates (Mon – Sun)` and the range ends at `addDays(week, 6)`. Browser rendering could not be executed because the application is not servable.

## QA-013

- **Classification:** Potential risk
- **Issue ID:** QA-013
- **Title:** Onboarding card can overflow short mobile viewports and highlights only the menu trigger
- **Module:** Onboarding responsive layout
- **Category:** Responsive UX
- **Severity:** Low
- **Location:** `features/workspace/components/OnboardingTour.tsx:73-84`, `features/workspace/components/OnboardingTour.tsx:91-101`
- **Description:** On phones, every unavailable navigation target falls back to the same menu button without opening the drawer. The card is bottom-pinned but has no `maxHeight` or overflow region, so short landscape/keyboard viewports may hide controls.
- **Root Cause:** Compact placement does not account for content taller than available viewport, and the tour does not coordinate drawer/page navigation.
- **Preconditions:** Phone/landscape/small-height viewport; tour steps for Projects/Action Plans/Reports/Recycle Bin/Settings.
- **Reproduction Steps:** Run the tour at a short phone viewport and inspect target/highlight/control visibility.
- **Expected Behavior:** Each step highlights the relevant visible UI and controls remain reachable.
- **Actual Behavior:** Static code reuses `[data-tour="menu-button"]` and lacks vertical overflow constraints. Browser verification was blocked.
- **Evidence:** Step target arrays and compact placement code.
- **Recommended Solution:** Open/close the mobile drawer per relevant step or use a purposeful navigation overview step; constrain the card with safe-area-aware `maxHeight` and internal scrolling.
- **Status:** Requires Review
- **Verification Status:** Blocked (Round 2 browser)
- **Round 2 Evidence:** The card now has a safe viewport `maxHeight` and vertical scrolling. Phone steps still fall back to highlighting the menu trigger instead of opening the relevant drawer destination. Phone/landscape execution was blocked by the compile/server failures.

## QA-014

- **Classification:** Suggestion
- **Issue ID:** QA-014
- **Title:** Large workspaces render and clone full collections without profiling or virtualization
- **Module:** Workspace UI / storage
- **Category:** Performance
- **Severity:** Low
- **Location:** `features/workspace/model.ts:75`, `features/workspace/hooks/useWorkspace.ts:48`, `features/workspace/components/WorkspaceApp.tsx:420-421`
- **Description:** Supported limits reach 10,000 logs, 500 projects, 1,000 trash items, and roughly 5 MB localStorage. Each update `structuredClone`s and validates the whole workspace; multiple views sort/filter/map entire collections; large tables are not virtualized.
- **Root Cause:** Limits grew beyond the original in-memory/full-render architecture without performance budgets.
- **Preconditions:** Workspace near schema/localStorage limits.
- **Reproduction Steps:** Populate near limits and profile entry edits, filters, reports, Recycle Bin, and persistence.
- **Expected Behavior:** Responsive interaction and reliable save near supported limits.
- **Actual Behavior:** Not profiled because browser launch was blocked; architecture indicates avoidable O(n) cloning/validation/rendering on common actions.
- **Evidence:** Schema limits and full-clone update path.
- **Recommended Solution:** Add large-fixture performance tests, paginate/virtualize long tables, and measure serialization/validation latency before deciding whether to lower limits or normalize state.
- **Status:** Requires Review
- **Verification Status:** Blocked (Round 2; deliberately left open)
- **Round 2 Evidence:** No virtualization or performance budget was added. Large-workspace profiling could not run because the application could not be served.

## QA-015

- **Classification:** Suggestion
- **Issue ID:** QA-015
- **Title:** Tour highlight animates `all` properties
- **Module:** Onboarding UI
- **Category:** Animation / maintainability
- **Severity:** Low
- **Location:** `features/workspace/components/OnboardingTour.tsx:90`
- **Description:** The highlight uses `transition: all .2s ease`, which can animate unintended layout/paint properties.
- **Root Cause:** Broad transition shorthand.
- **Preconditions:** Tour moves between targets.
- **Reproduction Steps:** Inspect computed transition while advancing steps.
- **Expected Behavior:** Only intended positional/size/opacity properties transition; reduced motion remains honored.
- **Actual Behavior:** All animatable properties are eligible. Global reduced-motion CSS does mitigate motion preference.
- **Evidence:** Source line 90; global reduced-motion rule in `AppProviders.tsx:97`.
- **Recommended Solution:** List `top, left, width, height` explicitly, or animate a compositor-friendly transform/opacity representation.
- **Status:** Resolved
- **Verification Status:** Blocked (browser); source correction confirmed
- **Round 2 Evidence:** The highlight transition now explicitly lists `top`, `left`, `width`, and `height`. Visual/computed-style verification could not run because the onboarding component does not compile.
