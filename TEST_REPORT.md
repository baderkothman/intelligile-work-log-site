# Independent QA Test Report

## Scope

Independent release-readiness review of the uncommitted implementation for onboarding, collapsible filters, nested project creation, project codes, Done/deliverable rules, counted hours, timers, context-specific creation, and the 72-hour Recycle Bin. The review used the actual `git diff HEAD`, every untracked implementation file from `git status`, the surrounding application code, installed Next.js 16 documentation, existing tests, and new isolated requirement tests. `IMPLEMENTATION_SUMMARY.md` was not used as evidence and was not edited.

The whole-application audit included calculations, imports/exports, plans, timer persistence, delete/restore dependencies, validation, localStorage behavior, cross-tab behavior, security, accessibility, responsive code paths, and large-workspace risks.

## Environment

- Repository: `/Users/baderothman/Downloads/intelligile-work-log-site`
- Date/time zone: 2026-12-02, Asia/Beirut
- OS/kernel: Darwin 27.0.0, arm64 (`Darwin Baders-MacBook-Pro.local 27.0.0`)
- Node.js: v24.18.0
- npm: 12.0.0
- Next.js: 16.4.6 (reported by `next build`)
- Test runner: Vitest 5.1.1
- Browser: BLOCKED. The sandbox denied both `0.0.0.0:3000` and `127.0.0.1:3100` with `listen EPERM`, so no browser could connect to the app.
- Lint: no `lint` script and no repository ESLint configuration were found.

## Methodology

1. Read `AGENTS.md`, then the installed Next.js client-component documentation at `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md` before judging Next-specific code.
2. Inspected `git status`, `git diff HEAD`, all untracked implementation files, and relevant unchanged modules.
3. Traced workspace mutation, localStorage, validation, aggregation, report/export, timer, route, dialog, plan, and trash relationships.
4. Added `features/workspace/lib/release-requirements.test.ts` using only synthetic workspaces and injected timestamps. No application source was modified.
5. Ran the required typecheck, full Vitest suite, production build, and two real dev-server launch attempts.
6. Reviewed responsive and accessibility code against current Web Interface Guidelines. Browser-only assertions remain BLOCKED.

## Requirements Coverage Matrix

| Requirement | Coverage | Result | Key evidence |
|---|---|---:|---|
| 2.1 Onboarding tour | Persistence unit test; source review; browser launch attempted | BLOCKED | UI could not run; persistence passes; focus containment defect in `OnboardingTour.tsx` |
| 2.2 Collapsible filters | Existing filter unit test; source review | BLOCKED | Collapse interaction and layouts require browser |
| 2.3 Create project from Daily Log | Source/data-flow review | BLOCKED | Nested dialog path identified; could not execute UI |
| 2.4 Unique project codes | New pure tests; validation/cross-tab review | FAIL | Generator/editor checks pass; data boundary and cross-tab uniqueness fail |
| 2.5 Done requires deliverables | New pure tests; import/restore/rename review | FAIL | Direct write rule passes; JSON validation, restore, and status rename bypass it |
| 2.6 Counted hours | New and existing unit tests; every aggregation/export site reviewed | FAIL | Core sums pass; monthly Word report data crashes |
| 2.7 Existing-entry timers | New and existing timer tests; persistence review | FAIL | Accumulation passes; multi-tab duplicate/lost-update guarantee is absent |
| 2.8 Context creation buttons | Source mapping review | BLOCKED | Exact mapping exists, but no executable browser verification |
| 2.9 Recycle Bin | New exact-boundary/delete/restore tests; hook review | FAIL | Core retention passes; restore invariant and relationship integrity defects remain |

## Mandatory Test Cases

### TC-001 — First-time onboarding

- Steps: Clear `intelligile.onboarding.v1`; load the app; advance through all steps; verify highlighted Daily Log, Projects, Action Plan, and timer controls.
- Expected: Interactive tour appears once with working Next/Previous/Skip/Finish and meaningful highlights at all widths.
- Actual: Source contains nine steps and controls. The app could not be launched because both allowed bind attempts returned `EPERM`.
- Result: **BLOCKED**
- Evidence: `OnboardingTour.tsx:13-22,87-101`; dev-server launch output.

### TC-002 — Onboarding completion persistence

- Steps: Use isolated in-memory localStorage; check incomplete; call completion at a fixed time; re-read; reset.
- Expected: `intelligile.onboarding.v1` persists completion and reset removes it.
- Actual: Stored `{version:1, completedAt:...}` and reset returned to incomplete.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — “persists completion per browser profile and can reset it for replay”.

### TC-003 — Restart tour

- Steps: Open Settings; choose Restart guided tour; verify tour starts and can finish again.
- Expected: Tour reopens and completion is persisted again.
- Actual: Static path exists (`resetOnboarding(); setTourOpen(true)`), but interaction was not executable.
- Result: **BLOCKED**
- Evidence: `WorkspaceApp.tsx:558`; server `EPERM`.

### TC-004 — Filter collapse/expand

- Steps: On every required page, toggle Show/Hide filters and inspect layout.
- Expected: Controls collapse/expand without layout problems.
- Actual: `Collapse`, `aria-expanded`, and a shared saved preference are present; no browser execution was possible.
- Result: **BLOCKED**
- Evidence: `WorkFilters.tsx:42-100`.

### TC-005 — Active filter preservation/count

- Steps: Select filters, collapse, navigate pages, return, and clear chips.
- Expected: Selections stay applied and count/chips remain accurate.
- Actual: Shared React state and active-count code exist; cross-page interaction was not run.
- Result: **BLOCKED**
- Evidence: `WorkspaceApp.tsx:413-421`; `WorkFilters.tsx:61-80`; existing `workFilters.test.ts` covers filter intersection only.

