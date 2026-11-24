---
name: Intelligile Work Log
description: A personal work log and report generator in the three teals of the Intelligile logo, laid out like a well-kept ledger.
colors:
  ledger-teal: "#006362"
  ledger-teal-deep: "#004a49"
  logo-teal: "#018e8f"
  logo-mint: "#9fd9ca"
  mint-deep: "#86cbba"
  signal-cyan: "#00a0af"
  ink: "#17363a"
  ink-secondary: "#546a6d"
  ink-muted: "#5d7477"
  ground: "#f3f6f5"
  paper: "#ffffff"
  hairline: "#dde6e5"
  hairline-card: "#e1e8e7"
  attention-amber: "#a35a00"
  attention-wash: "#fff3df"
  done-green: "#2a7a4b"
  done-wash: "#e7f7ed"
  progress-navy: "#005cab"
  progress-wash: "#e6f2ff"
  warning-orange: "#b8400f"
  danger-red: "#b3261e"
  focus-blue: "#0089fa"
  type-internal: "#9a4d9e"
  type-external: "#00a0af"
  type-admin: "#8b9b9d"
  series-1: "#2a78d6"
  series-2: "#eb6834"
  series-3: "#1baf7a"
  series-4: "#eda100"
  series-5: "#e87ba4"
  series-6: "#008300"
  series-other: "#9aa7a8"
  night-ground: "#0b1d20"
  night-paper: "#122b2f"
  night-nav: "#091a1d"
  night-ink: "#eef8f7"
  night-ink-secondary: "#a9c3c4"
  night-teal: "#4cc3bd"
typography:
  headline:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 600
    lineHeight: 1.235
    letterSpacing: "-0.02em"
  title:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
    lineHeight: 1.6
  body:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  table:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    letterSpacing: "0.06em"
  caption:
    fontFamily: "\"Avenir Next LT Pro\", \"Avenir Next\", Avenir, \"Segoe UI\", system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.66
rounded:
  bar: "4px"
  control: "8px"
  button: "10px"
  row: "16px"
  panel: "24px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  panel: "20px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ledger-teal}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "6px 16px"
  button-primary-hover:
    backgroundColor: "{colors.ledger-teal-deep}"
  button-page-action:
    backgroundColor: "{colors.logo-mint}"
    textColor: "{colors.ledger-teal-deep}"
    rounded: "{rounded.button}"
    padding: "6px 16px"
  button-page-action-hover:
    backgroundColor: "{colors.mint-deep}"
  button-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.ledger-teal}"
    rounded: "{rounded.button}"
    padding: "5px 15px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "40px"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
  chip-done:
    backgroundColor: "{colors.done-wash}"
    textColor: "{colors.done-green}"
    rounded: "{rounded.pill}"
    height: "24px"
  chip-in-progress:
    backgroundColor: "{colors.progress-wash}"
    textColor: "{colors.progress-navy}"
    rounded: "{rounded.pill}"
    height: "24px"
  chip-on-hold:
    backgroundColor: "{colors.attention-wash}"
    textColor: "{colors.attention-amber}"
    rounded: "{rounded.pill}"
    height: "24px"
  attention-panel:
    backgroundColor: "{colors.attention-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  nav-rail:
    backgroundColor: "{colors.ledger-teal}"
    textColor: "{colors.paper}"
    width: "260px"
  nav-item-active:
    backgroundColor: "{colors.logo-mint}"
    textColor: "{colors.ledger-teal-deep}"
    rounded: "{rounded.row}"
    height: "44px"
---

# Design System: Intelligile Work Log

## Overview

**Creative North Star: "The Working Ledger"**

The app inherits the company workbook and should still read like one, only with less effort to keep. Information sits in tidy rows and columns of figures: hours line up, totals sit at the foot of each table, and every week, month and year follows the same rules as the reports built from it. The aesthetic is a ledger's: precise, numeric and calm. Ink-teal type on a cool off-white ground does most of the work, and brand colour is used the way a careful bookkeeper uses a coloured pen, to mark what matters.

