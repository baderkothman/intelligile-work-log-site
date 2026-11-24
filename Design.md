# Intelligile Work Dashboard — Design System & Colour Palette

Extracted from the live app (`work-dashboard/src/styles/base.css`, `src/styles/app.css`, `src/ui/kit.tsx`) and the brand direction in `dashboard-analysis-plan.md`. The CSS custom properties on `:root` are the source of truth; the MUI theme mirrors them.

---

## 1. Colour palette

### 1.1 Brand colours (from the Word and PowerPoint themes)

| Token           | Hex       | Role                                                                           |
| --------------- | --------- | ------------------------------------------------------------------------------ |
| `--teal`        | `#007C85` | **Primary.** Accent, links, primary buttons, nav drawer, External project type |
| `--teal-deep`   | `#005E65` | Hover/pressed teal, selected nav item, text on teal tints                      |
| `--teal-ink`    | `#0D3F43` | Darkest teal; base of the shadow colour                                        |
| `--cyan`        | `#00A0AF` | Light primary (MUI `primary.light`)                                            |
| `--lime`        | `#C2CD23` | Highlight: text selection, the brand mark on the drawer                        |
| `--orange`      | `#F15D22` | Brand orange (decorative)                                                      |
| `--orange-ink`  | `#B8400F` | Readable orange: flags, high priority, MUI `warning`                           |
| `--purple`      | `#9A4D9E` | Internal project type                                                          |
| `--purple-deep` | `#68007F` | Dark purple                                                                    |
| `--blue`        | `#0089FA` | Focus ring                                                                     |
| `--navy`        | `#005CAB` | Secondary/info, "In progress", medium priority                                 |

> Not used: Excel's Arial/Calibri and its blue `#1F4E9E`. The workbook departs from the shared brand theme, so the app follows the Word and PowerPoint themes instead.

### 1.2 Neutrals

| Token                | Hex                                | Role                                               |
| -------------------- | ---------------------------------- | -------------------------------------------------- |
| `--ink`              | `#17363A`                          | Body text (MUI `text.primary`)                     |
| `--ink-soft`         | `#3E5A5E`                          | Secondary text                                     |
| `--muted`            | `#5D7477`                          | Muted text, inactive statuses, low priority        |
| `--paper`            | `#FFFFFF`                          | Cards and surfaces                                 |
| `--ground`           | `#F3F6F5`                          | Page background                                    |
| `--line`             | `#D8E2E1` (base) / `#E1E8E7` (app) | Dividers and borders                               |
| `--line-strong`      | `#B5C7C6` (base) / `#C9D5D4` (app) | Strong borders and scrollbars                      |
| MUI `text.secondary` | `#546A6D`                          | Secondary text and table headers in MUI components |
| MUI `divider`        | `#DDE6E5`                          | MUI dividers                                       |

`.app-root` overrides `--line` and `--line-strong` with the lighter "app" values. Those are the values on screen.

### 1.3 Semantic colours

| Token           | Hex                          | Meaning                                   |
| --------------- | ---------------------------- | ----------------------------------------- |
| `--ok`          | `#2A7A4B`                    | Success / done / on track (MUI `success`) |
| `--warn`        | `#A35A00`                    | Caution / on hold / at risk               |
| `--danger`      | `#B3261E`                    | Error / delayed project (MUI `error`)     |
| `--focus`       | `#0089FA`                    | Keyboard focus outline                    |
| Recovery notice | bg `#FFF3CD`, text `#5C3B00` | Data-recovery banner                      |

> The MUI `warning` colour is `#B8400F` (orange-ink), but the CSS `--warn` is `#A35A00` (amber). Status text uses `--warn`; MUI Alerts and Chips with `tone="warning"` use orange-ink.

### 1.4 Project type colours

Each project type has one colour, and the colour is always shown with a text label.

| Type     | Token             | Colour           |
| -------- | ----------------- | ---------------- |
| External | `--type-external` | Teal `#007C85`   |
| Internal | `--type-internal` | Purple `#9A4D9E` |
| Admin    | `--type-admin`    | Grey `#8B9B9D`   |

In the work-log app these are the `--wl-type-*` tokens used by every chart and type chip. Charts use the light cyan step for External (`#00A0AF`), because the deeper teal is too close to the purple for red-green colour-blind readers. Dark mode uses Internal `#944C99`, External `#0FA6B2` and Admin `#6F8183`. Both modes pass the dataviz colour-blind separation checks, and Admin acts as the neutral "Admin & other" bucket.