### TC-006 — Project creation from Daily Log

- Steps: Open New entry; choose “+ Create Project”; create project; return to entry.
- Expected: No navigation; one project created and auto-selected.
- Actual: Static callback/data flow is present, but UI was not run.
- Result: **BLOCKED**
- Evidence: `EntryDialogs.tsx:121-137`; `WorkspaceApp.tsx:465-474`.

### TC-007 — Entry form data preservation

- Steps: Fill every entry field; open nested project dialog; cancel and repeat with success.
- Expected: All typed values survive and new project is selected.
- Actual: Values are React state and nested dialog is a sibling, but browser verification was blocked.
- Result: **BLOCKED**
- Evidence: `EntryDialogs.tsx:80-90,116-138`.

### TC-008 — Automatic project code

- Steps: Generate codes with used Internal/External/Admin codes, including mixed case.
- Expected: Unique `INT-NN`, `EXT-NN`, `ADM-NN` codes.
- Actual: Returned `INT-03`, `EXT-04`, and `ADM-01` in executed tests.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — “generates type-specific, normalized unique codes”.

### TC-009 — Code editing

- Steps: Normalize an edited code and validate legal/illegal/duplicate forms.
- Expected: Uppercase normalized code; clear validation; existing code can remain unchanged.
- Actual: Normalization and duplicate message passed pure tests; unchanged-code behavior confirmed by source.
- Result: **PASS**
- Evidence: `release-requirements.test.ts`; `projectCode.ts:27-34`; `useWorkspace.ts:69-76`.

### TC-010 — Duplicate code prevention

- Steps: Inject case-insensitive duplicate codes at workspace boundary; inspect simultaneous creation/cross-tab path.
- Expected: All duplicate codes rejected atomically, including concurrent creation.
- Actual: `validateWorkspace` accepted duplicate codes. Workspace has no `storage` event reconciliation, so separate tabs can validate and overwrite from stale snapshots.
- Result: **FAIL**
- Evidence: failing test “rejects duplicate codes at the workspace data boundary”; `validation.ts:6-23`; `useWorkspace.ts:24-48`.

### TC-011 — Done with deliverables

- Steps: Validate Done with non-empty output, including case-insensitive status.
- Expected: Accepted.
- Actual: Accepted.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — “requires a non-whitespace deliverable for Done writes”.

### TC-012 — Done without deliverables

- Steps: Validate Done with whitespace output through `assertLogRules`.
- Expected: Rejected with clear message.
- Actual: Rejected with `Add the outputs or deliverables before marking this entry Done.`
- Result: **PASS** for the direct data-layer function; bypasses are recorded under TC-026/029.
- Evidence: same test; `logRules.ts:4-14`.

### TC-013 — Weekly hours across statuses and outputs

- Steps: Sum mixed statuses; inspect dashboards/tables/charts/PPT/Word sites; execute template tests.
- Expected: Not started excluded everywhere and all report exports complete.
- Actual: Core sums and weekly deck logic use `loggedHours`/`sumHours`; however `monthlyReportData` crashes while sorting allocation rows because it calls `loggedHours` on `{project,hours}`.
- Result: **FAIL**
- Evidence: `template-export.test.ts` suite crash; `template-export.ts:109`; typecheck errors TS2741.

### TC-014 — Not started excluded

- Steps: Sum a 7.5h mixed-case/whitespace Not started record with active work; then change status.
- Expected: 7.5h excluded while Not started and counted after status change without changing stored hours.
- Actual: Totals changed from 2.5h to 10h while stored 7.5h remained intact.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — “excludes Not started hours and preserves recorded hours”.

### TC-015 — Existing logs updated by timers

- Steps: Add a synthetic timer session to an existing Not started log.
- Expected: Same log object identity fields/status preserved; only hours/trackedMs change.
- Actual: Non-time fields and Not started status remained unchanged; hours/trackedMs updated.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — existing-entry timer tests.

### TC-016 — Duplicate log prevention

- Steps: Review double-finish and multi-tab execution paths.
- Expected: At-most-once update across double clicks, tabs, undo, and reload.
- Actual: In-instance `finishing` guard exists, but it is per React instance; workspace has no cross-tab synchronization/CAS. Two tabs can finish from stale state and last-writer-wins can duplicate or lose updates.
- Result: **FAIL**
- Evidence: `WorkspaceApp.tsx:485-507`; `useWorkspace.ts:24-48`; no workspace `storage` listener.

### TC-017 — Multiple timer sessions

- Steps: Add two 20-minute sessions and a 10+40 minute sequence.
- Expected: Sessions accumulate through rounding boundaries without creating a second log.
- Actual: 40 minutes produced one 0.5h tracked share; 50 minutes produced 1h, preserving the manual base.
- Result: **PASS**
- Evidence: two executed timer tests in `release-requirements.test.ts`.

### TC-018 — Interrupted timer sessions

- Steps: Start, pause, resume, serialize/parse stored timer, and compute elapsed after interruption.
- Expected: `elapsedMs` and `runningSince` preserve time through reload/navigation.
- Actual: Existing timer lifecycle/parse tests passed.
- Result: **PASS**
- Evidence: `timers.test.ts` — lifecycle and parse tests; 141 passing tests overall.

### TC-019 — Action plan entry creation

- Steps: Use Week and Month “New action”; save; verify only plan storage changes.
- Expected: Action-plan dialog opens and saves to correct plan.
- Actual: Source mapping is correct, but the UI was not executable.
- Result: **BLOCKED**
- Evidence: `WorkspaceApp.tsx:448-454,558`; `ActionPlanView.tsx:109,136-152`.