Identity comes from the logo, and only from it. The logo's three tones (deep teal, teal and mint) are the whole brand palette. The solid **Ledger Teal** sidebar carries the white logo and the way around the app. **Logo Mint** marks the one action each page is for and the selected sidebar row. Everything else stays quiet: hairline-bordered panels on a flat ground, so a page of data reads as one sheet, not a pile of cards. The only warm colour in the system is the **Attention Amber** for unfinished, on-hold and overdue work. That is deliberate: it is the one thing the ledger wants you to notice.

The density is working density: tables at 13px, labelled controls, 40px+ targets and no decoration. Both themes are first-class. Dark mode is its own set of colours, re-stepped for the deep teal-black surface, not an inverted light theme.

**Key Characteristics:**

- Flat, hairline-bordered surfaces on a cool grey-green ground. Shadow is a whisper, kept for cards and overlays.
- Colours taken straight from the logo: deep teal for navigation and primary controls, mint for the page's main action and the current place in the sidebar.
- Figures first: tabular numerals, totals rows, and charts that always come with a legend or a table.
- Amber is reserved for "needs your attention", and is always paired with an icon and a text label.
- Plain words in sentence case. No eyebrow labels above headings.

## Colors

A disciplined palette drawn from the logo, deep teal, teal and mint, on cool, almost colourless neutrals, with a small, strictly semantic set of status hues.

### Primary