### 1.5 Status colours

There are three separate status vocabularies. Never merge them into one list. Every status is shown as an icon, a label, and a colour, so colour is never the only cue.

| Colour         | Task status | Project health | Action status |
| -------------- | ----------- | -------------- | ------------- |
| `--ok` green   | Done        | On track       | Done          |
| `--navy` blue  | In progress | —              | In progress   |
| `--warn` amber | On hold     | At risk        | Delayed       |
| `--danger` red | —           | Delayed        | —             |
| `--muted` grey | Not started | Closed         | Cancelled     |

Priority: High is `--orange-ink`, Medium is `--navy`, and Low is `--muted`. Priority labels are 12px, weight 700, with letter spacing 0.02em.

### 1.6 Tints and overlays

- Teal tints are made with `color-mix(in srgb, var(--teal) N%, #fff)`, where N is 6%, 7%, or 12% (step numbers, highlighted rows).
- Text selection is `color-mix(in srgb, var(--lime) 55%, transparent)`.
- On the teal drawer:
  - text is `#FFFFFF`;
  - soft text is `#D6F0F0`, `#C9ECEC`, or `#E2F4F4`;
  - hover is `rgb(255 255 255 / 0.12)`;
  - borders are `rgb(255 255 255 / 0.2)`;
  - a selected item is white with `--teal-deep` text.

---

## 2. Typography

| Token         | Stack                                                                            |
| ------------- | -------------------------------------------------------------------------------- |
| `--font`      | `'Avenir Next LT Pro', 'Avenir Next', Avenir, 'Segoe UI', system-ui, sans-serif` |
| `--font-demi` | `'Avenir Next LT Pro Demi', …same fallbacks` (headings)                          |

The font files are not supplied. Browsers without Avenir use the system fallbacks.

- **Body:** 15px / 1.5, weight 400 (14.5px at ≤560px). The MUI base size is 14px.
- **Headings (h1–h3):** `--font-demi`, weight 600, `text-wrap: balance`. MUI `h4` uses weight 600 and −0.02em tracking; `h6` is 1.05rem, weight 600.
- **Buttons:** weight 600, no uppercase, no letter spacing.
- **Small text sizes:** 14, 13.5, 13, 12.5, 12, and 11.5px (the nav section labels are 11.5px).
- **Large figures:** 28px.
- **Numbers:** the `.num` class uses `font-variant-numeric: tabular-nums lining-nums` and right alignment. Use it for every hours column.
- **Print:** 10.5pt body text, with 16mm × 14mm page margins.

---

## 3. Shape, elevation, and motion

| Token            | Value                                                                   |
| ---------------- | ----------------------------------------------------------------------- |
| `--radius`       | `8px` (MUI `shape.borderRadius`)                                        |
| `--radius-small` | `5px`                                                                   |
| Larger radii     | 10px for panels; 12px for cards, nav groups, and pills                  |
| Bar radius       | 2–3px                                                                   |
| `--shadow`       | `0 1px 2px rgb(13 63 67 / 0.06), 0 8px 24px -12px rgb(13 63 67 / 0.18)` |
| `--ease-out`     | `cubic-bezier(0.16, 1, 0.3, 1)`                                         |

- MUI buttons have elevation disabled, and cards use the `outlined` variant. Surfaces are separated by borders, not shadows.
- `prefers-reduced-motion: reduce` shortens all animations and transitions to 0.01ms.

---

## 4. Components (MUI 9 wrappers in `ui/kit.tsx`)

| Component                | Spec                                                                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Btn`                    | Tones: `primary` (contained teal), `secondary` (outlined teal, the default), `danger` (contained red), `quiet` (text). With only an icon, it becomes an IconButton with a tooltip. |
| `TextInput` / `TextArea` | MUI TextField, `size="small"`, full width.                                                                                                                                         |
| `SelectInput`            | Grouped options use `ListSubheader`. An option with value `''` is shown through `displayEmpty`.                                                                                    |
| `DateInput`              | MUI X DatePicker. Displays DD/MM/YYYY (`en-gb`) and stores YYYY-MM-DD.                                                                                                             |
| `Check`                  | Small checkbox with a label.                                                                                                                                                       |
| `Tag`                    | Outlined small Chip. Tones: default, primary, secondary, success, warning, error, info.                                                                                            |
| `Callout`                | MUI Alert. Tones: info, success, warning, error. Optional title.                                                                                                                   |
| Tooltips                 | Always shown with an arrow.                                                                                                                                                        |
| Table headers            | Weight 600, colour `#546A6D`.                                                                                                                                                      |