### TC-020 — Context-specific buttons

- Steps: Visit every desktop/mobile route and inspect header/FAB and opened dialog.
- Expected: Exact labels/dialogs from requirement; none on report/bin/settings/guide routes.
- Actual: Static mapping exactly matches the requirement. Runtime desktop/mobile verification was blocked.
- Result: **BLOCKED**
- Evidence: `WorkspaceApp.tsx:448-454,565`.

### TC-021 — Delete confirmation/cancel

- Steps: Delete log/project/action; verify named item, Cancel, Delete, and no mutation on Cancel.
- Expected: Named confirmation and reversible cancel.
- Actual: Named bodies and MUI confirmation dialog exist; no UI execution.
- Result: **BLOCKED**
- Evidence: `WorkspaceApp.tsx:461,525-542,565`.

### TC-022 — Soft delete

- Steps: Delete a synthetic log at injected time.
- Expected: Remove from active logs; add full record to `workspace.trash`.
- Actual: Record moved with label, timestamp, and complete payload.
- Result: **PASS**
- Evidence: `release-requirements.test.ts` — “soft-deletes a log…”.

### TC-023 — Restore

- Steps: Restore a non-expired synthetic log and test missing/in-bin project conflicts.
- Expected: Valid log restored intact; invalid relationships rejected clearly.
- Actual: Valid restore and both project conflict messages passed.
- Result: **PASS**
- Evidence: Recycle Bin tests in `release-requirements.test.ts`.

### TC-024 — Expiry after exactly 72 hours

- Steps: Inject `deletedAt`; test `72h-1ms` and exactly `72h`; purge at both times.
- Expected: Live before boundary; expired and purged exactly at boundary.
- Actual: Passed.
- Result: **PASS**
- Evidence: “expires at exactly 72 hours…” test; `TRASH_RETENTION_MS` used directly.

### TC-025 — Deleted data excluded

- Steps: Compare `sumHours` before/after soft delete.
- Expected: Deleted log immediately leaves totals.
- Actual: Total decreased by exactly the deleted log’s counted hours.
- Result: **PASS**
- Evidence: “soft-deletes a log, excludes it from active totals…” test.

### TC-026 — Integrity after restore

- Steps: Restore valid relationships, missing project plans, and a Done/blank-output trash log.
- Expected: Valid data restored; conflicts repaired/rejected; Done invariant enforced.
- Actual: Valid and missing-project plan paths work, but Done with whitespace output restores successfully.
- Result: **FAIL**
- Evidence: failing test “enforces Done deliverables when restoring a log”; `trash.ts:72-80`.

### TC-027 — Existing-functionality regression

- Steps: Run all tests covering reports, CSV/JSON, templates, plans, carry-over, routes, timers, sorting, and undo source path.
- Expected: Full suite passes; old backup without `trash`/`trackedMs` remains compatible.
- Actual: Old-backup compatibility passed. Full suite failed: monthly template suite crashed; Settings deletion uses a stale undo API and cannot restore; five new invariant tests failed.
- Result: **FAIL**
- Evidence: `npm test`: 11 files passed, 2 failed; 141 tests passed, 5 failed; `WorkspaceApp.tsx:546`.

### TC-028 — Responsive layouts

- Steps: Exercise phone, tablet, and desktop widths in a real browser.
- Expected: No overflow/occlusion; correct buttons/FAB/tour layout.
- Actual: Not executed because the app could not bind to a local port. Source uses responsive MUI breakpoints, safe-area insets, and table containers; tour short-viewport overflow remains a risk.
- Result: **BLOCKED**
- Evidence: both dev-server attempts returned `listen EPERM`.

### TC-029 — Security and authorization

- Steps: Import malformed/tampered JSON; test duplicate IDs/codes, orphan relationships, oversized backup, XSS-shaped text paths, and localStorage model.
- Expected: Tampering rejected; user text rendered/escaped safely; oversized data rejected; no false authorization claims.
- Actual: Malformed, oversized, and missing-log-project backups are rejected. Tampered Done/blank output, duplicate project codes, duplicate IDs, and orphan plan project references are accepted. React rendering and XML escaping mitigate direct stored XSS; CSV formula injection remains a risk. No accounts/authorization exist by product design.
- Result: **FAIL**
- Evidence: five failing requirement tests; `validation.ts:6-23`; `export.ts:27`; `csvCell` in `export.ts:6`.

### TC-030 — Production build

- Steps: Run `npm run build`.
- Expected: Optimized production build and TypeScript validation succeed.
- Actual: Turbopack compiled, then TypeScript failed with eight errors. No production artifact was accepted.
- Result: **FAIL**
- Evidence: build output; missing `outputRequired`, stale undo signature, and invalid template allocation sort.

## Defects Found

See `LOGIC_AUDIT.md` for full reproduction details and recommendations. Release-blocking/high-impact confirmed defects:

- QA-001: Typecheck and production build fail.
- QA-002: Monthly Word report data generation crashes.
- QA-003: Done/deliverable rule is bypassable through validated import, restore, and status rename.
- QA-004: Cross-tab workspace updates are last-writer-wins, invalidating simultaneous uniqueness and at-most-once guarantees.
- QA-005: Workspace validation accepts duplicate codes/IDs and orphan plan references.

## Regression and Command Results

### Typecheck

- Command: `npm run typecheck`
- Result: **FAIL**
- Summary: eight TypeScript errors:
  - `WorkspaceApp.tsx:522` and `:556`: `outputRequired` not found.
  - `WorkspaceApp.tsx:546`: three implicit-`any` errors and old three-argument call to two-argument `offerUndo`.
  - `template-export.ts:109`: two TS2741 errors from passing allocation objects without `status` to `loggedHours`.

