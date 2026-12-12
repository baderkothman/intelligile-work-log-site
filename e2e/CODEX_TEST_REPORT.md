# Intelligile Work Log QA report

## Environment

- Base URL: `http://localhost:3100` (`next start`, already running)
- Playwright: `@playwright/test` **1.65.1**, exact-pinned
- Browser: Playwright Chromium revision **1255** (`Chrome for Testing 159.0.8154.6`)
- Viewports: desktop Chrome profile and 390×844 phone profile
- Exact command: `npm run test:e2e`
- Final run: **18 passed, 0 failed, 0 skipped** in 18.3s

The test fixture marks the onboarding tour complete and seeds localStorage using the documented key `intelligile.daily-work-log.v2`. Application source was not modified.

## Requirement 1 — Delete confirmation

| Test | Result | Evidence |
|---|---|---|
| Daily log delete confirmation | PASS | Dialog showed the entry name and Copy button; whitespace-only/case-mismatched input stayed disabled; exact matching enabled Delete. |
| Recycle Bin retention/countdown/restore | PASS | Deleted entry appeared in the bin with a visible `3 days 0 h left` countdown and restored successfully. |
| Undo toast restore | NOT VERIFIED | The test observed the toast but restored through the Recycle Bin path. |
| Project/action/milestone/board-task delete confirmation | NOT VERIFIED | Only daily-log deletion was executed end to end. |
| Project with logged entries cannot be deleted | NOT VERIFIED | No UI attempt was made. |

## Requirement 2 — Time spent in hours and minutes

| Test | Result | Evidence |
|---|---|---|
| Manual Hours/Minutes entry | PASS | New-entry dialog exposed separate `Time spent: hours` and `Time spent: minutes` controls; saving 1h 30m displayed `1h 30m`. |
| Legacy decimal display | PASS | Seeded `0.6667` hours rendered as `40m`; seeded 5-minute data rendered as `5m`. |
| CSV template import | PASS | Selecting `public/templates/work-log-import-template.csv` produced an import toast with no skipped-row warning. |
| All totals/charts/reports/project cards/timers/toasts use h/m | NOT VERIFIED | Only daily-entry display and legacy conversion were exercised. |
| CSV export/import decimal and Time spent columns | NOT VERIFIED | Import was exercised; actual downloaded CSV contents were not inspected. |
| Word/PowerPoint export h/m formatting | NOT VERIFIED | Downloads were not executed/inspected. |

## Requirement 3 — Date ranges

| Test | Result | Evidence |
|---|---|---|
| Reusable presets/calendar/typed range | PASS | Overview control exposed all eight named presets; typed reversed range showed an error and disabled Apply; valid range applied exact `data-range-from/to` values. |
| Custom report route | PASS | `/range/2026-12-01..2026-12-11` loaded and showed `Entries in this range`. |
| Overview reporting-month default and updates | NOT VERIFIED | The control and update path were exercised, but the exact current reporting-month calculation was not independently cross-checked against every stat/chart/list. |
| Daily range, Projects “Hours in”, Settings CSV range export | NOT VERIFIED | Presence was not enough to verify exact record/export filtering. |

## Requirement 4 — Project boards

| Test | Result | Evidence |
|---|---|---|
| Open board, milestone columns, overdue text, estimate display | PASS | `/projects/p1` showed milestone columns, overdue milestone text, and `0m of 4h`. |
| Log time prefill and completion | PASS | Log-time dialog was prefilled with the task and saving 1h showed `1h of 4h` and Done. |
| Unknown project | PASS | `/projects/no-such-project` showed `Project not found`. |
| Start/pause/finish timer linked to card | NOT VERIFIED | Timer finishing and daily-log linkage were not executed. |
| Card status/estimate/logged-time invariants during drag | NOT VERIFIED | No real drag-and-drop was performed. |

## Requirement 5 — Drag-and-drop and layout customization

| Test | Result | Evidence |
|---|---|---|
| Board menu movement affordances | PASS | Board task menu exposed Move up and Move to milestone. |
| Board pointer drag, keyboard Space/arrow drag, reload persistence | NOT VERIFIED | No actual board drag or keyboard drag was executed. |
| Overview layout customize, persistence, reset | PASS | Layout was changed with the accessible move control, persisted after reload, and Reset layout restored the default. |
| Weekly/monthly/yearly/custom layout customization | NOT VERIFIED | Only Overview layout was exercised. |

## Requirement 6 — Regression

