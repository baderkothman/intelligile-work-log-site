# Work Log feature improvements: December 2026

This report covers the five requested improvements to the Intelligile Work Log: delete confirmation, project specification, hours and minutes, date ranges, and drag-and-drop. For each, it lists what was built, which files changed, how stored data is handled, and how the work was tested.

**Status:**
- All confirmed requirements are implemented.
- Independent browser testing by OpenAI Codex (Playwright) ended at **42 passed, 0 failed, 4 skipped** on the final clean web build (pass 5), with no app defects reproduced.
- 237 unit tests pass (162 before this work).
- Typecheck, the production build and the desktop (static export) build all succeed.
- Nothing has been committed and the version has not been changed.

## 1. Decisions on the ambiguous requirements

The brief listed three points to confirm before building. The user's answers were:

| Point | Decision |
|---|---|
| "Copy name when deleting" | The dialog shows the item's name with a **Copy** button. The user **types or pastes** it. Delete stays disabled until the text matches exactly (spaces at either end are ignored, letter case must match). |
| "Project specification" | Each project can be split into **milestones and predefined task cards**. A card isn't added to the daily log until the user presses **Start** (timer) or **Log time** (manual entry). Cards have a category, an optional estimate (shown as logged vs estimated time), and a status that changes automatically when the card is used. Milestones have optional due dates and are flagged when overdue. The board shows milestones as columns. |
| "Drag-and-drop" | Two uses: **(a)** dragging task cards on the project board, to reorder them and move them between milestones; **(b)** rearranging the sections of a page, with the order saved per page. |
| Durations in Word/PowerPoint | Use "1h 30m" everywhere, including both report templates. CSV keeps a decimal Hours column so Excel formulas and re-imports still work. |

## 2. What was built

### 2.1 Delete confirmation
- New `ConfirmDeleteDialog` used for **daily log entries, projects, action-plan items, milestones and board tasks**.
- The item's name is shown in its own box with a Copy button. If the browser blocks the clipboard, the name is selected so Ctrl/⌘+C works.
- Delete stays disabled until the name matches. A new request starts with an empty box, so text typed for one item can't confirm another.
- Unchanged: every delete still goes to the **Recycle Bin for 72 hours**, and the Undo toast still works.
- A project with logged entries still can't be deleted. Deleting a project now also moves its board (milestones and tasks) to the Recycle Bin, and restoring the project brings the board back.

### 2.2 Project boards ("project specification")
- `/projects/<id>` opens a project's board. Project cards have an **Open board** link and show how many milestones there are and how many tasks are done.
- **Milestones are columns** (name, optional due date). A **No milestone** column appears when needed.
  - A milestone that is past due and still has open cards is flagged **Overdue**, with an icon and text, not colour alone.
  - Each milestone's menu offers Edit, Move left, Move right and Delete. Deleting a milestone moves its cards to the Recycle Bin with it.
- **Task cards** show:
  - title, category, optional estimate and notes;
  - status: To do, In progress or Done;
  - time logged, with the estimate when there is one (for example "1h 30m of 4h", with a progress bar and an "over estimate" flag).
- **Start** runs a timer for the card. Finishing it adds a daily log entry linked to the card, so the card's logged time goes up.
- **Log time** opens the entry dialog with the project, task, category and status (Done) already filled in.
- **Automatic status:** using a card moves it from To do to In progress. Logging an entry with status Done moves the card to Done. Nothing ever moves a card back automatically.
- Daily log entries keep their link to a card. If the card is deleted, its logged entries stay in the daily log, because they are real work.

### 2.3 Hours and minutes
- Every duration in the app reads **"1h 30m", "45m", "2h 15m", "8h"**, and zero reads **"0m"**. That covers:
  - daily log rows and totals, and the Overview statistics, including the average per day;
  - report tables, chart tooltips, legends and axes;
  - project cards, timers and notifications;
  - the Word and PowerPoint reports.
