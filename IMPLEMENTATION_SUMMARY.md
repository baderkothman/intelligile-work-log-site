# Implementation Summary

Author: Claude Code (development agent). Not independently verified: see `TEST_REPORT.md` / `LOGIC_AUDIT.md`, which are owned by Codex.
Claude did **not** run tests, lint, type-check or a build for this change set (by project rule). Expect Codex to find compile or test failures.

## Architecture facts that shaped the work
The app is a client-only Next.js app. All data lives in the browser (`localStorage`, key `intelligile.daily-work-log.v2`; timers in `intelligile.timers.v1`). There is **no server, database, user account, or scheduler**. Consequences, applied as assumptions:

| Requirement wording | Interpretation |
| --- | --- |
| "per user" persistence | per browser profile (same place the workspace lives) |
| "backend validation" | `validateWorkspace` + the mutators in `hooks/useWorkspace.ts` are the single authoritative gate; every write path goes through them |
| "database migration" | none needed; `trash`, `trackedMs`, `logId` are optional/defaulted so old data and old backups load unchanged |
| "reliable scheduler" | purge runs on load, every 60 s, and when the tab becomes visible; deletion time is stored as epoch ms so restarts don't reset the countdown |
| "authorization" | single local user; no roles exist. Restore/delete only through the UI; no new attack surface added |
| "simultaneous creation" | `update()` now applies changes synchronously to a ref, so name/code checks and generation happen atomically with the write |

## Requirements
| Req | Implementation |
| --- | --- |
| 2.1 Tour | `components/OnboardingTour.tsx` (no new dependency), steps highlight `data-tour` elements, falls back to the menu button / centred card on small screens; `lib/onboarding.ts` persists completion (skip or finish); "Restart guided tour" in Settings |
| 2.2 Filters | `WorkFilterBar` (`components/WorkFilters.tsx`): Hide/Show toggle (`aria-expanded`), "N active" badge, summary chips when collapsed, preference shared across pages; Daily log passes its search / date range / needs-attention as `extra` filters. Selections are never reset by collapsing |
| 2.3 Create project from entry | `components/EntryDialogs.tsx`: entry form is fully controlled; "+ Create Project" item in the project select opens a nested project dialog, selects the new project, keeps every other field; nested dialog is a sibling of the form so its submit can't reach it |
| 2.4 Project codes | `lib/projectCode.ts`: `INT-01` / `EXT-01` / `ADM-01` (next number = highest + 1, never reusing codes of recycled projects); editable; format + case-insensitive uniqueness validated live in the dialog and again in `addProject`/`editProject`; existing codes untouched unless edited; CSV import generates codes too |
| 2.5 Done needs outputs | `lib/logRules.ts` (`outputRequired`, `assertLogRules`) used by `addLog`, `editLog`, `setLogStatus`, the entry form, table status select (opens the entry on Done instead of failing silently) and CSV import (such rows are skipped). Timer-created entries start as *In progress* instead of Done. Legacy Done-without-output entries still load |
| 2.6 Weekly hours | `lib/hours.ts` is the single definition (`Not started` counts 0); used by every total, chart, table, "days worked", the PPT/Word export. Recorded hours are kept on the entry; changing status makes them count again, nothing is copied. Table shows "Not counted" under such hours |
| 2.7 Timers | Timer has optional `logId`. ▶ on a log row starts a timer bound to that entry (no dialog, no new entry; a second press resumes the same timer). "Stop & add to entry" calls `addSessionToLog`: only `hours` and `trackedMs` change (status/output/notes untouched), hours accumulate without rounding drift, capped at 24 h. Double-finish guarded by a ref; deleted target entry is explained; Undo restores the previous entry. Reload/interruption: timer state (accumulated + `runningSince`) is persisted as before |
| 2.8 Context-specific create | Header/FAB button per page: Daily → "New entry", Overview → "Log work", Projects → "Add project", Week/Month plan → "New action" (opens the action dialog: only action fields, saved to the plan), Reports/Recycle Bin/Settings/Guide → none |
| 2.9 Recycle Bin | `trash` array in the workspace; `lib/trash.ts`; confirm dialog (names the item) before deleting logs, projects, plan actions; `/trash` page (name, type, deleted, expires, time left, Restore); 72 h retention (`TRASH_RETENTION_MS`); purge as described above; restore checks (expired, id exists, project/category/status present, name/code conflicts, plan full; plan items lose a missing project); Undo toast uses the same restore |