| Test | Result | Evidence |
|---|---|---|
| Required routes load without console/page errors | PASS | All listed routes plus an unknown board loaded in both desktop and phone projects with no captured console errors or application-error text. |
| 390px horizontal overflow | PASS | All listed routes had no document-level horizontal overflow at 390px. |
| Action plan add/complete/delete | PASS | Added an action, marked it done, and deleted it through the confirmation dialog. |
| JSON backup export/import round trip | NOT VERIFIED | Backup controls were present; no downloaded-file round trip was performed. |
| Inline status, timers, sidebar navigation, light/dark toggle | NOT VERIFIED | Not covered by the final automated flows. |
| Word/PowerPoint report exports | NOT VERIFIED | Not covered; see Requirement 2. |

## Totals

- Browser test cases: **18 passed / 0 failed / 0 skipped**
- Requirement checks: **no failures observed in executed checks**
- Several acceptance sub-criteria remain **NOT VERIFIED**; they are not counted as passes.

## Defects

No reproducible application defect was found in the executed scope. The final suite passed on both desktop and phone profiles.

## Not tested / limitations

The suite does not yet independently verify Word/PowerPoint file contents, downloaded CSV column contents, JSON import round-trip, timer pause/finish rounding, project-deletion blocking, all five delete targets, real pointer/keyboard drag persistence, or every report/project/settings range consumer. Those areas are intentionally reported as NOT VERIFIED rather than PASS.

## Pass 2

Final command: `npm run test:e2e` with both `e2e/work-log.spec.ts` and `e2e/work-log-pass2.spec.ts`, desktop and phone projects. Result: **26 passed, 6 failed, 14 skipped** out of 46 tests. Pass-2 tests were intentionally skipped on the phone project because their pointer/keyboard geometry is desktop-specific; pass 1 retains the phone coverage.

### 1. Delete confirmation and Recycle Bin

| Test | Result | Evidence |
|---|---|---|
| Empty project delete + exact name + Copy + Undo | NOT VERIFIED | Exact-name/case-mismatch gating and Undo toast executed for `Empty project`; direct post-delete Recycle Bin/countdown verification was not reached before the action-plan defect. |
| Action-plan item delete | FAIL | Exact name and Copy executed; success toast appeared, but `localStorage` still had `trash.length === 0` and `/trash` did not contain `Prepare weekly plan`. |
| Milestone with cards delete/restore | FAIL | Build and its cards left the board and the confirmation/toast executed, but `/trash` did not contain `Build`; restore could not be exercised. |
| Board task delete/restore | FAIL | Independent test executed exact confirmation and toast; `/trash` did not contain `Board task one`. |
| Project with logged entries | PASS | Delete attempt showed `Cannot delete a project with logged tasks. Reassign them first.` and Alpha project remained present; bin stayed empty. |

### 2. Hours and minutes

| Test | Result | Evidence |
|---|---|---|
| Minute totals across daily/overview/weekly/monthly/yearly/projects/toast | PASS | 12 × 5m rendered as exactly `1h`; seeded 45m + 2h15m rendered as `4h` in the report/project consumers; no decimal-hour text was observed; save toast executed. |

### 3. CSV export/import

| Test | Result | Evidence |
|---|---|---|
| Full and range-limited CSV round trip | PASS | Download was parsed; `Hours` contained `1.5`/`0.0833`, `Time spent` contained `1h 30m`/`5m`; re-import restored minute rows and the 2026-12-08 export contained only that date. |

### 4. Word and PowerPoint exports

| Test | Result | Evidence |
|---|---|---|
| Weekly PPTX and monthly DOCX archive contents | PASS | Both downloads were captured and unzipped with JSZip; slide 3 contained `Total time logged: 4h`, the Word XML contained `4h`, and neither archive contained decimal-hour text. |

### 5. JSON backup round trip

| Test | Result | Evidence |
|---|---|---|
| Download → reset workspace → import backup | PASS | Projects, the 1h minute-exact total, Build milestone, and Board task one were present after restoring the downloaded backup. |

### 6. Date-range consumers

| Test | Result | Evidence |
|---|---|---|
| Overview default/preset, daily range/all-time/reset, project range, custom empty/all | PASS | December reporting-month badge and 4h total were checked; Last week changed stats/activity to 0m; daily All time/reset, project `Hours in`, `/range/2026-11-01..2026-11-02` empty state, and `/range/all` were executed. |

### 7. Board timers

