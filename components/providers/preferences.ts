// UI preferences that must apply before first paint. Shared by the server layout (inline init scripts) and client
// components, so this module must not be 'use client'.

// Predates the CSS-variables theme; keeping it preserves each user's saved 'light' / 'dark' choice.
export const COLOR_MODE_STORAGE_KEY = 'intelligile.color-mode';

export const SIDEBAR_STORAGE_KEY = 'intelligile.sidebar-collapsed';
// The init script below sets `data-sidebar="collapsed"` on <html>; CSS keyed on it (globals.css, and the sidebar's own
// classes) sizes and lays out the rail, so the server-rendered sidebar is already correct on first paint.
// The rail only exists on desktop (md and up, 900px).

export const sidebarInitScript = `try{if(localStorage.getItem(${JSON.stringify(SIDEBAR_STORAGE_KEY)})==='1')document.documentElement.setAttribute('data-sidebar','collapsed')}catch(e){}`;

// Adds the `dark` class to <html> before first paint, so there is no flash. The stored value is 'light' | 'dark' | 'system'
// (a missing value means 'system'), the same format the previous MUI theme wrote, so each user's saved choice carries over.
export const colorModeInitScript = `try{var m=localStorage.getItem(${JSON.stringify(COLOR_MODE_STORAGE_KEY)})||'system';var d=m==='dark'||(m!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`;

// Interface scale (features/workspace/lib/uiScale.ts): a percentage applied as the root font size, before first paint
// so the page never flashes at 100%. Out-of-range or junk values fall back to 100%.
export const UI_SCALE_STORAGE_KEY = 'intelligile.ui-scale.v1';
export const uiScaleInitScript = `try{var s=Number(localStorage.getItem(${JSON.stringify(UI_SCALE_STORAGE_KEY)}));if(s>=70&&s<=150&&s!==100){s=Math.round(s/10)*10;document.documentElement.style.fontSize=s+'%';document.documentElement.setAttribute('data-scale',String(s))}}catch(e){}`;