## Files
New: `lib/hours.ts`, `lib/logRules.ts`, `lib/projectCode.ts`, `lib/trash.ts`, `lib/onboarding.ts`, `components/EntryDialogs.tsx`, `components/OnboardingTour.tsx`, `components/RecycleBinView.tsx`.
Modified: `model.ts`, `routes.ts`, `hooks/useWorkspace.ts`, `lib/timers.ts`, `lib/validation.ts`, `lib/template-export.ts`, `components/WorkspaceApp.tsx`, `components/WorkFilters.tsx`, `components/ActionPlanView.tsx`, `components/ReportTables.tsx`, `components/TimerControls.tsx`, `test-fixtures.ts` (added `trash: []`).

## Data model changes (no migration required)
- `LogSchema.hours` minimum lowered from 0.5 to 0 (needed for a Not started task that has no time yet); the entry form only allows 0 for Not started / In progress.
- `LogSchema.trackedMs?: number` (timer-recorded time).
- `WorkspaceSchema.trash` (default `[]`), `TrashItemSchema` (`log` | `project` | `plan`).
- `TimerSchema.logId?: string`.
- `Page` gained `'trash'` (route `/trash`).

## Decisions / assumptions not stated in the requirements
- Status names `Done`, `Not started` (case-insensitive) are the rule triggers; renaming those statuses in Settings disables the rules (pre-existing: `In progress`/`On hold` are hard-coded the same way).
- Deleting a project with logged tasks stays blocked (existing rule); a project may be deleted while its deleted logs sit in the bin; restoring such a log tells the user to restore the project first.
- Recycle Bin covers daily log entries, projects and action-plan actions. Timer discards, categories/statuses removal keep their existing Undo toast.
- Overview keeps a "Log work" shortcut (it is the landing page); remove it if the owner considers it unnecessary.
- Tour shows once to everyone without a stored flag, including existing users.
- Plan items have no "outputs" concept, so rule 2.5 applies to daily log entries only.
- Hours exclusion applies to totals only; the raw CSV export still lists every entry with its hours and status.

## Dependencies
None added or removed.

## Known limitations
- Workspace changes are not synchronised between two open tabs (pre-existing); timers are.
- Timers whose entry was deleted must be discarded or the entry restored.
- Existing unit tests were not updated or run by Claude; `routes`, `timers`, `validation` and fixtures-based tests may need Codex's attention.

## Round 1 defect resolution (Claude, after Codex's first QA pass; not yet re-verified)
| Codex ID | Action |
| --- | --- |
| QA-001 typecheck/build | Fixed: `outputRequired` import, Settings undo migrated to the callback API, export sort |
| QA-002 monthly export crash | Fixed: sort by aggregated `hours` |
| QA-003 Done-rule bypasses | Partly fixed: renaming a status to Done is refused when entries lack outputs; reserved statuses (Done / Not started / In progress) can no longer be renamed or deleted. **Decision for review:** JSON backup restore and Recycle Bin restore intentionally do *not* reject legacy Done-without-output entries (that would make old backups unloadable and strand deleted entries) |
| QA-004 cross-tab writes | Mitigated: the workspace now adopts another tab's save via the `storage` event. No revision/lock exists, so truly simultaneous writes can still race; the earlier "two tabs" claim in this document applied to one tab only |
| QA-005 validation | Added duplicate project/log id and duplicate project code checks. Orphan plan project references are still tolerated (rejecting would wipe legacy data on load) |
| QA-006 Settings undo | Fixed |
| QA-007 project vs plan items | Fixed: deleting a project used by action-plan items is blocked with a message |
| QA-008 / 013 / 015 tour | Fixed: MUI `FocusTrap` (focus contained, restored on close), card `maxHeight` with scroll, explicit transition properties. The drawer is still not opened per step on phones (menu button is highlighted instead) |
| QA-009 In progress | Fixed by reserving the status names |
| QA-010 timers | `start` now uses the latest list; finish is still two separate persistence steps (guarded against double finish only) |
| QA-011 CSV formula injection, QA-014 performance | Out of scope (pre-existing); left open and documented in `LOGIC_AUDIT.md` |
| QA-012 Mon–Fri label | Fixed: Mon–Sun |