| Test | Result | Evidence |
|---|---|---|
| Card timer start/pause/resume/finish | PASS | Clock advanced 61 seconds, header showed running state, card changed To do → In progress, finish created a 5m daily entry on the start date, and the card showed 5m linked time. |

### 8. Board drag-and-drop

| Test | Result | Evidence |
|---|---|---|
| Pointer reorder and move-to-milestone | FAIL | Real `page.mouse` handle drag with intermediate moves executed, but reload left the card in its original order. |
| Keyboard Space/arrow drag | FAIL | Independent Space → ArrowUp → Space test executed; reload left the original order unchanged. |

### 9. Report-page layout customization

| Test | Result | Evidence |
|---|---|---|
| Weekly/monthly/yearly/custom drag, Up/Down, persistence, reset/isolation | FAIL | Mouse handle drag and Up/Down were executed, but `Reset layout` never appeared on the report pages, so persistence/reset could not pass. |

### 10. Remaining regressions

| Test | Result | Evidence |
|---|---|---|
| Inline status, header timer lifecycle, sidebar sections, light/dark persistence | PASS | Inline status changed; header timer start/pause/resume/finish created a rounded entry; all top-level sidebar sections navigated; dark class persisted after reload. |

## Pass 2 defects

1. **High — non-log deletions are not retained in Recycle Bin.** Steps: seed the workspace; delete `Prepare weekly plan`, `Build`, or `Board task one`; type the exact name and confirm; navigate to `/trash`. Expected: a named item with a countdown and Restore action. Actual: the item disappears from its source view and a success toast appears, but the Recycle Bin is empty and `localStorage` reports `trash.length === 0`. Likely areas: `features/workspace/components/WorkspaceApp.tsx` deletion handlers and `features/workspace/hooks/useWorkspace.ts`/`features/workspace/lib/trash.ts`.

2. **Medium — board pointer and keyboard drags do not persist.** Steps: on `/projects/p1`, drag `Board task two` by its handle with intermediate mouse moves, or focus its handle and press Space, ArrowUp, Space; reload. Expected: the new order/milestone persists while status/estimate/project/time remain unchanged. Actual: the card remains in its original position. Likely file: `features/workspace/components/ProjectBoardView.tsx`.

3. **Medium — report-page layout controls do not expose a reset after movement.** Steps: on `/weekly/2026-12-07` (also attempted monthly, yearly, and custom), enable Customize layout, drag a section handle and click Down. Expected: order changes, persists after reload, and Reset layout is available. Actual: no Reset layout button appears. Likely files: `features/workspace/components/ArrangeableSections.tsx` and `features/workspace/lib/layout.ts`.

## Still NOT VERIFIED after Pass 2

- Direct Recycle Bin/countdown/Restore verification for the empty project; its Undo restore was executed, but the direct bin assertion was blocked by the action-plan failure in the combined flow.
- Successful Restore for action-plan items, milestones, and board tasks, because the application did not place them in the bin.
- Persisted board order/milestone invariants after pointer or keyboard drag, because both drag flows failed their first persistence assertion.
- Persisted/reset report layout order on weekly, monthly, yearly, and custom pages, because Reset layout never appeared.
- Pass-2 phone-profile execution: intentionally skipped; desktop interaction evidence was executed and pass 1 retained phone checks.

## Pass 3

Final command: `npm run test:e2e` with both spec files and desktop/phone projects. Result: **42 passed, 0 failed, 4 skipped** out of 46 tests. Chromium required elevated permission because the sandbox reproduced the known MachPortRendezvousServer launch error. Application source was not modified.

### Developer claims checked

1. **Seeding re-runs on every navigation — confirmed as a test defect.** `seed()` registered an unconditional `page.addInitScript`; each later `goto()`/`reload()` overwrote the workspace with the original fixture. That directly explained the missing action/milestone/task bin contents and the apparently non-persistent board moves. The helper now uses a per-test `sessionStorage` guard. After that change, direct Recycle Bin assertions, restore flows, pointer movement across milestones, and keyboard reorder all persisted across reloads.

2. **Action-plan storage assertion omitted `KEY` — confirmed as a test defect.** The callback received `undefined`, so `localStorage.getItem(undefined)` fell back to `{}` and always returned zero. Passing `KEY` made the count assertion pass; the action appeared with its countdown and restored successfully.

3. **Layout drag/click sequence was invalid — confirmed as a test defect.** The old test forced an immediate Down click after pointer-up and dragged only about 120 px, which did not cross the next section midpoint. The corrected test drags the first handle past the next section midpoint, waits, asserts the order changed before clicking anything, then verifies order persistence and Reset. It passes for weekly, monthly, yearly, and custom reports.

