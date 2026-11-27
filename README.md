# Intelligile — Next.js Work Log

The workbook conversion is now a typed Next.js App Router project with feature-based boundaries and a Material UI implementation aligned to `Design.md`.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Fresh installs and workspace resets start clean: the standard category and status choices are available, but no sample projects, tasks, reports, plans, or personal profile details are included.

## Desktop apps

- **macOS**. Run `npm install` and `npm run desktop:build` on a Mac. Open the resulting disk image in `out/desktop/` and drag **Intelligile Work Log** into **Applications**. The local build is ad-hoc signed.
- **Windows**. Install NSIS 3 in its default location or put `makensis` on your PATH. Run `npm install` and `npm run desktop:build:windows` to create offline installers and portable ZIPs for x64 and ARM64 in `out/desktop/`. Use `npm run desktop:build:windows -- x64` or `-- arm64` to build one architecture. Setup installs for the current user and adds a Start menu shortcut. For the portable version, extract the whole archive and open `Intelligile Work Log.exe` from the extracted folder. Local Windows builds are unsigned.

On Windows on Arm, use the ARM64 build for native execution. The x64 setup also accepts Windows 11 on Arm. If the app starts and displays a diagnostic message, the dialog shows the location of its startup log.

The desktop app bundles its runtime and report templates for offline use. Each device has its own workspace. To move your existing data, download a JSON backup from **Settings & data** on the source device and import it from the same screen on the destination.

## Architecture

- `app/` — document metadata, the first-paint init scripts (colour mode, sidebar), and the 404 page.
- `app/(workspace)/` — the layout mounts `WorkspaceApp` once; the optional catch-all page only validates the URL (404 for anything else) and sets the page title.
- `features/workspace/routes.ts` — the URL scheme: `/`, `/daily`, `/weekly[/YYYY-MM-DD]`, `/monthly[/YYYY-MM]`, `/yearly[/YYYY]`, `/projects`, `/settings`, `/guide`. The URL is the source of truth for the page and report period, so Back, refresh and bookmarks restore the view.
- `features/workspace/model.ts` — domain types, clean workspace defaults, and Zod schemas.
- `features/workspace/lib/` — date/report rules, storage, validation, and import/export parsing.
- `features/workspace/lib/template-export.ts` — template-preserving DOCX/PPTX report generation.
- `features/workspace/hooks/useWorkspace.ts` — client workspace state and CRUD operations.
- `features/workspace/components/WorkspaceApp.tsx` — feature views and interaction components.
- `features/workspace/components/ReportDataModal.tsx` — structured weekly and monthly report inputs.
- `components/providers/AppProviders.tsx` — the MUI 7 theme, brand tokens, focus treatment, reduced-motion behavior, and print rules.
- `proxy.ts` and `next.config.mjs` — security response headers.

## Security posture

This remains an offline-first, browser-local app: there is no server account, cloud database, or multi-user authorization boundary yet. Within that scope, the migration adds strict schema validation for local storage and imports, bounded file/storage sizes, React-escaped rendering, no dynamic HTML rendering for user data, generated UUIDs, and defense-in-depth browser security headers (CSP, frame protection, referrer policy, permissions policy, and cross-origin isolation headers).

If this becomes a shared production application, add an authenticated server-side data layer, authorization checks per workspace, CSRF protection for mutations, audit logs, encrypted backups, and rate limits. The current feature boundaries are designed so that replacing the local storage adapter does not require rewriting the reporting UI.

## Verification

```bash
npm run typecheck
npm test
npm run build:clean
```

The clean script uses Node.js filesystem APIs rather than platform-specific shell commands, so the same command works on macOS and Windows.

`npm test` runs Vitest unit tests (`*.test.ts` next to the code) for the rules every report depends on: Monday-based weeks and their month/year, CSV and JSON import, workspace validation, report-row limits, and URL parsing.

## Report templates

The weekly and monthly report screens include `Report inputs` and `Download report` actions. Weekly exports fill `public/templates/weekly-team-meeting-template.pptx`; monthly exports fill `public/templates/monthly-report-template.docx`. Work-log totals, project allocation, highlights, challenges, actions, attendance, and priorities are inserted locally in the browser. The original template files are kept unchanged.
