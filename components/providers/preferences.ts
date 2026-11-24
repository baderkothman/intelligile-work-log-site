// UI preferences that must apply before first paint. Shared by the server layout (inline init scripts) and client
// components, so this module must not be 'use client'.

// Predates the CSS-variables theme; keeping it preserves each user's saved 'light' / 'dark' choice.
export const COLOR_MODE_STORAGE_KEY = 'intelligile.color-mode';

export const SIDEBAR_STORAGE_KEY = 'intelligile.sidebar-collapsed';
// The init script sets this attribute on <html>; CSS keyed on it sizes and lays out the rail, so the
// server-rendered sidebar is already correct on first paint. The rail only exists on desktop (MUI `md` and up).
// Use `html`, not `:root`: when nested as `<selector> &`, Emotion treats a leading `:` as a pseudo-class of the
// element itself (`.x:root[...] .x`), which never matches.
export const SIDEBAR_COLLAPSED_SELECTOR = 'html[data-sidebar="collapsed"]';
// Same rule for nested dark-mode selectors; the `dark` class is set on <html> by InitColorSchemeScript.
export const DARK_SELECTOR = 'html.dark';
export const SIDEBAR_RAIL_MEDIA = '@media (min-width:900px)';

export const sidebarInitScript = `try{if(localStorage.getItem(${JSON.stringify(SIDEBAR_STORAGE_KEY)})==='1')document.documentElement.setAttribute('data-sidebar','collapsed')}catch(e){}`;