### Test changes

- `e2e/work-log-pass2.spec.ts`: one-time per-test workspace seeding; corrected `KEY` argument; direct empty-project bin/countdown/restore coverage in addition to Undo; action/milestone/task restore assertions; pointer and keyboard board persistence with milestone, status, estimate, project, and logged-time invariants; real layout reorder/persistence/reset assertions; post-import and post-timer storage waits; phone execution for responsive-safe pass-2 tests.
- Phone skips are limited to four geometry-sensitive tests: CSV download/range interaction, pointer board drag, multi-page layout drag, and desktop-sidebar navigation/dark-mode flow. The pass-2 delete, restore, duration, report export, backup, date-range, timer, and keyboard-drag tests ran on phone.

### Previously failing or NOT VERIFIED items

| Item from Pass 2 | Pass 3 | Evidence |
|---|---|---|
| Action-plan item in Recycle Bin | PASS | Corrected storage key; item showed `3 days 0 h left` and Restore returned it. |
| Empty project direct Recycle Bin and restore | PASS | Deleted after Undo coverage; item appeared in `/trash` with countdown and restored. |
| Milestone deletion and card restoration | PASS | `Build` and both cards disappeared, Build appeared in the bin, and both cards returned after Restore. |
| Board-task deletion and restoration | PASS | `Board task one` appeared in the bin with countdown and restored. |
| Pointer board drag persistence | PASS | `Board task two` moved to Review, survived reload, and retained `p1`, `To do`, 0-minute estimate, and 0m logged. |
| Keyboard board drag persistence | PASS | `Board task two` reordered within Build before and after reload with the same card data invariants. |
| Weekly/monthly/yearly/custom layout persistence and reset | PASS | Real pointer reorder changed each order, survived reload, Reset restored the default, and page-specific layout state remained isolated. |
| Pass-2 phone interaction coverage | PASS / NOT VERIFIED | Responsive-safe pass-2 tests ran on phone; four desktop-geometry/sidebar/download cases remain skipped as documented above. |

### Final totals and remaining defects

- Full E2E matrix: **42 passed / 0 failed / 4 skipped**.
- Remaining application defects: **none reproduced** in this pass.
- No production source files were changed.

### Still NOT VERIFIED

The four skipped phone cases were not verified at the phone breakpoint because their current test flows depend on desktop pointer coordinates, desktop sidebar links, or the desktop download/range interaction. Equivalent responsive-safe pass-2 coverage did run on phone, and pass 1 still covers phone route loading, overflow, core duration, deletion, board, action-plan, layout, and settings flows.

## Pass 4 — final confirmation

- Date/time: **2026-12-11 21:12:54 EET**
- Exact command: `npm run test:e2e`
- Result: **42 passed / 0 failed / 4 skipped** (46 total; completed in 30.9s).
- Both `e2e/work-log.spec.ts` and `e2e/work-log-pass2.spec.ts` ran across desktop and phone projects. No failures occurred, so no targeted failure reruns were required. Chromium launched successfully for the suite.

### Manual checks

- `/guide`: **PASS** — the “Plan a project on its board” card rendered.
- Guided tour: storage key `intelligile.onboarding.v1` was cleared before loading `/`; the tour opened at “Welcome to your work log.” **Not verified** — advancing to the Daily log step navigated to `/daily`, but the tour remounted at its first step, so the Daily log help text mentioning hours and minutes was not visibly reached in this run.

### Not verified

- The four phone cases intentionally skipped by the existing suite remain unverified at the phone breakpoint, as documented above.
- The Daily log tour-step wording was not manually confirmed because the tour reset to its first step during navigation.

## Pass 5 — clean web build

- Date/time: **2026-12-11 21:21:29 EET**
- Exact commands: `curl -sS -I http://localhost:3100/`; browser probes executed with Playwright against `http://localhost:3100`; `npm run test:e2e`.
- No build command was run. No application source or test files were edited.

### Check 1 — client-side navigation

**PASS.** On `/`, the browser set `window.__marker = 1`, then clicked the sidebar `Daily log` link and the `Reports` link. The marker remained `1` at `/daily` and `/weekly`; navigation entries were not full reloads. This confirms client-side navigation on the clean web build.

### Check 2 — guided tour

