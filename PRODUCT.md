# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

All Intelligile staff (employees and interns). Each person logs their own work in their own browser and produces their own reports for the person they report to: a supervisor, a facilitator, or the weekly team meeting. Supervisors receive the exported reports; they are not confirmed as in-app users.

## Product Purpose

A personal work log that replaces Intelligile's Excel workbook. It has two jobs of equal weight:

1. **Day-to-day work management.** Log each task, time it, see where the hours went, notice what is still in progress or on hold, and plan the week and the month.
2. **Effortless formal reporting.** Turn that log into the weekly team-meeting PowerPoint and the monthly Word report with as little extra typing as possible.

Success means that a person keeps the log every day because it helps them work, and that the reports come out correct as a by-product rather than as a separate chore. When the two jobs pull against each other, neither wins by default; weigh them case by case.

## Positioning

The log *is* the report: work is captured once, and the company's own Word and PowerPoint templates are filled from it locally, keeping the workbook's rules (weeks run Monday to Sunday; a week belongs to the month its Monday falls in). It needs no account or setup.

## Operating Context

- Used throughout the working day on a desktop or laptop, with phone use for quick checks and entries.
- Weekly rhythm: the team meeting uses the PowerPoint export (last week's actions, highlights, challenges, attendance, next week's actions).
- Monthly rhythm: the Word report (hours by week, project allocation, challenges, priorities).
- Report profile fields (employee, role, reports to, facilitator, prepared for) identify whose report it is.

## Capabilities and Constraints

- **Pages:** Overview (any period; the current reporting month by default), Daily log (one day at a time, or any date range), Action plans (week/month), Reports (weekly, monthly, yearly and a custom date range, with charts), Projects (each with a board of milestones and predefined task cards), Recycle Bin, Settings & data, How it works.
- **Entries:** date, project, category, time spent (hours and minutes, in 5-minute steps; shown as 1h 30m everywhere, including the Word and PowerPoint reports), status, output and notes. Project types are Internal, External and Admin; categories and statuses are user-editable.
- **Project boards:** milestones with optional due dates, and task cards with a category and an optional estimate. Cards stay out of the daily log until started (timer) or logged; using a card moves it to In progress, logging it as Done finishes it. Cards can be dragged between milestones.
- **Deleting:** named items are deleted only after their name is typed or pasted, and wait 72 hours in the Recycle Bin.
- **Timers:** several can run in parallel; finishing one logs an entry rounded up to the next 5 minutes.
- **Exports:** templates live in `public/templates/` (`weekly-team-meeting-template.pptx`, `monthly-report-template.docx`) and are filled in the browser without being modified. There is also a JSON backup/import and a CSV export/import.
- **Data:** stored only in the browser's local storage, with no accounts, server or sync. Imports are schema-validated and size-limited.
- **Open decision: data model.** Whether the app stays browser-local permanently or later gains a shared, signed-in server version is undecided. Work should not assume either. Keep storage behind the existing adapter boundary (`features/workspace/lib/storage.ts`, `useWorkspace`) so a server can be added without rewriting the UI.

## Brand Commitments

- **Name:** Intelligile ("intelligile." with the lime full stop), used as the Intelligile Work Log.
- **Colours:** the brand palette comes from the company's Word and PowerPoint themes. `Design.md` is the authority for colours, type and tokens.
- **Voice:** plain, direct and practical; no jargon in user-facing copy.

## Evidence on Hand

- The company report templates in `public/templates/`.
- Sample workspace data in `features/workspace/model.ts`, marked as examples. This includes a demo report profile with a named intern and supervisor; treat it as sample data, not as people to feature.
- There are no testimonials, metrics, customer names or usage data, and none should be invented.

## Product Principles

1. **Capture once, report everywhere.** Anything a person types should feed both their own overview and the formal reports; never ask for the same fact twice.
2. **Daily use earns the reports.** The log must be quick enough to keep every day, so the low-friction path (timers, inline edits, one-day view) comes first.
3. **Surface what needs action.** Unfinished, on-hold and overdue work should be obvious without searching.
4. **The person owns their data.** Work stays under the user's control, with backups, undo and clear warnings before anything is lost, whatever the storage model becomes.
5. **Keep the workbook's rules faithful.** Week, month and year assignments must match what the reports and supervisors expect.

## Accessibility & Inclusion

No company-specific standard has been stated. The project targets WCAG 2.2 AA in practice: labelled controls, visible focus, 40px+ targets, status never shown by colour alone, reduced-motion and reduced-transparency support, and text sizes in rem (see `docs/laws-audit-2026-11.md`).