- **Ledger Teal** (#006362): the logo's deep teal and wordmark colour. Used for primary buttons, links, focus targets for selection, the sidebar ground, selected tabs, and the single-series bars in charts. It is the brand ink.
- **Ledger Teal Deep** (#004a49): hover and pressed states of primary controls, and text on Logo Mint (6.4:1).
- **Logo Teal** (#018e8f): the logo's middle tone, used for meter fills (project hours bars) and as the primary's light step. White text on it fails AA, so it never carries text.
- **Signal Cyan** (#00a0af): the light primary step, used as teal on dark surfaces and as the External project-type colour in charts. A deeper teal would sit too close to the Internal purple for colour-blind readers.

### Secondary

- **Logo Mint** (#9fd9ca, hover #86cbba): the logo's lightest tone. It fills the page's primary action (the "New entry" / "Add project" header button, the phone's floating button, Start a timer), the selected sidebar row, the step numbers in How it works and the text selection. Text on it is always Ledger Teal Deep. The lime from the old Office theme is retired from the UI: the logo doesn't use it.

### Tertiary

- **Attention Amber** (#a35a00, wash #fff3df): the "Needs your attention" panel and banner, in-progress and on-hold rows, overdue plan items, running timers, and the On hold status. It is never decorative.

### Neutral

- **Ink** (#17363a): body and heading text, and the base of every shadow (`rgb(13 63 67)`).
- **Ink Secondary** (#546a6d): captions, helper text and secondary labels. **Ink Muted** (#5d7477) is used for inactive statuses and the Admin chip.
- **Ground** (#f3f6f5): the page behind the panels.
- **Paper** (#ffffff): panels, cards, dialogs and table surfaces.
- **Hairline** (#dde6e5): dividers and outlined-panel borders. **Hairline Card** (#e1e8e7) is the card border.
- **Night Ground / Night Paper / Night Nav** (#0b1d20 / #122b2f / #091a1d): the dark theme's ground, surfaces and sidebar. Night text is #eef8f7 for primary and #a9c3c4 for secondary.

### Status

- **Done Green** (#2a7a4b on #e7f7ed), **In-progress Navy** (#005cab on #e6f2ff), **On-hold Amber** (#a35a00 on #fff3df), **Not-started Grey** (#5d7477 on #edf0ee). Each chip is text on a wash, so the label always carries the meaning.
- **Danger Red** (#b3261e): destructive actions (delete icons, Reset workspace) and errors. **Warning Orange** (#b8400f) is MUI's warning tone and appears only in alerts.
- **Focus Blue** (#0089fa light, #6dbbff dark): the focus ring, and nothing else.

### Data

- **Project types:** Internal purple (#9a4d9e), External cyan (#00a0af), Admin grey (#8b9b9d), the last acting as the neutral "Admin & other" bucket. Dark-theme steps are #944c99 / #0fa6b2 / #6f8183. The same colours appear in every chart and every type chip.
- **Series** (projects and categories, in fixed order): blue #2a78d6, orange #eb6834, aqua #1baf7a, yellow #eda100, magenta #e87ba4, green #008300, with grey #9aa7a8 for "Other". Dark steps live in `components/providers/AppProviders.tsx`. All of these pass the dataviz colour-blind separation checks on their surface.

### Named Rules

**The One Warm Colour Rule.** Amber means "this needs action" and nothing else. If something is amber, it must be unfinished, on hold, overdue or running; nothing decorative may borrow the hue.

**The Entity Colour Rule.** A colour belongs to a thing, not to a rank. A project keeps its series colour as its hours rise and fall, project types keep their colour in every chart and chip, and a 7th series folds into "Other" instead of generating a new hue.

**The Logo Palette Rule.** Brand colour comes only from the logo's three tones. Mint marks the page's one primary action and "you are here"; it is never a text colour on white, and nothing outside the logo's tones may stand in for the brand.

## Typography

**Display Font:** none. The system has no display face, and headings use the body family.
**Body Font:** Avenir Next LT Pro (with Avenir Next, Avenir, Segoe UI and system-ui as fallbacks)
**Label Font:** the same family, set small, semibold and tracked for table headers.

**Character:** One humanist geometric sans throughout, in sentence case. It is friendly enough for a daily tool and precise enough for columns of numbers. The font files are not bundled, so machines without Avenir fall back to Segoe UI or the system UI face.

### Hierarchy

- **Headline** (600, 2.125rem, 1.235, −0.02em): the page title, one per page, balanced wrapping. Below it sits a secondary-ink subtitle at body size, capped at about 68ch.
- **Title** (600, 1.05rem, 1.6): panel and chart titles and dialog titles, always with a caption beneath.
- **Body** (400, 0.9375rem / 15px, 1.5): running text and form values. Sizes are in rem so the browser's text-size setting is respected.
- **Body Small** (400, 0.875rem, 1.43): list rows, legends, toasts and helper copy.
- **Table** (400, 0.8125rem / 13px, tabular numerals): every data table and every hours figure.
- **Label** (600, 0.6875rem / 11px, 0.06em tracking, uppercase): table column headers only.
- **Caption** (400, 0.75rem, 1.66): metadata under titles ("5 tasks · 14h"), dates and chart axes.

### Named Rules

**The No-Eyebrow Rule.** Headings stand alone. There is no small uppercase kicker above a page or panel title; the header's section label ("Reports", "Action plans") is navigation, not decoration.

**The Tabular Figures Rule.** Hours, counts and totals use tabular numerals, so a column of figures aligns like a ledger column.

## Layout

The app shell has three parts:

- **Sidebar:** fixed on the left. It is 260px wide, collapses to a 76px rail on desktop, and becomes a temporary drawer below 900px.
- **Header:** sticky and translucent, 72px tall, with the section label and page title on the left. On the right are the date, timers, theme switch, Export CSV and the mint page action.
- **Page body:** in an `xl` container (1536px max) with 24px top padding on phones and 40px from `md` up.

Content uses a 12-column grid with a 20px gutter, which is 16px between project cards and stat tiles. Typical splits are 7/5 (main chart beside a secondary panel) and halves for paired charts. On the Overview, the Needs-your-attention panel sits beside a 2×2 block of stat tiles.

The rhythm is based on 8px steps. Panel padding is 20px, panels are 20px apart, and a page heading sits 24px above the first panel. Stat tiles stay two per row even on phones, to keep scrolling short.

Below 600px the header's page action becomes a 56px mint floating button, bottom right, within thumb reach. Pages must never scroll sideways: wide tables scroll inside their own container. Scrolling stops at the page edges with no bounce, and inner scroll areas such as lists, menus and dialogs don't hand their scroll on to the page behind them.

## Elevation & Depth

Flat and bordered. Surfaces are told apart by hairline borders and the step from Ground to Paper, not by height. Panels are outlined with no shadow. Cards (stat tiles, project cards) carry one barely-there ambient lift, and dialogs and popovers sit above the page. Buttons never have elevation. In dark mode, depth comes from a 1px inner top highlight and a deeper, blacker shadow, because the light theme's teal-tinted shadow disappears on dark surfaces.

### Shadow Vocabulary

- **Card whisper** (`box-shadow: 0 1px 2px rgb(13 63 67 / 0.06), 0 8px 24px -12px rgb(13 63 67 / 0.18)`): stat tiles and project cards in the light theme, always together with the 1px #e1e8e7 border.
- **Card whisper, night** (`box-shadow: inset 0 1px 0 rgba(214,240,240,.04), 0 10px 28px -16px rgba(0,0,0,.7)`): the same cards in the dark theme, with a `rgba(214,240,240,.10)` border.
- **Overlay, night** (`box-shadow: 0 24px 64px -16px rgba(0,0,0,.8)`): dialogs in the dark theme, with a 1px `rgba(214,240,240,.12)` border.

### Named Rules

**The Flat-by-Default Rule.** A new surface starts as an outlined panel with no shadow. It may lift only if it is a card in a collection or an overlay above the page.

**The Glass-Has-a-Job Rule.** The only translucency is the sticky header (85% surface plus a 10px blur), so content can be glimpsed scrolling beneath it. It turns solid under reduced-transparency or high-contrast preferences.

## Shapes

The shapes are soft: generously rounded containers with tighter corners on the things you operate.

- Panels, cards and the attention panel use 24px corners. Controls use 8–10px, so containers look soft and controls look precise.
- Sidebar items and list rows use 16px corners.
- Chips and badges are pills.
- Chart bars round only their data end (4px) and sit flush on the baseline. Stacked segments and pie slices are separated by a 2px gap in the surface colour, not by a stroke.

Borders are always 1px hairlines; no element carries a thick coloured edge.

## Components

### Buttons

- **Shape:** gently rounded (10px), with 16px horizontal padding. Sentence case, semibold, no uppercase, no elevation.
- **Primary:** Ledger Teal filled with white text, for the confirming action in a form or dialog. It hovers to Ledger Teal Deep.
- **Page action:** Logo Mint filled with Ledger Teal Deep text, one per page in the header (and the floating button on phones). It hovers to #86cbba.
- **Outlined:** a teal 1px outline and teal text, for secondary actions (Report inputs, Download report, Today, Show them all). Destructive variants use Danger Red.
- **Text:** a borderless teal label with a trailing arrow for "go to" links in panel headers ("Monthly report →").
- **Icon buttons:** at least 40px targets, each with an aria-label naming its target ("Edit 'Weekly team meeting'") and a tooltip.
- **Focus:** a 2px Focus Blue outline with a 2px offset, shown on keyboard focus only.

### Chips

- **Status chips:** a pill with label text on a matching wash (Done, In progress, On hold, Not started). In tables the chip is the face of an inline dropdown, so status can change without opening the edit dialog.
- **Type chips:** Internal, External and Admin on their wash, used on project cards.
- **Count chip:** a small neutral pill (for example, the Daily log count in the sidebar).

### Cards / Containers

- **Panel** (the default container): Paper with a 1px Hairline border, 24px corners, 20px padding, no shadow. Its header is a title, a caption and an optional right-aligned text action.
- **Stat tile:** a card with the whisper shadow. It has a label at the top left, a 34px tinted icon at the top right (hidden on phones), a 34px semibold figure, and a caption.
- **Empty state:** one shared pattern for every empty state: a muted 34px icon, a semibold title, one line of help (≤380px wide), and optionally the action that fills it ("Log work for today", "Add project").

### Inputs / Fields

- **Style:** an MUI outlined field, small (40px), 8px corners, a 1px border, and labels that float above the outline. In the dark theme the field sits on a 14% black wash with a 20% light border.
- **Dates:** a single date field with a calendar popover. It shows "Nov 3, 2026" and stores ISO. Date ranges are one field with a two-click calendar and quick ranges (Today, This week, Last month…).
- **Period stepper:** ‹ [date field] › plus a "Today" / "This week" button. It steps through days, weeks or months; the next arrow is disabled at today.
- **Error:** inline error-red helper text, with `role="alert"` in dialogs.

### Navigation

- **Sidebar:** a solid Ledger Teal ground (Night Nav in the dark theme) with white text.
  - The white logo (`public/brand/intelligile-logo-white.png`, 148px wide) sits at the top and links to the Overview, with "Work log" in small muted text under the wordmark. In rail mode only the white pill mark shows (`intelligile-mark-white.png`, 40px).
  - Below it are grouped links ("Your workspace", "Manage"). Each is a 44px row with 16px corners and an icon plus label.
  - The selected row fills Logo Mint with Ledger Teal Deep text. In the dark theme it is a 16% mint wash with mint text. In rail mode the rows show icons only, with tooltips.
- **Header section label:** a caption naming the sidebar section ("Reports", "Action plans") above the page title.
- **Tabs:** underline tabs in teal switch the period inside a section (Weekly / Monthly / Yearly, Week / Month).

### Needs-your-attention Panel (signature)

The one warm surface in the app. It is an Attention Wash panel with a 1px Attention Amber border. It has a warning icon, a title, a count pill, and up to four compact paper rows (task, project and date, status chip, hours) that scroll inside a 236px area. A text link at the bottom goes to the daily log. When nothing needs attention, it collapses to a one-line "All clear" panel with a green check. The same amber marks table rows (a wash plus a warning icon beside the date) and overdue plan items.

### Charts

MUI X Charts, using single-series teal bars, type-stacked columns, ranked horizontal bars, a counts line chart, and part-to-whole donuts. Every chart has a hover tooltip. Charts with two or more series have a legend, and donuts list each slice with its name, hours and share. The grid is dashed and recessive, and axis lines use the divider colour. An empty chart shows a compact muted panel ("No hours logged in this period") instead of empty axes.

## Do's and Don'ts

### Do:

- **Do** start every new surface as an outlined Paper panel (1px #dde6e5 border, 24px corners, 20px padding) on the Ground (#f3f6f5).
- **Do** use exactly one mint action per page, and deep teal for every other primary control.
- **Do** use the logo files in `public/brand/` (colour on light surfaces, white on teal or dark surfaces) instead of retyping the name as text. The app icons in `app/icon.png` and `app/apple-icon.png` show the white mark on a #006362 tile.
- **Do** use the `--wl-*` tokens and theme palette for colour, so light and dark switch together in CSS. Never branch on the theme in JavaScript.
- **Do** pair every status, type and attention colour with text, and add an icon where the meaning is urgent.
- **Do** use the shared heading, panel and empty state (`features/workspace/components/ui.tsx`) and the shared `StatusChip`.
- **Do** run a new categorical palette through the dataviz validator against both surfaces (#ffffff and #122b2f) before shipping it.
- **Do** keep tables at 13px with tabular numerals and a totals row where the workbook has one.

### Don't:

- **Don't** put an eyebrow or kicker label above a heading.
- **Don't** add a coloured stripe thicker than 1px to the edge of a row, card or callout. Mark state with a wash plus an icon.
- **Don't** use amber for anything that isn't unfinished, on hold, overdue or running.
- **Don't** add shadows to panels or buttons, or stack cards inside cards.
- **Don't** recolour, stretch or redraw the logo, or put the colour logo on a dark surface; use the white version there.
- **Don't** introduce a second display typeface or uppercase anything except table column headers.
- **Don't** generate a new chart hue for a 7th series. Fold it into "Other".
- **Don't** use a dual-axis chart. Use two charts, or one shared axis.