### Vitest

- Command: `npm test`
- Result: **FAIL**
- Files: 11 passed, 2 failed (13 total).
- Tests: 141 passed, 5 failed (146 executed assertions; the template-export file crashed during module initialization and reported 0 tests).
- New QA tests: 18 total, 13 passed, 5 failed.
- Failure summary: monthly template import-time crash; Done validation bypass; duplicate code acceptance; restore bypass; duplicate ID/orphan plan acceptance.
- Coverage: no coverage script/provider is configured, so line/branch coverage is not measurable.

### Lint

- Result: **NOT AVAILABLE**
- Evidence: `package.json` has no `lint` script and `rg --files -g '*eslint*' -g '!node_modules'` found no configuration.

### Production build

- Command: `npm run build`
- Result: **FAIL**
- Summary: Next.js 16.4.6/Turbopack compilation completed in about 2.0s; TypeScript phase failed with the same eight errors.

### App/browser execution

- Commands:
  - `npm run dev` → `listen EPERM 0.0.0.0:3000`
  - `npm run dev -- -H 127.0.0.1 -p 3100` → `listen EPERM 127.0.0.1:3100`
- Result: **BLOCKED**
- Consequence: no browser, phone/tablet/desktop viewport, keyboard, focus, download, or live localStorage multi-tab E2E could be executed.

## Remaining Risks and Limitations

- UI interactions and visual layout are not functionally verified because the sandbox blocks local server sockets.
- Multi-tab races are established by source architecture (no workspace storage listener/CAS) but were not executed in two browser tabs.
- Downloaded PPTX/DOCX generation could not be end-to-end opened in Office; unit template filling is the available check and currently crashes for monthly data.
- Large-workspace performance near localStorage limits was reviewed statically, not profiled in a browser.
- Accessibility findings for onboarding focus containment are source-confirmed but keyboard reproduction is blocked.
- The app has no backend, accounts, or authorization by design; “authorization” testing is limited to local data-boundary integrity.

## Final Release-Readiness Assessment

**NOT READY**

The production build and typecheck fail, the full test suite fails, monthly report export crashes, and key business invariants are bypassable through import/restore/settings. Cross-tab behavior also does not satisfy the simultaneous-creation or at-most-once timer guarantees. Browser E2E is additionally blocked, so responsive and focus behavior cannot be signed off. The High-severity defects in `LOGIC_AUDIT.md` must be fixed and all gates rerun before release.

## Mandatory TC Totals

- PASS: 13
- FAIL: 7
- BLOCKED: 10
- Total: 30

---

# Round 2 — Phase 5 Regression

## Scope and evidence policy

Round 1 above is retained unchanged. Round 2 re-read `AGENTS.md`, the prior reports, the actual `git diff HEAD`, every untracked implementation file, the installed Next.js client-component guide, and the developer's defect-resolution table only as a pointer. Application source was not edited. The QA-only test file was updated to accept the repaired consolidated duplicate-ID message and extended with project/action-plan dependency and required timer-status import checks.

PASS below means an indicated check actually executed. Browser-dependent checks are BLOCKED even where source inspection looks correct. No localStorage profile or test data was injected because no browser reached a rendered application.

## Round 2 command results

| Check | Command | Result | Executed evidence |
|---|---|---:|---|
| TypeScript | `npm run typecheck` | **FAIL** | Exit 1; one TS2305 diagnostic: `@mui/material` has no exported member `FocusTrap` at `OnboardingTour.tsx:4`. |
| Vitest (initial) | `npm test` | **FAIL** | 13 files: 12 passed, 1 failed; 160 tests: 156 passed, 4 failed. One failure was an obsolete expected error string. |
| Vitest (final QA suite) | `npm test` | **FAIL** | 13 files: 12 passed, 1 failed; 162 tests: 158 passed, 4 failed. QA file: 20 tests, 16 passed, 4 failed. Failures: imported Done/blank output accepted, Done/blank trash restore accepted, orphan plan reference accepted, imported workspace without `In progress` accepted. |
| Production build | `npm run build` | **FAIL** | Exit 1; Turbopack reports two client/SSR missing-export errors for `FocusTrap`; no production artifact accepted. |
| Lint | script/config discovery | **NOT AVAILABLE** | No `lint` script and no repository ESLint configuration. This is not counted as PASS. |
| Patch hygiene | `git diff --check` | **PASS** | Exit 0. |

## Browser execution attempts

- `npm run dev -- --hostname 127.0.0.1 --port 3100`: server announced Ready, then exited 1 with `TurbopackInternalError: unable to start FSEvent stream`.
- `npm run dev -- --webpack --hostname 127.0.0.1 --port 3100`: server announced Ready but repeatedly emitted `Watchpack Error (watcher): Error: EMFILE: too many open files, watch`; `curl --max-time 15 http://127.0.0.1:3100/` timed out with 0 bytes.
- Computer-use browser: creating an isolated Chrome session returned `The browser access host is unavailable`.
- Playwright probe: `npm exec --yes playwright -- --version` failed before execution with npm cache `EPERM` on `/Users/baderothman/.npm/_cacache/tmp/***` (root-owned cache files).
- Installed Google Chrome was attempted twice with fresh `mktemp` profiles, headless mode, and remote debugging. Both processes exited 1 immediately with no stderr/stdout. The application URL was therefore never rendered.
- Phone `390x844`, tablet `768x1024`, and desktop `1440x900` viewports, onboarding focus cycling, filter collapse, nested project creation, timer completion, confirmation dialogs, Recycle Bin restore/72-hour localStorage expiry, multi-tab races, and browser localStorage tampering are **BLOCKED** by the above failures.