- Durations are entered with separate **Hours** and **Minutes** fields. Minutes are a list in 5-minute steps, so an invalid value can't be entered. An entry allows up to 24h; an estimate allows up to 1,666h 39m.
- **No rounding drift:** each entry is converted to whole minutes before adding, so 12 × 5m is exactly 1h. Before this change, the app showed a 5-minute entry as "0.1h" and its totals drifted.
- **CSV export:**
  - keeps the decimal **Hours** column, written exactly to 4 decimal places (for example 1.5 or 0.0833);
  - adds a **Time spent** column (for example 1h 30m).
- **CSV import:**
  - reads Hours as decimal hours (for example 1.5) or written out (for example 1h 30m), or uses the "Time spent" column;
  - rounds each value to the minute, then requires a 5-minute step. So the workbook's 0.6667 imports as 40m, 0.3333 as 20m, and 0.1 (6 minutes) is still rejected.
  - The CSV import code moved out of the page component into `lib/csvImport.ts`, where it can be tested.

### 2.4 Date ranges
- **One shared date-range control**, everywhere a range applies. It offers:
  - quick choices: Today, This week, Last week, This month, Last month, Last 30 days, This year, **All time**;
  - a calendar;
  - typed **From / To** dates. An end date before the start shows an error and disables Apply.
- **Where it applies:**

| Page | Behaviour |
|---|---|
| Overview | The default is the **current reporting month**, so today's numbers are unchanged. The statistics, attention list, charts and recent activity all follow the selected range. |
| Daily log | One day at a time by default. A range, or All time, lists every matching entry with its totals, and the × returns to the one-day view. |
| Reports → **Custom** (new tab) | `/range/FROM..TO` or `/range/all`, with metrics, charts, tables and entries for the range, plus **Export CSV** for that range. An empty range shows an empty state. |
| Projects | An **Hours in** range sets each card's hours and task count. |
| Settings | The CSV export can be limited to a range. The JSON backup always holds everything. |

- The weekly, monthly and yearly reports keep their own period pickers, which also drive the Word and PowerPoint exports.

### 2.5 Drag-and-drop
- **Project board:** cards are dragged by a handle, so their buttons still work.
  - Works with mouse, touch and keyboard (focus the handle, Space, arrow keys, Space), with screen-reader announcements.
  - While dragging, the lifted card follows the pointer and the column under it is highlighted.
  - A drop changes **only the card's milestone and position**. Each card's menu also offers Move up, Move down and Move to milestone.
- **Page sections:** Overview, Weekly, Monthly, Yearly and Custom pages have **Customize layout**.
  - Only in that mode do sections show a drag handle and Up/Down buttons, so nothing moves by accident.
  - The order is saved per page on this device, and **Reset layout** restores the default. Rearranging never changes any data.
- **Not adopted** (the brief asked to evaluate them):
  - *Reordering daily log entries:* it would conflict with the table's sortable columns and the date-ordered day view.
  - *Dragging an entry to another day:* that changes its date, which the brief forbids.
  - *Reordering action plans:* they already sort by status, due date and priority, and the board now covers lists you want to order by hand.

### 2.6 Filters (follow-up: "some filters are useless")
After the first hand-over the user reported that some filters were useless, and chose four fixes:
- **Each page has its own filters.** A filter chosen on one page no longer silently applies on every other page. Selections are kept per page for the session, and "Clear filters" clears only the current page. The sidebar's Daily log count follows the Daily log's own filters.
- **Each page offers only filters that make sense there:**

| Page | Filters |
|---|---|
| Daily log | Project, Category, Status, Project type |
| Overview and Weekly, Monthly, Yearly, Custom reports | Project, Category, Project type. No Status: Not started time is never counted, and the Overview's "Needs your attention" already covers open work. |
| Action plans | Project, Project type |
| Projects | Project type. The Project filter was removed because the page itself is the list of projects. |

- **Options only offer values with data.** Each dropdown lists only the values found in that page's records (the period's entries, the daily view, the plan, or the projects), with a count, for example "Alpha project (3)".
  - Counts respect the page's other active filters.
  - A selected value stays listed, even at 0, so it can be cleared.
  - A filter with nothing to offer is shown as disabled.
- **No hidden filters.** Clicking a value in a table or chart only sets a filter that the page shows.