### Data visualisation

- **Type split bar:** 14px high, 2px gaps between segments, 3px radius, `--line` track. The legend is a grid of `12px swatch | label | value | 44px %`.
- **Bar rows:** grid of `label (min 140px, 46%) | track | 64px value`. The track is 10px high with a 2px radius, and the fill is `--accent`. A zero-value row shows its label in `--muted`. At ≤560px the track moves to its own row.
- **Swatches:** 10 × 10px, with a 2px radius.
- **Status glyphs:** 12px SVG, with a 1.6px stroke and round caps.
- **Icons:** 18px, with a 1.6px stroke and round caps and joins.

---

## 5. Layout and shell

- **Drawer:** a solid `--teal` column with white text and the white logo.
  - On laptops it is persistent and can be toggled.
  - At ≤820px it becomes a temporary overlay.
- **App bar:** sticky, with a `1px solid var(--line)` bottom border. `scroll-padding-top` is 72px.
- **Breakpoints:**
  - 1100px: review grids collapse to one column.
  - 820px: the drawer becomes an overlay.
  - 640px: dense tables become stacked rows.
  - 560px: phone layout (one-column forms, smaller body text).
- **Phone gutter:** pages must never scroll horizontally.

---

## 6. Accessibility rules

- Focus is shown with `outline: 2px solid var(--focus)`, a 2px offset, and a 3px radius, on `:focus-visible` only.
- A skip link (ink background, white text) slides in when focused.
- Colour is never the only way a status is shown: every status pairs a glyph and a text label with its colour.
- Use the `.sr-only` utility for labels that are read aloud but not shown.
- The interface must work fully by keyboard. Active nav links get `aria-current="page"` from TanStack Router.

---

## 7. Brand assets

- `src/assets/brand/intelligile-logo.png` is the colour master, taken from `ppt/media/image1.png`.
- `intelligile-logo-white.png` is the white logo, `intelligile-mark.png` is the colour mark, and `intelligile-mark-white.png` is the white mark.
- `public/favicon.png` is the white mark on a teal tile.
- In code, use `<Logo tone="colour" | "white" />` from `src/ui/brand.tsx` instead of a raw `<img>` tag.

---

## 8. Quick-copy tokens

```css
:root {
  /* Brand */
  --teal: #007c85;
  --teal-deep: #005e65;
  --teal-ink: #0d3f43;
  --cyan: #00a0af;
  --lime: #c2cd23;
  --orange: #f15d22;
  --orange-ink: #b8400f;
  --purple: #9a4d9e;
  --purple-deep: #68007f;
  --blue: #0089fa;
  --navy: #005cab;

  /* Neutrals */
  --ink: #17363a;
  --ink-soft: #3e5a5e;
  --muted: #5d7477;
  --paper: #ffffff;
  --ground: #f3f6f5;
  --line: #e1e8e7;
  --line-strong: #c9d5d4;

  /* Semantic */
  --ok: #2a7a4b;
  --warn: #a35a00;
  --danger: #b3261e;
  --focus: #0089fa;

  /* Project types */
  --type-external: var(--teal);
  --type-internal: var(--purple);
  --type-admin: #8b9b9d;

  /* Shape & motion */
  --radius: 8px;
  --radius-small: 5px;
  --shadow:
    0 1px 2px rgb(13 63 67 / 0.06), 0 8px 24px -12px rgb(13 63 67 / 0.18);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);

  /* Type */
  --font:
    "Avenir Next LT Pro", "Avenir Next", Avenir, "Segoe UI", system-ui,
    sans-serif;
  --font-demi:
    "Avenir Next LT Pro Demi", "Avenir Next LT Pro", "Avenir Next", Avenir,
    "Segoe UI", system-ui, sans-serif;
}
```

---

## 9. Inconsistencies found

1. **"Blue" in `CLAUDE.md`:** `CLAUDE.md` lists blue as `#005CAB`. In the code that hex is `--navy`, and `--blue` is `#0089FA`, which matches the plan.
2. **Warning colour:** the MUI warning is `#B8400F` (orange-ink), but the CSS `--warn` is `#A35A00` (amber).
3. **Muted text:** MUI uses `#546A6D` for secondary text, but the CSS `--muted` is `#5D7477`.
4. **Line colours:** the base and app values of `--line` and `--line-strong` differ (see §1.2). The app values are the ones on screen.