## Round 2 mandatory test-case matrix

| TC | Round 2 result | Evidence / blocker |
|---|---:|---|
| TC-001 First-time onboarding | **BLOCKED** | App does not compile/serve; no tour could render. |
| TC-002 Onboarding persistence | **PASS** | Executed onboarding localStorage unit test passed. |
| TC-003 Restart tour | **BLOCKED** | Settings/tour interaction could not render. |
| TC-004 Filter collapse/expand | **BLOCKED** | Real-browser interaction at required widths could not run. |
| TC-005 Filter preservation/count | **BLOCKED** | Real-browser collapse/navigation/chip flow could not run. |
| TC-006 Nested project creation | **BLOCKED** | Entry/project dialogs could not render. |
| TC-007 Entry form preservation | **BLOCKED** | Cancel/success nested-dialog paths could not run. |
| TC-008 Automatic project code | **PASS** | Executed generator regression passed. |
| TC-009 Code editing | **PASS** | Executed normalization/duplicate checks passed. |
| TC-010 Duplicate code prevention | **FAIL** | Data-boundary duplicate-code test passes, but simultaneous cross-tab writes still have no revision/CAS and cannot meet the full criterion. |
| TC-011 Done with deliverables | **PASS** | Executed direct rule test accepts case-insensitive Done with output. |
| TC-012 Done without deliverables | **PASS** | Executed direct rule rejects whitespace output; import/restore exceptions remain under TC-026/029. |
| TC-013 Weekly/monthly counted hours | **PASS** | Full template-export suite now imports and passes; prior monthly allocation crash is fixed. |
| TC-014 Not started excluded | **PASS** | Executed counted-hours regression passed. |
| TC-015 Timer on existing log | **BLOCKED** | Pure accumulation tests pass, but the required real UI flow could not run. |
| TC-016 Duplicate timer application | **FAIL** | In-instance guard remains; no durable consumed-session transaction or cross-tab CAS exists. |
| TC-017 Multiple timer sessions | **BLOCKED** | Unit accumulation passes, but requested browser execution could not run. |
| TC-018 Interrupted timer session | **BLOCKED** | Existing lifecycle tests pass, but reload/navigation browser execution could not run. |
| TC-019 Action-plan creation | **BLOCKED** | Week/month dialog and saved-plan isolation could not run. |
| TC-020 Context-specific buttons | **BLOCKED** | Desktop/mobile header and FAB mapping could not be executed. |
| TC-021 Delete confirmation/cancel | **BLOCKED** | Named dialog, Cancel, and Delete behavior could not run. |
| TC-022 Soft delete | **PASS** | Executed synthetic trash test moves the complete log and removes it from active totals. |
| TC-023 Restore | **PASS** | Executed valid restore and missing/in-bin project conflict tests passed. |
| TC-024 Exact 72-hour expiry | **PASS** | Executed boundary test passes at `72h-1ms` and exactly 72h. Browser localStorage injection/reload is blocked. |
| TC-025 Deleted data excluded | **PASS** | Executed total-before/after test passed. |
| TC-026 Integrity after restore | **FAIL** | Executed Done/blank-output restore assertion still fails by deliberate product decision. |
| TC-027 Existing-functionality regression | **FAIL** | Full Vitest suite has 4 failures; typecheck/build also fail. |
| TC-028 Responsive layouts | **BLOCKED** | None of the three required viewports reached a rendered page. |
| TC-029 Security/tampering | **FAIL** | Executed tampering tests confirm Done/blank import, orphan plan references, and missing `In progress` are accepted. Browser localStorage tampering is blocked. |
| TC-030 Production build | **FAIL** | Executed build fails on the invalid `FocusTrap` export. |

## Round 2 defect disposition

- Repaired and executed: QA-002 monthly report crash; QA-005 duplicate codes/IDs portion; QA-007 project deletion with plan references.
- Repaired in source but runtime verification blocked: QA-006 Settings undo, QA-012 Mon–Sun labeling, QA-015 explicit tour transitions.
- Still open/Requires Review by stated decision: QA-003 JSON/Recycle Bin Done-rule exceptions; QA-004 simultaneous writes; QA-005 orphan plan references; QA-010 split timer persistence; QA-011 CSV formula injection; QA-014 large-workspace performance.
- Newly exposed by the fixes: QA-001 remains Critical because the `FocusTrap` import breaks typecheck/build and prevents all browser testing; QA-008 cannot be closed because its attempted focus fix does not compile; QA-009 remains open because imported workspaces can remove the reserved `In progress` status.
- QA-013 is partially improved (`maxHeight`/scroll), but phone steps still highlight the menu trigger rather than the relevant drawer destination and runtime verification is blocked.

## Round 2 final release-readiness decision

**NOT READY**

Release is rejected because typecheck and production build fail, the full automated suite fails 4 of 162 tests, a supported import can remove the required timer status, high-severity import/restore/orphan/cross-tab decisions remain open, and none of the mandatory real-browser acceptance flows could be executed. The browser blockade is partly environmental, but the invalid MUI import is an application defect independently sufficient to stop release.

## Round 2 totals

- Mandatory TCs: **11 PASS / 6 FAIL / 13 BLOCKED** (30 total).
- Automated assertions: **158 PASS / 4 FAIL** (162 total across 13 files).
- Open defects by severity: **1 Critical / 3 High / 4 Medium / 2 Low** (10 open or Requires Review).
- Release decision: **NOT READY**.

---

# Round 3 — Phase 5 Regression

## Scope and evidence policy