The logic lives in `lib/workFilters.ts` (`PAGE_FACETS`, `facetOptions`), with unit tests. The UI is in `components/WorkFilters.tsx` (`WorkFilterBar`, `useFacetOptions`), and the per-page state is in `WorkspaceApp.tsx`.

### 2.7 Filters on the title line, collapsed by default
The Filters button now sits on the page-title line of every page that has filters (with a count of active filters), and the fields open below the title. The panel starts **collapsed**: filters are secondary, and while it is folded the active filters show as chips under the title with a "Clear filters" button. The Daily log's search moved onto the title line too, since it is that page's main control. Open or closed is remembered on this device (`intelligile.filters-collapsed.v1`: `0` open, `1` collapsed, absent = collapsed).

### 2.8 UI density
Goal: more usable space and less scrolling, without removing anything or shrinking text into unreadability.
- **One place for the rhythm.** `app/globals.css` defines `--wl-gap` (between cards), `--wl-pad` (inside panels), `--wl-header-h` (top bar) and the sidebar widths, all in `rem`. Panels, headings, tables and grids use them, so density is consistent and can be tuned in one place.
- **Tighter, not smaller:** page heading and stat-card numbers (34px → 28px), table rows (cell padding 10px → 6px, header row 40px → 36px), row action buttons, the sidebar items, empty states, chart heights, and the page's top padding. The Daily log's search and the Filters button share the title line; Settings is two columns; the Overview stat cards no longer stretch to match their neighbour.
- **Responsive over smaller fonts:** body text is unchanged at 15px. Related items sit side by side when there is room (the Overview's four numbers sit in one row), and collapse to 2 across or 1 down on narrow screens.
- **Measured** with a seeded workspace (about 64 entries, 5 projects, an 8-action plan), page height before → after: **−10% at 1440×900** (15,152 → 13,652 px over eight pages) and **−21% at 1280×720** (17,475 → 13,875 px). The weekly and yearly reports dropped about a third at 1280×720.
- **Alignment:** the collapsed sidebar's separator now follows the top bar's height token, so it sits exactly on the top bar's border at every interface scale.
- **Bug fixed on the way:** on phones the date-range popover was taller than the space below its field, so its typed dates and Apply button were off-screen and unreachable. It is now limited to the available height and scrolls inside.

### 2.9 Interface scaling
- **Shortcuts:** ⌘ on macOS, Ctrl on Windows and Linux, with **+** (larger), **−** (smaller) and **0** (reset). `=` and the numeric keypad work too, and the other modifier is ignored so it can't clash with other shortcuts.
- **Range and steps:** 70% to 150% in 10% steps, default 100%, saved on the device (`intelligile.ui-scale.v1`) and applied **before the first paint**, so the page never flashes at 100%.
- **How it scales:** the scale is a percentage on the root font size, and every size in the app is in `rem` (the remaining fixed pixel sizes were converted). Text, spacing, controls, dialogs, menus and popovers therefore scale together and the layout reflows, unlike browser zoom or CSS transforms, which break popover and drag positioning.
- **Browser zoom:** the app handles these keys itself and stops the browser's own zoom, so the two never stack. Pinch and Ctrl+scroll zoom are left to the browser. A short notice ("Interface scale 110%") confirms each change.
- **Settings → Interface scale:** a selector (70%–150%, 100% marked default), a "Reset to 100%" button, and the shortcuts written for this computer (⌘ or Ctrl).
- **Measured:** no horizontal overflow or clipped content at 70%, 100% or 150% on the eight main pages at 1440×900.

### 2.10 Customizable widgets (size and position)
Requested after the first density round: every component must be customizable, from size to position.
- **Every card, chart, table and panel is its own widget** on a 12-column grid. This covers the Overview (four number cards, attention list, hours chart, project chart, recent activity), the Weekly, Monthly, Yearly and Custom reports (each number card, chart, table, plan and attendance panel), and Settings (each panel).
- **Customize layout** (button on each of those pages) turns on arranging; nothing moves by accident. In it each widget shows a toolbar and a corner handle:
  - **Position:** drag the widget's handle to a new place; widgets flow left to right, top to bottom in that order. Up and Down buttons do the same without dragging, and drag also works by keyboard (Space, arrow keys, Space).
  - **Width:** drag the corner handle sideways, or use the − / + buttons (2 to 12 of 12 columns).
  - **Height:** drag the corner down, or use − / + (6rem to 64rem in 2rem steps) and a button to fit to content again. Charts grow and shrink with their widget; a widget whose content is taller than its height scrolls inside.
  - **Keyboard:** focus the corner handle and use the arrow keys to change width and height.
- The layout (order, widths, heights) is saved **per page on this device** (`intelligile.layout.v1`, kept outside backups), and **Reset layout** restores the default. A layout saved by the earlier version of this feature (just an order) still loads. Sizes are rem-based, so they follow the interface scale. Rearranging never changes any data.
- On screens narrower than the large breakpoint the grid collapses (small widgets pair up, the rest stack), whatever the saved widths.
- Where it applies: dashboards, reports and Settings. The Daily log, Action plans, Projects and a project's board are single lists or boards, so they keep their fixed layouts; their own controls (collapsible filters, board drag-and-drop) are described above.

## 3. Changed files

**New**
- `features/workspace/lib/`: `duration.ts`, `csvImport.ts`, `deleteConfirm.ts`, `board.ts`, `layout.ts`, each with a unit test file.
- `features/workspace/components/`: `DurationInput.tsx`, `ConfirmDeleteDialog.tsx`, `ProjectBoardView.tsx`, `ArrangeableSections.tsx`.
- Test setup: `vitest.config.mts` (keeps the browser tests out of `npm test`), `playwright.config.ts`, and `e2e/`. The `e2e/` folder was written by Codex and holds two test files plus `CODEX_TEST_REPORT.md`.
- `docs/feature-improvements-2026-12.md` (this report).

**Modified**
- Model and data handling: `model.ts`, `routes.ts`, `hooks/useWorkspace.ts`, and in `lib/`: `workFilters.ts`, `hours.ts`, `validation.ts`, `trash.ts`, `timers.ts`, `dateRange.ts`, `export.ts`, `template-export.ts`.
- Interface: `WorkspaceApp.tsx` (Overview range, Custom report, Projects range, board wiring, delete dialog, CSV export range, per-page filters, guide copy), `WorkFilters.tsx`, `ActionPlanView.tsx`, `EntryDialogs.tsx`, `DateRangeInput.tsx`, `ReportCharts.tsx`, `ReportTables.tsx`, `TimerControls.tsx`, `RecycleBinView.tsx`, `StatusChip.tsx`, `OnboardingTour.tsx`.
- Tests: `workFilters.test.ts`, `dateRange.test.ts`, `routes.test.ts`, `template-export.test.ts` (expects "14h" instead of "14 h"), `release-requirements.test.ts`, `test-fixtures.ts`.
- Project files: `README.md`, `PRODUCT.md`, `.gitignore`, `package.json`, `package-lock.json`.

**Dependencies** (all exact-pinned, peer-compatible with React 19.3):
- `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2;
- dev only: `@playwright/test` 1.65.1, plus a new `test:e2e` script.

## 4. Data changes and migration

There is no database: the app stores everything in the browser. There is no storage-key change and no schema version bump.

- **New collections:** `milestones` and `tasks`. Both default to empty, so a 2.2.0 workspace or backup loads unchanged. Unit tests confirm a 2.2.0 backup loads without losing anything.
- **New optional fields:**
  - `taskId` on daily log entries and timers;
  - board contents on Recycle Bin project items. Older Recycle Bin items without them default to an empty board.
- **Hours are snapped to the minute on load:** for example, a stored 0.6667 becomes exactly 40/60. This is lossless, because stored hours already had to be on a 5-minute step.
- **Missing references are tolerated, never rejected,** when the workspace loads. A missing milestone or category, or a deleted linked card, won't make the app discard saved data. The strict checks are on the editing paths instead.
- **Older app versions (rollback):** 2.2.0 ignores fields it doesn't know. A workspace or backup from this version therefore loads in 2.2.0 without its boards, card links or the board contents of deleted projects; projects, entries and plans are kept.
  - **Exception:** while the Recycle Bin holds a deleted **milestone or board task** (up to 72 hours after deleting one), 2.2.0 can't read the workspace at all. Its Recycle Bin only knows entries, projects and actions. This was checked by parsing new-format data with the 2.2.0 model.
  - **Effect:** importing such a backup into 2.2.0 is refused. Worse, if the same browser or desktop install is rolled back to 2.2.0 during that window, 2.2.0 treats the saved workspace as invalid and **replaces it with an empty one** (problem 3 in §6).
  - **Safe rollback steps:** download a JSON backup first; empty the Recycle Bin of milestones and board tasks (restore them, or wait for the 72 hours to pass) before rolling back; or keep this version.
- **Layout order** is saved in the browser as a device preference (`intelligile.layout.v1`), like the sidebar setting. It isn't part of backups.

## 5. Testing

### Unit tests (Vitest)
- `npm test`: **237 passed** across 18 files.
- New coverage:
  - duration formatting and parsing;
  - exact minute sums;
  - CSV import, including the workbook template and an export → import round trip;
  - typed-name matching;
  - presets, typed-range validation, reporting-month ranges and chart grouping;
  - board moves (which never change status, estimate or project), logged vs estimated time and automatic status;
  - Recycle Bin bundling and restore for milestones, tasks and projects with boards;
  - 2.2.0 backup compatibility;
  - layout order handling;
  - the new routes.
- `npm run typecheck`, `npm run build:clean` and `npm run build:desktop` all succeed.

### Independent browser testing (OpenAI Codex + Playwright)

As the brief required, the browser testing was done by **OpenAI Codex**, not Claude. Codex wrote its own tests from the brief's acceptance criteria and the user's answers. It ran them against production builds in Chromium, at desktop size and at a 390 px phone width. Codex changed no app source in any pass. The full report is `e2e/CODEX_TEST_REPORT.md`, and `npm run test:e2e` re-runs the suite.

| Pass | Result | Notes |
|---|---|---|
| 1 | 18 passed, 0 failed | Many items marked NOT VERIFIED. |
| 2 | 26 passed, 6 failed, 14 skipped | Three defects reported. |
| 3 | 42 passed, 0 failed, 4 skipped | No app defects reproduced. |
| 4 | 42 passed, 0 failed, 4 skipped | Rebuilt after the last copy edits. A manual check found the guided tour restarting at step 1 on navigation. |
| 5 | **42 passed, 0 failed, 4 skipped** | Clean web-only build. Navigation is client-side, and the tour runs through all 9 steps. |

**Which build was tested.** Passes 1 to 4 ran against a server started after `build:clean` and then `build:desktop`. The desktop export build also rewrites `.next`, so that server was serving the static-export variant, where every in-app navigation is a full page reload. That reload caused the tour restart seen in pass 4. 2.2.0 behaves identically after the same build sequence, so this is not a regression; see problem 5 in §6. Pass 5 re-ran the unchanged suite against a clean web-only build. It confirmed client-side navigation (a marker on `window` survived moving between pages) and the full tour, and Codex agreed with this explanation.

**Pass 2's three reported defects were all mistakes in the tests:**
1. The test setup restored its starting data on every page load. This erased the Recycle Bin and the saved card order after a navigation or reload.
2. One check read saved data without passing its storage key, so it always got 0.
3. One test clicked a button the instant a drag ended. dnd-kit deliberately ignores that click.

The developer reproduced each cause and passed it to Codex as a claim to check, not a fix. Codex confirmed all three, corrected only its own tests, and re-ran the full suite.

**Verified by Codex:**
- the delete dialog and Recycle Bin restore (including Undo) for all five item types;
- the block on deleting a project that has logged entries;
- hours and minutes on every page;
- CSV export, re-import and range-limited export;
- hours in the Word and PowerPoint files;
- a JSON backup, reset and restore round trip;
- every place the date range applies;
- a board timer rounding up to 5 minutes and linking to its card;
- mouse and keyboard board drags persisting, with card data unchanged;
- layout reorder, persistence and reset on all five pages;
- inline status changes, header timers, navigation, dark mode, no console errors on any page, and no horizontal overflow at 390 px.

**Not verified:** four phone-width runs were skipped:
- the CSV download and range interaction;
- the mouse board drag;
- the multi-page layout drag;
- the sidebar navigation and dark-mode flow.

Their tests depend on desktop layout or the desktop sidebar. The same behaviours passed at desktop size, and the phone runs covered the other flows.

**Not verified: desktop app deep links.** Reloading the packaged Tauri app on `/projects/<id>` or `/range/FROM..TO` wasn't tested, because it needs the packaged app, not a browser. Both are two-part paths under a known page (`projects`, `range`), and the desktop route-guard script (`lib/desktop.ts`) already saves such paths and restores them after a reload, as it does for `/weekly/<date>`. The desktop static export builds successfully.

## 6. Logical problems found in the existing app

1. **Hours displayed to one decimal place.** A 5-minute entry showed as "0.1h", and totals of many small entries drifted. Fixed by the whole-minute arithmetic.
2. **Tracked timer time was silently dropped on edit.** Editing an entry kept its tracked time only if the hours were exactly equal as decimals. A legacy 0.6667 would never match its minute value, so tracked time was lost on an unrelated edit. Fixed by comparing whole minutes.
3. **Invalid saved data resets the workspace silently.** If saved data ever fails validation, the app falls back to an empty workspace, and the next save overwrites the real data. The new features avoid this by tolerating missing references on load. The general behaviour is unchanged: see §7.
4. **No way out for projects with logged entries.** Deleting one is refused with "Reassign them first", but there is no tool to move entries to another project. It is still unbuilt: see §7.
5. **The desktop build overwrites the web build.** `npm run build:desktop` writes its static export to `.next-desktop`, but also rewrites `.next`. A `next start` after it serves the export variant, where every in-app navigation is a full page reload: the guided tour restarts, and open notifications and in-memory state are lost. 2.2.0 behaves identically. This only affects a web server started after a desktop build, not the desktop app's own files. The scripts are unchanged. Suggested fix: build the web app last, or give the desktop build a separate working copy.

## 7. Remaining issues and limitations

- **Rollback risk:** going back to 2.2.0 while a deleted milestone or board task is in the Recycle Bin wipes the workspace in that browser (§4). Follow the rollback steps in §4, or approve decision 7 in §8.
- Problems 3, 4 and 5 in §6 are still open. Recommended follow-ups:
  - instead of resetting, keep the invalid saved data and warn the user;
  - add a "Move entries to another project" tool.
  - run `build:desktop` before the web build, or keep it out of `.next`.
- Deleting a category or status, resetting the workspace, and replacing it from a backup don't use the typed-name dialog.
  - Category and status deletes are refused while in use and offer Undo.
  - Reset and Replace are bulk actions with their own warning.
- A card's status only moves forward automatically. Moving it back is manual.
- Layout order is per device and isn't included in backups.
- Custom date ranges count exact dates, while the weekly and monthly reports count whole Monday-based weeks. Totals for the same calendar month can therefore differ at month edges. The Custom report page says so.
- The four phone-width browser tests listed in §5 weren't run.

## 8. Decisions needing approval

1. **Calendar dates in range presets:** "This month" in the range picker means the calendar month, while the Overview default and the Monthly report use the reporting month.
2. **"0m" for zero durations** in tables and reports, including the Word monthly report, where weeks with no hours now show "0m" instead of "0".
3. **The CSV "Time spent" column**, placed after Hours.
4. **Deleting a project or milestone takes its board contents to the Recycle Bin with it**, and restoring brings them back.
5. **Layout order is saved per device**, not in the workspace.
6. **New dependencies:** dnd-kit (runtime) and Playwright (dev only).
7. **Rollback safety (recommended, not done):** keep deleted milestones and board tasks in a separate Recycle Bin list that 2.2.0 ignores, instead of the shared one it validates. Older versions would then just drop those items rather than reset the workspace. This is a contained change to `lib/trash.ts`, the model and the Recycle Bin page, and would need another Codex test run.
8. **Release:** no version bump or commit has been made. Releasing would need the version in `package.json` and `src-tauri/tauri.conf.json` bumped (for example to 2.3.0) and a commit; neither has been requested.
