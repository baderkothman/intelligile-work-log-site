# Intelligile — Next.js Work Log

The workbook conversion is now a typed Next.js App Router project with feature-based boundaries and a [shadcn/ui](https://ui.shadcn.com) (Radix, Tailwind CSS v4) implementation aligned to `Design.md`.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Fresh installs and workspace resets start clean: the standard category and status choices are available, but no sample projects, tasks, reports, plans, or personal profile details are included.

## Desktop app (Tauri)

The desktop app is a [Tauri 2](https://tauri.app) shell around a static export of the site: no bundled browser or Node server, about 6 MB on macOS, and offline by default.

- **Prerequisites**: Rust (`rustup`), Node, and on Windows the WebView2 runtime (preinstalled on Windows 11).
- **Develop**: `npm run desktop:dev` (runs `next dev` in a native window).
- **Build**: `npm run desktop:build`. It runs `npm run build:desktop` (static export to `.next-desktop/`), then bundles a `.app`/`.dmg` on macOS or an NSIS installer on Windows into `src-tauri/target/release/bundle/`. Build each OS on that OS (or use the release workflow).
- **Exports** (JSON, CSV, Word, PowerPoint) open a native Save dialog in the desktop app.
- **Data** lives in the app's own webview storage, separate from the browser and from the previous Electron app. To move it, download a JSON backup in **Settings & data** and import it on the other side.

### Updates

The app checks for signed updates from **Settings & data → App updates** (and once when that page opens) and installs them with one click.

1. Generate a signing key once: `npx tauri signer generate -w ~/.tauri/intelligile.key`. Keep the private key secret and backed up; losing it means installed apps can no longer be updated.
2. Put the printed **public** key in `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`, and set `plugins.updater.endpoints` to your repository's `https://github.com/<owner>/<repo>/releases/latest/download/latest.json`.
3. Add repository secrets `TAURI_SIGNING_PRIVATE_KEY` (the key file's contents) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
4. Bump `version` in `src-tauri/tauri.conf.json` and `package.json`, then push a tag such as `v2.1.0`. `.github/workflows/release.yml` builds macOS (Apple silicon) and Windows, signs the update bundles and publishes `latest.json`.

For local signed builds set `TAURI_SIGNING_PRIVATE_KEY` to the key's contents. Installers are not yet code-signed (Apple notarization, Windows certificate), so first launch shows an OS warning; in-app updates are unaffected.

## Architecture

- `app/` — document metadata, the first-paint init scripts (colour mode, sidebar), and the 404 page.
- `app/(workspace)/` — the layout mounts `WorkspaceApp` once; the optional catch-all page only validates the URL (404 for anything else) and sets the page title.
- `features/workspace/routes.ts` — the URL scheme: `/`, `/daily`, `/weekly[/YYYY-MM-DD]`, `/monthly[/YYYY-MM]`, `/yearly[/YYYY]`, `/range[/FROM..TO|/all]`, `/projects`, `/projects/<id>` (a project's board), `/settings`, `/guide`. The URL is the source of truth for the page and report period, so Back, refresh and bookmarks restore the view.
- `features/workspace/lib/duration.ts` — durations. Entries store decimal `hours` (for backups, CSV and older versions), but every sum adds whole minutes and every display reads `1h 30m`, `45m`, `8h` (zero is `0m`). Stored hours are snapped to the exact minute when the workspace loads.
- `features/workspace/lib/dateRange.ts` — the shared date-range presets (Today … All time), validation, reporting-month ranges and chart buckets used by `DateRangeInput`.
- `features/workspace/lib/board.ts` and `components/ProjectBoardView.tsx` — project boards: milestones (columns) and predefined task cards with estimates. A card reaches the daily log only through Start (a timer) or Log time. Drag-and-drop uses `@dnd-kit`, with keyboard support and menu alternatives.
- `features/workspace/lib/layout.ts` and `components/ArrangeableSections.tsx` — "Customize layout" on the overview and report pages; the section order is a per-device preference in `localStorage` (`intelligile.layout.v1`), not part of backups.
- `features/workspace/components/ConfirmDeleteDialog.tsx` — every named delete (entry, project, action, milestone, task) asks for the item's name to be typed or pasted; the item then goes to the Recycle Bin for 72 hours.
- `features/workspace/model.ts` — domain types, clean workspace defaults, and Zod schemas.
- `features/workspace/lib/` — date/report rules, storage, validation, and import/export parsing.
- `features/workspace/lib/template-export.ts` — template-preserving DOCX/PPTX report generation.
- `features/workspace/hooks/useWorkspace.ts` — client workspace state and CRUD operations.
- `features/workspace/components/WorkspaceApp.tsx` — feature views and interaction components.
- `features/workspace/components/ReportDataModal.tsx` — structured weekly and monthly report inputs.
- `app/globals.css` — the Tailwind v4 theme: shadcn tokens mapped to the brand palette, the `--wl-*` chart/chip/sidebar tokens, MUI-equivalent breakpoints, focus treatment, reduced-motion behavior, and print rules.
- `components/ui/` — the shadcn/ui components (source, edit freely); `components/providers/` — the colour-mode and tooltip/toast providers.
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

`npm test` runs Vitest unit tests (`*.test.ts` next to the code) for the rules every report depends on: Monday-based weeks and their month/year, CSV and JSON import, workspace validation, report-row limits, URL parsing, minute-exact durations, date ranges, project boards and their Recycle Bin handling, and layout preferences.

End-to-end browser tests (Playwright, written and run independently with OpenAI Codex) live in `e2e/`; see `docs/feature-improvements-2026-12.md`.

## Report templates

The weekly and monthly report screens include `Report inputs` and `Download report` actions. Weekly exports fill `public/templates/weekly-team-meeting-template.pptx`; monthly exports fill `public/templates/monthly-report-template.docx`. Work-log totals, project allocation, highlights, challenges, actions, attendance, and priorities are inserted locally in the browser. The original template files are kept unchanged.