Round 3 re-read `AGENTS.md`, Rounds 1–2, `LOGIC_AUDIT.md`, the installed Next.js client-component documentation, and the real working-tree diff. No application source was edited. The QA-only test was updated to match the new supported-import design: a legacy workspace without `In progress` is accepted so timer completion can repair it. PASS below is used only for an executed check. Browser-dependent cases are BLOCKED even when source inspection is favorable.

## Round 3 command results

| Check | Command | Result | Executed evidence |
|---|---|---:|---|
| TypeScript | `npm run typecheck` | **PASS** | Exit 0; no diagnostics. |
| Vitest | `npm test` | **FAIL** | 13 files: 12 passed, 1 failed. 162 tests: 159 passed, 3 failed. Failures are the deliberately open Done-import, Done-restore, and orphan-plan assertions. |
| Production build | `ulimit -n 10240; npm run build` | **PASS** | Exit 0; Next.js 16.4.6/Turbopack compiled, TypeScript completed, and 17 static pages were generated. |
| Lint | script/config discovery | **NOT AVAILABLE** | `package.json` has no `lint` script; repository search found no ESLint configuration. Not counted as PASS. |
| Patch hygiene | `git diff --check` | **PASS** | Exit 0. |

## Production-server and browser result

`ulimit -n 10240; npm start -- --hostname 127.0.0.1 --port 3100` reached Ready, and `curl http://127.0.0.1:3100/` returned the application HTML. This removed the Round 2 file-watcher/server blocker.

Browser automation is nevertheless **BLOCKED** by the host:

- Installed Google Chrome launched through isolated Playwright profiles and aborted before a page was created.
- `playwright-core` and Chromium were installed under private `/tmp` directories with a private npm cache and `PLAYWRIGHT_BROWSERS_PATH`; Chromium aborted with `FATAL ... MachPortRendezvousServer ... Permission denied (1100)`.
- A privately downloaded Playwright Firefox fallback also aborted immediately with `SIGABRT`.
- The computer-use in-app browser returned `The browser access host is unavailable`.

Therefore no rendered-page click, keyboard, viewport, or live localStorage-reload flow can honestly be marked PASS in this round. The prepared isolated browser harness did not reach its first test.

## Round 3 mandatory test-case matrix

| TC | Round 3 result | Executed evidence or exact blocker |
|---|---:|---|
| TC-001 First-time onboarding | **BLOCKED** | No browser process could create a page; nine-step tour/highlights were not executed. |
| TC-002 Onboarding persistence | **PASS** | Executed localStorage unit assertion passed. |
| TC-003 Restart tour | **BLOCKED** | Settings interaction could not execute. |
| TC-004 Filter collapse/expand | **BLOCKED** | Real UI collapse at required viewports could not execute. |
| TC-005 Filter preservation/count | **BLOCKED** | Navigation/chip/count flow could not execute. |
| TC-006 Nested project creation | **BLOCKED** | Daily-entry/project dialog interaction could not execute. |
| TC-007 Entry form preservation | **BLOCKED** | Cancel and successful nested-dialog paths could not execute. |
| TC-008 Automatic project code | **PASS** | Executed generator regression passed. |
| TC-009 Code editing | **PASS** | Executed normalization and case-insensitive duplicate checks passed. |
| TC-010 Duplicate code prevention | **BLOCKED** | Executed data-boundary duplicate rejection passed; simultaneous cross-tab behavior remains Requires Review and could not execute. |
| TC-011 Done with deliverables | **PASS** | Executed direct-rule assertion accepted case-insensitive Done with output. |
| TC-012 Done without deliverables | **PASS** | Executed direct write-rule assertion rejected whitespace output; compatibility exceptions remain under TC-026/029. |
| TC-013 Counted hours/report exports | **PASS** | Executed hours and full template-export regressions passed; prior monthly crash did not recur. |
| TC-014 Not started excluded | **PASS** | Executed regression returned 2.5h before and 10h after status change while preserving stored hours. |
| TC-015 Timer on existing log | **BLOCKED** | Pure accumulation assertions passed, but the mandated existing-log browser flow did not execute. |
| TC-016 Duplicate timer application | **BLOCKED** | In-instance guard is present; two-tab/double-finish browser execution was unavailable. Cross-tab durability remains Requires Review. |
| TC-017 Multiple timer sessions | **BLOCKED** | Pure two-session accumulation passed; the requested browser flow did not execute. |
| TC-018 Interrupted timer session | **BLOCKED** | Lifecycle/parse unit tests passed; reload/navigation browser execution did not. |
| TC-019 Action-plan creation | **BLOCKED** | Week/month New action dialogs could not execute. |
| TC-020 Context-specific buttons | **BLOCKED** | Desktop/mobile label and opened-dialog mapping could not execute. |
| TC-021 Delete confirmation/cancel | **BLOCKED** | Named confirmation, Cancel, and Delete interactions could not execute. |
| TC-022 Soft delete | **PASS** | Executed synthetic regression moved the full log to trash and removed it from active logs. |
| TC-023 Restore | **PASS** | Executed valid restore and missing/in-bin dependency checks passed. |
| TC-024 Exact 72-hour expiry | **BLOCKED** | Exact-boundary pure test passed, but the specifically requested `deletedAt` localStorage injection and reload could not execute in a browser. |
| TC-025 Deleted data excluded | **PASS** | Executed totals assertion passed. |
| TC-026 Integrity after restore | **FAIL** | Executed assertion proves Done/blank-output trash data restores successfully; retained as an explicit compatibility decision. |
| TC-027 Existing-functionality regression | **FAIL** | Full executed suite remains red: 159/162 assertions passed and 3 failed. |
| TC-028 Responsive layouts | **BLOCKED** | `390x844`, `768x1024`, and `1440x900` could not reach a rendered browser page. |
| TC-029 Security/tampering | **FAIL** | Executed tests prove validated import accepts Done/blank output and orphan plan references. Live tampered-localStorage reload was browser-blocked. |
| TC-030 Production build | **PASS** | Executed optimized build exited 0. |

