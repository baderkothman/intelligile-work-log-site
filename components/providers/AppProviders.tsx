'use client';

import { CssBaseline, GlobalStyles, ThemeProvider, createTheme } from '@mui/material';
import { grey } from '@mui/material/colors';
import { useColorScheme } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/en-gb';
import type { ReactNode } from 'react';
import { COLOR_MODE_STORAGE_KEY, SIDEBAR_COLLAPSED_SELECTOR, SIDEBAR_RAIL_MEDIA } from './preferences';

// Both colour schemes are emitted as CSS variables. The server-rendered page is identical for every user, and
// InitColorSchemeScript (app/layout.tsx) adds the `dark` class to <html> before first paint, so there is no flash.
// Anything that differs by mode must therefore be expressed in CSS (theme.applyStyles or the --wl-* tokens below),
// never by branching on the mode in JS during render.
const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: { primary: { main: '#006362', dark: '#004a49', light: '#018e8f', contrastText: '#ffffff' }, secondary: { main: '#9fd9ca', dark: '#86cbba', light: '#c9ebe2', contrastText: '#004a49' }, success: { main: '#2a7a4b' }, warning: { main: '#b8400f' }, error: { main: '#b3261e' }, info: { main: '#005cab' }, background: { default: '#f3f6f5', paper: '#ffffff' }, text: { primary: '#17363a', secondary: '#546a6d' }, divider: '#dde6e5' } },
    dark: { palette: { primary: { main: '#4cc3bd', dark: '#018e8f', light: '#9fd9ca', contrastText: '#062b2a' }, secondary: { main: '#9fd9ca', dark: '#86cbba', light: '#c9ebe2', contrastText: '#0b2a29' }, success: { main: '#70c48a' }, warning: { main: '#f2a35d' }, error: { main: '#f27a72' }, info: { main: '#6dbbff' }, background: { default: '#0b1d20', paper: '#122b2f' }, text: { primary: '#eef8f7', secondary: '#a9c3c4' }, divider: 'rgba(214,240,240,.12)', action: { hover: 'rgba(214,240,240,.06)', selected: 'rgba(88,208,215,.14)' } } }
  },
  typography: {
    fontFamily: '"Avenir Next LT Pro", "Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif',
    body1: { fontSize: '0.9375rem', lineHeight: 1.5, fontWeight: 400 }, body2: { fontWeight: 400 },
    h1: { fontWeight: 600, letterSpacing: '-0.02em' }, h2: { fontWeight: 600, letterSpacing: '-0.02em' }, h3: { fontWeight: 600, letterSpacing: '-0.02em' }, h4: { fontWeight: 600, letterSpacing: '-0.02em' }, h6: { fontSize: '1.05rem', fontWeight: 600 }, button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 }
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, paddingInline: 16 } } },
    MuiCard: { styleOverrides: { root: ({ theme }) => ({ border: '1px solid #e1e8e7', boxShadow: '0 1px 2px rgb(13 63 67 / 0.06), 0 8px 24px -12px rgb(13 63 67 / 0.18)', ...theme.applyStyles('dark', { border: '1px solid rgba(214,240,240,.10)', boxShadow: 'inset 0 1px 0 rgba(214,240,240,.04), 0 10px 28px -16px rgba(0,0,0,.7)' }) }) } },
    MuiDialog: { styleOverrides: { paper: ({ theme }) => theme.applyStyles('dark', { border: '1px solid rgba(214,240,240,.12)', boxShadow: '0 24px 64px -16px rgba(0,0,0,.8)' }) } },
    MuiOutlinedInput: { styleOverrides: { root: ({ theme }) => theme.applyStyles('dark', { backgroundColor: 'rgba(0,0,0,.14)', '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(214,240,240,.2)' }, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(214,240,240,.4)' } }) } },
    MuiTooltip: { styleOverrides: { tooltip: ({ theme }) => theme.applyStyles('dark', { backgroundColor: '#e3f0f0', color: '#0b1d20' }), arrow: ({ theme }) => theme.applyStyles('dark', { color: '#e3f0f0' }) } },
    MuiTableRow: { styleOverrides: { root: ({ theme }) => theme.applyStyles('dark', { '&.MuiTableRow-hover:hover': { backgroundColor: 'rgba(214,240,240,.04)' } }) } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    // Tables scroll sideways only when they truly don't fit; that scroll stays inside the table (no swipe-back, no page bounce).
    MuiTableContainer: { styleOverrides: { root: { overscrollBehaviorX: 'contain' } } },
    // Tighter horizontal padding (10px, 16px at the table's outer edges) so tables fit desktop widths without scrolling.
    MuiTableCell: { styleOverrides: { sizeSmall: { paddingLeft: 10, paddingRight: 10, '&:first-of-type': { paddingLeft: 16 }, '&:last-of-type': { paddingRight: 16 } }, head: ({ theme }) => ({ color: grey[700], fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', ...theme.applyStyles('dark', { color: '#b3cccd' }) }), body: { fontSize: '0.8125rem' } } },
    MuiTypography: { styleOverrides: { root: { '&.MuiTypography-body1': { fontWeight: '400 !important' }, '&.MuiTypography-body2': { fontWeight: '400 !important' }, '&.MuiTypography-caption': { fontWeight: '400 !important' }, '&.MuiTypography-overline': { fontWeight: '600 !important' }, '&.MuiTypography-h4': { fontWeight: '600 !important' }, '&.MuiTypography-h6': { fontWeight: '600 !important' } } } },
    MuiListItemText: { styleOverrides: { primary: { fontWeight: '500 !important' } } },
    MuiLinearProgress: { styleOverrides: { root: ({ theme }) => ({ backgroundColor: '#edf2ed', ...theme.applyStyles('dark', { backgroundColor: 'rgba(214,240,240,.14)' }) }) } }
  }
});

// The light scheme's MUI variables, re-applied when printing from dark mode so paper always gets the light theme.
// generateStyleSheets exists on CSS-variables themes but isn't in MUI's public types.
const printLightVars = (theme as unknown as { generateStyleSheets: () => Record<string, Record<string, string>>[] }).generateStyleSheets().find(sheet => ':root, .light' in sheet)?.[':root, .light'] ?? {};

// App-specific colour tokens (sidebar, charts, chips, tints). Components reference them as var(--wl-*).
const lightTokens = {
  colorScheme: 'light',
  '--wl-focus': '#0089fa', '--wl-scrollbar': '#c9d5d4',
  '--wl-appbar-bg': 'rgba(255,255,255,.85)', '--wl-appbar-filter': 'saturate(160%) blur(10px)',
  '--wl-tint-total': 'rgba(0,99,98,.07)', '--wl-tint-primary': 'rgba(0,99,98,.10)', '--wl-tint-success': 'rgba(42,122,75,.12)',
  '--wl-bar-project': '#018e8f',
  // Project types in the brand colours (DESIGN.md): Internal purple, External teal, Admin the neutral grey of "other".
  // Internal/External pass the dataviz colour-blind and contrast checks on this surface; charts also carry legends and tables.
  '--wl-type-internal': '#9a4d9e', '--wl-type-external': '#00a0af', '--wl-type-admin': '#8b9b9d',
  // Chart series, in fixed order (never cycled). Validated for colour-blind separation on the light surface (dataviz validator).
  '--wl-series-1': '#2a78d6', '--wl-series-2': '#eb6834', '--wl-series-3': '#1baf7a', '--wl-series-4': '#eda100', '--wl-series-5': '#e87ba4', '--wl-series-6': '#008300', '--wl-series-other': '#9aa7a8',
  '--wl-nav-bg': '#006362', '--wl-nav-fg': '#ffffff', '--wl-nav-muted': '#cdeee6', '--wl-nav-hover': 'rgba(255,255,255,.12)', '--wl-nav-selected-bg': '#9fd9ca', '--wl-nav-selected-fg': '#004a49', '--wl-nav-line': 'rgba(255,255,255,.2)', '--wl-nav-chip': 'rgba(255,255,255,.16)', '--wl-nav-border': 'transparent',
  '--wl-chip-internal-fg': '#68007f', '--wl-chip-internal-bg': '#f0e5f1', '--wl-chip-external-fg': '#006362', '--wl-chip-external-bg': '#e1f3ef', '--wl-chip-admin-fg': '#5d7477', '--wl-chip-admin-bg': '#edf1f1',
  '--wl-chip-done-fg': '#2a7a4b', '--wl-chip-done-bg': '#e7f7ed', '--wl-chip-progress-fg': '#005cab', '--wl-chip-progress-bg': '#e6f2ff', '--wl-chip-hold-fg': '#a35a00', '--wl-chip-hold-bg': '#fff3df', '--wl-chip-todo-fg': '#5d7477', '--wl-chip-todo-bg': '#edf0ee'
};
const darkTokens = {
  colorScheme: 'dark',
  '--wl-focus': '#6dbbff', '--wl-scrollbar': 'rgba(214,240,240,.22)',
  '--wl-appbar-bg': 'rgba(18,43,47,.85)',
  '--wl-tint-total': 'rgba(76,195,189,.14)', '--wl-tint-primary': 'rgba(76,195,189,.20)', '--wl-tint-success': 'rgba(112,196,138,.18)',
  '--wl-bar-project': '#4cc3bd',
  // Project types stepped for the dark surface (#122b2f) and re-validated.
  '--wl-type-internal': '#944c99', '--wl-type-external': '#0fa6b2', '--wl-type-admin': '#6f8183',
  // Same hues stepped for the dark surface, validated against #122b2f.
  '--wl-series-1': '#3987e5', '--wl-series-2': '#d95926', '--wl-series-3': '#199e70', '--wl-series-4': '#c98500', '--wl-series-5': '#d55181', '--wl-series-6': '#0ca30c', '--wl-series-other': '#6f8183',
  '--wl-nav-bg': '#0a1f1f', '--wl-nav-fg': '#d9ecec', '--wl-nav-muted': '#8fb3b5', '--wl-nav-hover': 'rgba(214,240,240,.08)', '--wl-nav-selected-bg': 'rgba(159,217,202,.16)', '--wl-nav-selected-fg': '#9fd9ca', '--wl-nav-line': 'rgba(214,240,240,.12)', '--wl-nav-chip': 'rgba(214,240,240,.1)', '--wl-nav-border': 'rgba(214,240,240,.12)',
  '--wl-chip-internal-fg': '#e2a6e6', '--wl-chip-internal-bg': 'rgba(154,77,158,.28)', '--wl-chip-external-fg': '#7de0e4', '--wl-chip-external-bg': 'rgba(0,160,175,.24)', '--wl-chip-admin-fg': '#d6e4e5', '--wl-chip-admin-bg': 'rgba(139,155,157,.24)',
  '--wl-chip-done-fg': '#a9e6bc', '--wl-chip-done-bg': 'rgba(42,122,75,.28)', '--wl-chip-progress-fg': '#9ed0ff', '--wl-chip-progress-bg': 'rgba(0,92,171,.28)', '--wl-chip-hold-fg': '#ffc28f', '--wl-chip-hold-bg': 'rgba(163,90,0,.28)', '--wl-chip-todo-fg': '#c2d1d2', '--wl-chip-todo-bg': 'rgba(93,116,119,.28)'
};

const globalStyles = {
  ':root': { ...lightTokens, '--wl-sidebar-width': '260px' }, ':root.dark': darkTokens,
  [SIDEBAR_RAIL_MEDIA]: { [SIDEBAR_COLLAPSED_SELECTOR]: { '--wl-sidebar-width': '76px' } },
  // Translucent chrome becomes solid paper when people ask for less transparency or more contrast.
  '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)': { ':root': { '--wl-appbar-bg': '#ffffff', '--wl-appbar-filter': 'none' }, ':root.dark': { '--wl-appbar-bg': '#122b2f' } },
  // Scrolling stops at the edges: no rubber-band bounce past the top or end of the page, and an inner scroll area
  // (sidebar, menus, dialogs, pickers, lists) that reaches its end doesn't hand the scroll on to the page behind it.
  // Vertical only: horizontally scrolling tables still pass vertical wheel/swipe through to the page.
  'html, body': { overscrollBehaviorY: 'none', overscrollBehaviorX: 'none' },
  '.MuiPopover-paper, .MuiMenu-paper, .MuiDialogContent-root, .MuiDrawer-paper, .MuiAutocomplete-listbox, .MuiPickersLayout-contentWrapper, .MuiYearCalendar-root, .MuiMonthCalendar-root, [data-scroll-contain]': { overscrollBehaviorY: 'contain' },
  // Nothing on the page should ever scroll it sideways; wide content scrolls inside its own container.
  body: { margin: 0, overflowX: 'clip' }, '*': { boxSizing: 'border-box', scrollbarColor: 'var(--wl-scrollbar) transparent' }, 'b, strong': { fontWeight: 600 },
  '*:focus-visible': { outline: '2px solid var(--wl-focus)', outlineOffset: 2, borderRadius: 3 },
  '::selection': { background: 'color-mix(in srgb, #9fd9ca 70%, transparent)' },
  '@media (prefers-reduced-motion: reduce)': { '*, *::before, *::after': { animationDuration: '0.01ms !important', animationIterationCount: '1 !important', transitionDuration: '0.01ms !important', scrollBehavior: 'auto !important' } },
  // Print: always the light theme on white paper, no app chrome, nothing split across pages that doesn't need to be.
  '.print-only': { display: 'none' },
  '@page': { size: 'A4', margin: '12mm' },
  '@media print': {
    // html:root outranks MUI's own `:root, .light` / `.dark` variable sheets, which come later in the cascade.
    'html:root, html:root.dark': { ...printLightVars, ...lightTokens, '--mui-palette-background-default': '#ffffff' },
    'html, body': { background: '#fff !important', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' },
    '.no-print, .MuiSnackbar-root, .MuiTooltip-popper': { display: 'none !important' },
    '.print-only': { display: 'block !important' },
    // Shadows print as grey bands, and the container's screen padding wastes the page.
    '.MuiPaper-root, .MuiCard-root': { boxShadow: 'none !important', borderColor: '#dde6e5 !important' },
    '.MuiContainer-root': { padding: '0 !important', maxWidth: 'none !important' },
    // Keep each chart or card whole; long tables may break between rows, with the header repeated.
    '.MuiCard-root, .MuiGrid-root > .MuiPaper-root, .MuiPaper-root:not(:has(table))': { breakInside: 'avoid' },
    'tr': { breakInside: 'avoid' },
    'thead': { display: 'table-header-group' },
    // Tables fit the page width: wrap instead of scrolling sideways, with tighter cells.
    '.MuiTableContainer-root': { overflow: 'visible !important' },
    'table': { width: '100% !important', tableLayout: 'auto' },
    '.MuiTableCell-root': { padding: '4px 6px !important', fontSize: '8.5pt !important', minWidth: '0 !important', whiteSpace: 'normal !important' },
    '.MuiTableCell-head': { fontSize: '7pt !important' },
    'h1, h2, h3, h6': { breakAfter: 'avoid' },
    // Inline status dropdowns print as their chip, without the arrow.
    '.MuiSelect-icon': { display: 'none !important' }
  }
} as const;

/** Toggle between light and dark. Read the active mode from CSS (the `dark` class on <html>), not from here, to avoid a flash. */
export function useColorMode() {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolved = mode === 'system' ? systemMode : mode;
  return { toggleColorMode: () => setMode(resolved === 'dark' ? 'light' : 'dark') };
}

export function AppProviders({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme} defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY} disableTransitionOnChange>
    <CssBaseline />
    <GlobalStyles styles={globalStyles} />
    {/* en-gb: calendars start on Monday, matching the app's Monday-based weeks. Pickers set their own display formats. */}
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">{children}</LocalizationProvider>
  </ThemeProvider>;
}