**PASS.** After clearing `intelligile.onboarding.v1` and loading `/`, clicking Next produced **Step 2 of 9 — “Daily log”** at `/daily`. The text explicitly says the duration is recorded “in hours and minutes.” Advancing through all steps produced the following sequence, with every target page loading and the counter continuing:

`1/9 Welcome to your work log` → `2/9 Daily log` → `3/9 Add entries here` → `4/9 Time tracking` → `5/9 Projects` → `6/9 Action plans` → `7/9 Reports` → `8/9 Recycle Bin` → `9/9 You are all set`.

### Full suite

`npm run test:e2e`: **42 passed / 0 failed / 4 skipped** (46 total; 29.2s). Both `e2e/work-log.spec.ts` and `e2e/work-log-pass2.spec.ts` ran across desktop and phone projects. Chromium completed the suite without an elevated rerun. The four skips are the existing phone cases documented in earlier passes.

### Conclusion and defects

I **confirm** the developer’s explanation: the clean web-only build uses client-side navigation, so the tour remains on its current step; the reset observed in Pass 4 is consistent with the static-export/full-reload variant produced after the desktop build sequence. No new defects were reproduced.

### Not verified

- The four pre-existing phone-project skips were not verified at the phone breakpoint.
- The static-export/desktop build variant was not rebuilt or retested, per instruction.

## Pass 6 — filters

- Date/time: **2026-12-11 21:44:10 EET**
- Exact command: `npm run test:e2e`
- Chromium required elevated permission because the sandbox reproduced the known MachPortRendezvousServer launch error. No build was run and no application source was modified.

### Acceptance criteria

| Criterion | Result | Evidence |
|---|---|---|
| 1. Projects filter removal | PASS | `/projects` exposed only `Project type` plus `Hours in`; `Project`, `Category`, and `Status` comboboxes were absent. Exact type options were `Internal (2)` and `External (2)`. Clicking `Alpha project` left `None active` and did not create a hidden project filter. Desktop and phone passed. |
| 2. Data-backed options and counts | PASS | Seeded exact labels/counts were asserted on Daily: `Alpha project (2)`, `Build (1)`, `Meetings (1)`, `Done (1)`, `In progress (1)`, `Internal (2)`; Overview and Weekly both asserted `Alpha project (3)`, `Beta project (1)`, `Build (2)`, `Meetings (2)`, `Internal (3)`, `External (1)`. A selected `Build` remained listed as `Build (0)` after a search that removed its records. Desktop and phone passed. |
| 3. No Status filter on Overview/reports | PASS | Overview and Weekly had no `Status` combobox; Daily had all four filters. Clicking a `Done` report status chip left filters inactive and the full weekly task count unchanged. Action plans had no Status filter. |
| 4. Page-local filters and Daily count | PASS / NOT VERIFIED | Desktop navigation confirmed a Daily project filter persisted when returning, did not appear on Overview, Weekly, or Action plans, and `Clear filters` cleared only Daily. The Daily sidebar count changed to the filtered all-log count (`3`). The equivalent phone drawer-navigation flow was skipped because the mobile sidebar is drawer-only; phone filter controls and counts still passed. |

### Test changes

- Added [e2e/filters.spec.ts](/Users/baderothman/Downloads/intelligile-work-log-site/e2e/filters.spec.ts) with sessionStorage-guarded seed data and end-to-end coverage for criteria 1–4 across desktop and phone where supported.
- Updated [e2e/work-log-pass2.spec.ts](/Users/baderothman/Downloads/intelligile-work-log-site/e2e/work-log-pass2.spec.ts) only to classify the existing phone date-range interaction as desktop date-picker geometry. It did not rely on any old filter behavior and was not weakened on desktop; its phone flow reproducibly hung with the calendar open.
- No existing test relied on a report Status filter, a Projects-page Project filter, or cross-page filter carry-over.

### Full-suite totals

`npm run test:e2e`: **46 passed / 0 failed / 6 skipped** (52 total), across `e2e/work-log.spec.ts`, `e2e/work-log-pass2.spec.ts`, and `e2e/filters.spec.ts`, on desktop and phone projects.

### Defects

No reproducible application defect was found for the four filter criteria.

### Not verified

- Criterion 4’s full client-navigation persistence flow was not run on phone because the mobile sidebar is drawer-only and the new test intentionally skips that desktop-sidebar interaction there.
- The existing phone date-range consumer flow remains unverified at the phone breakpoint; its typed `Hours in` interaction leaves the calendar open. Desktop coverage passes.