## Fix verification and new finding

- The FocusTrap import repair is verified at the compiler/build level: typecheck and client/SSR production compilation pass. Tour focus containment remains browser-blocked, so QA-008 is not closed.
- The standalone timer repair is incomplete. At `WorkspaceApp.tsx:506`, missing `In progress` falls back to any status that is neither Done nor Not started before falling back to the literal `In progress`. An imported workspace containing `Done`, `Not started`, and `On hold` will therefore log the standalone timer as `On hold` and will not add `In progress`. QA-009 remains Open.
- No other new source defect was confirmed in the two fixes.

## Round 3 final release-readiness decision

**NOT READY**

The compile/build blocker is resolved, but the full executed test suite still fails three integrity assertions, the claimed standalone-timer repair does not cover a normal missing-`In progress` workspace that retains `On hold`, and every mandatory browser acceptance flow remains unverified because the managed host denies all browser processes. The deliberately open compatibility, cross-tab, CSV, orphan-reference, and performance items remain Open/Requires Review as directed.

## Round 3 totals

- Mandatory TCs: **11 PASS / 3 FAIL / 16 BLOCKED** (30 total).
- Automated assertions: **159 PASS / 3 FAIL** (162 total across 13 files).
- Open defects by severity: **0 Critical / 3 High / 4 Medium / 2 Low** (9 open or Requires Review).
- Release decision: **NOT READY**.

---

# Round 4 — Phase 5 Regression

## Scope and evidence policy

Round 4 re-read `AGENTS.md`, Rounds 1–3, `LOGIC_AUDIT.md`, the installed Next.js client-component guide, and the current working-tree diff. No application source was edited. The only repository files changed by QA are this report and `LOGIC_AUDIT.md`; the browser harness lived under `/tmp`.

PASS below means the named check executed successfully, either in this round or, for TC-030 only, in the explicitly carried Round 3 build execution. Browser tests connected to the supplied Chrome DevTools endpoint and used a new browser context plus synthetic localStorage data per case. The supplied production server and Chrome process were not rebuilt, restarted, or replaced.

## Round 4 command and environment results

| Check | Command / target | Result | Executed evidence |
|---|---|---:|---|
| TypeScript | `npm run typecheck` | **PASS** | Exit 0; no diagnostics. |
| Vitest | `npm test` | **FAIL** | 13 files: 12 passed, 1 failed. 162 tests: 159 passed, 3 failed. The failures remain the deliberately open Done-import, Done-restore, and orphan-plan assertions. |
| Production build | Not rerun by instruction | **PASS (Round 3 execution)** | The latest executed build remains Round 3: exit 0, TypeScript complete, 17 static pages generated. No build command or `.next` mutation was performed in Round 4. |
| Production HTTP | `http://127.0.0.1:3200` | **PASS** | Fresh Chrome context received HTTP 200 and rendered the application. |
| Browser/CDP | `connectOverCDP('http://127.0.0.1:9222')` | **PASS** | Supplied headless Chrome accepted isolated contexts and pages. |
| Viewports | `390x844`, `768x1024`, `1440x900` | **PASS** | All three rendered without document-level horizontal overflow; tested primary controls remained inside the viewport. |
| Patch hygiene | `git diff --check` | **PASS** | Exit 0 before the report-only append; final check repeated below. |

## Round 4 browser coverage

- Executed the complete nine-step onboarding tour, Previous/Next/Finish, Settings restart, Escape, persistence across reload, repeated Tab/Shift focus containment, and keyboard activation.
- Executed filter selection, active count/chip, collapse/expand, cross-page collapsed preference, cross-page applied filter, chip removal, and row restoration.
- Executed nested project Cancel and Create paths after filling every entry field; the created project was auto-selected and the entry saved with all values intact.
- Executed week/month action creation and verified storage isolation, plus desktop creation-action mapping on every route and the phone Daily FAB.
- Executed an existing Not started log timer over three 20-minute sessions, a running-session reload, one-log preservation, status preservation, and a live Finish double-click.
- Executed the exact Round 3 standalone-timer reproduction with `Done`, `Not started`, and `On hold` but no `In progress`.
- Executed named delete confirmations, Cancel, confirmed soft delete, immediate totals exclusion, Recycle Bin restore, and an injected `deletedAt` older than 72 hours followed by reload/purge.
- Executed Done-without-output attempts from both the entry form and table status dropdown.
- Executed live localStorage tampering for duplicate codes, duplicate log IDs, an orphan active log, an orphan plan reference, Done with whitespace output, and XSS-shaped task text.

## Round 4 mandatory test-case matrix

| TC | Round 4 result | Executed evidence or exact blocker |
|---|---:|---|
| TC-001 First-time onboarding | **PASS** | Chrome executed all nine steps and their expected titles/targets; Previous, Next, Finish, and keyboard focus containment passed. |
| TC-002 Onboarding persistence | **PASS** | Finish wrote completion to localStorage; full reload did not reopen the tour. The unit persistence assertion also passed. |
| TC-003 Restart tour | **PASS** | Settings restart reopened the tour; Escape closed it and subsequent reload stayed completed. |
| TC-004 Filter collapse/expand | **PASS** | Live Hide/Show interaction passed; the collapsed preference carried from Overview to Daily. |
| TC-005 Filter preservation/count | **PASS** | Project filter remained applied after collapse/navigation, showed `1 active` plus its chip, and chip removal restored the excluded row. |
| TC-006 Nested project creation | **PASS** | `+ Create Project` created exactly one project without navigation and auto-selected it in the still-open entry. |
| TC-007 Entry form preservation | **PASS** | Task, hours, category, status, output, and notes survived both nested Cancel and successful Create; saved localStorage matched. |
| TC-008 Automatic project code | **PASS** | Current executed generator regressions passed in Vitest. |
| TC-009 Code editing | **PASS** | Current normalization and duplicate-code regressions passed in Vitest. |
| TC-010 Duplicate code prevention | **BLOCKED — Requires Review** | Current data-boundary and live tampering checks reject duplicate codes. Simultaneous cross-tab writes remain deliberately open and were not executed; the app still has no revision/CAS/merge guarantee. |
| TC-011 Done with deliverables | **PASS** | Current direct-rule regression executed and accepted case-insensitive Done with output. |
| TC-012 Done without deliverables | **PASS** | Direct write rule, live entry form, and live table status change all rejected blank output. Legacy compatibility exceptions are reported under TC-026/029. |
| TC-013 Counted hours/report exports | **PASS** | Current hours and complete template-export regressions passed; the former monthly crash did not recur. |
| TC-014 Not started excluded | **PASS** | Current executed regression excluded Not started hours without changing stored hours; browser deletion/totals checks also passed. |
| TC-015 Timer on existing log | **PASS** | Live finish updated the same log ID, created no new log, and preserved Not started status. |
| TC-016 Duplicate timer application | **BLOCKED — Requires Review** | A live same-tab Finish double-click applied one session once and removed one timer. Cross-tab at-most-once behavior remains deliberately open and was not executed; no durable consumed-session transaction exists. |
| TC-017 Multiple timer sessions | **PASS** | Three live 20-minute sessions produced 0.5h, 0.5h, then 1.0h with one log throughout. |
| TC-018 Interrupted timer session | **PASS** | A running timer survived reload mid-session, retained elapsed time, and finished onto the existing log. |
| TC-019 Action-plan creation | **PASS** | Week and Month `New action` dialogs saved only to their corresponding plan stores. |
| TC-020 Context-specific buttons | **PASS** | Creation actions matched Overview, Daily, Projects, Week Plan, and Month Plan; none appeared on report/bin/settings/guide routes. Phone Daily FAB opened the entry dialog. |
| TC-021 Delete confirmation/cancel | **PASS** | Log/project/action dialogs named the target; Cancel preserved each. Log mutation occurred only after Delete confirmation. |
| TC-022 Soft delete | **PASS** | Confirmed log deletion removed the active record and stored the complete payload in trash. |
| TC-023 Restore | **PASS** | Live Recycle Bin Restore returned the same log and its 2 recorded hours. Existing dependency regressions also passed. |
| TC-024 72-hour expiry | **PASS** | Browser localStorage received a trash record older than 72 hours; reload removed it from the UI and persisted an empty trash array. Exact-boundary unit regression also passed. |
| TC-025 Deleted data excluded | **PASS** | Overview changed to 0h immediately after soft delete; the active log was absent until restore. |
| TC-026 Integrity after restore | **FAIL** | Live direct-entry and table-status paths correctly reject Done/blank output, but the executed restore assertion still proves that a legacy Done/blank trash record restores successfully. This remains the deliberate compatibility exception. |
| TC-027 Existing-functionality regression | **FAIL** | Full executed suite remains red: 159/162 assertions passed and 3 failed. |
| TC-028 Responsive layouts | **PASS** | `390x844`, `768x1024`, and `1440x900` had no document horizontal overflow; primary controls and the phone tour card remained in viewport. |
| TC-029 Security/tampering | **FAIL** | Live localStorage rejected duplicate codes/IDs and orphan active logs, and escaped XSS-shaped text. It accepted/rendered a Done/blank log and an orphan plan project reference, matching the two deliberately open compatibility defects. |
| TC-030 Production build | **PASS (Round 3 execution)** | Per instruction, not rerun while the production server was active. The latest real build execution is Round 3 exit 0 with 17 static pages. |

## Round 3 finding retest

**QA-009 is resolved.** The current source now chooses a case-insensitive existing `In progress` status or the literal canonical `In progress`; it no longer falls back to `On hold`. In live Chrome, a workspace containing only `Done`, `Not started`, and `On hold` finished a standalone timer into exactly one `In progress` entry and added `In progress` to `workspace.statuses`.

## Defect disposition and remaining review items

- Resolved with executed browser evidence: QA-008 tour focus containment/keyboard behavior; QA-009 standalone timer status repair.
- Still Open/Requires Review by deliberate product decision: QA-003 legacy Done import/restore, QA-004 simultaneous cross-tab writes, QA-005 imported orphan plan references, QA-010 split timer/workspace persistence, QA-011 CSV formula injection, QA-013 phone tour destination targeting, and QA-014 large-workspace performance.
- No new application defect was found in Round 4.

## Round 4 final release-readiness decision

**NOT READY**

The current source typechecks and the supplied production build passed extensive browser acceptance checks, including the Round 3 timer fix. Release is still rejected because the full executed Vitest suite fails 3 of 162 assertions and live tampering confirms two unsupported data states can enter active behavior: Done without an output and an orphan plan project reference. Cross-tab write atomicity and finish durability also remain explicitly unresolved. The previously open CSV and large-workspace reviews remain outstanding.

## Round 4 totals

- Mandatory TCs: **25 PASS / 3 FAIL / 2 BLOCKED** (30 total).
- Automated assertions: **159 PASS / 3 FAIL** (162 total across 13 files).
- Open defects by severity: **0 Critical / 3 High / 2 Medium / 2 Low** (7 open or Requires Review).
- Release decision: **NOT READY**.
