/** True when running inside the Tauri desktop shell (the webview injects this global). */
export const isDesktopApp = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/**
 * Saves a file. In the desktop app, webviews ignore blob-URL downloads, so ask the user where to save with a native
 * dialog and write the bytes from the webview; in a browser, use a normal download link.
 */
export async function saveFile(blob: Blob, filename: string): Promise<void> {
  if (isDesktopApp()) {
    const [{ save }, { writeFile }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs')]);
    const extension = filename.includes('.') ? filename.split('.').pop() : undefined;
    const path = await save({ defaultPath: filename, filters: extension ? [{ name: extension.toUpperCase(), extensions: [extension] }] : undefined });
    if (path) await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const RESTORE_KEY = 'intelligile:restore-path';

/**
 * Props for a Link to a dated URL (e.g. /weekly/2026-11-30). The desktop build is a static export, so only the default
 * views exist as files and the router's RSC fetch for a dated path would 404. Navigate with the History API instead,
 * which the app already uses for period changes (Next.js syncs it into usePathname).
 */
export const softLink = (href: string) => ({
  href,
  prefetch: false as const,
  onClick: (event: React.MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, '', href);
  }
});

/**
 * Pre-hydration script for the static desktop build. A reload on a dated URL is answered with the overview HTML, which
 * would not match the URL and fail hydration. Rewrite the URL to `/` (the HTML actually served) and stash the real one.
 */
export const desktopRouteGuardScript = (pages: readonly string[]) => `(function(){try{var pages=${JSON.stringify(pages)};var s=location.pathname.split('/').filter(Boolean);var known=pages.indexOf(s[0])>=0&&s[0]!=='overview';var ok=s.length===0||(known&&s.length===1)||(s[0]==='daily'&&s[1]==='attention'&&s.length===2);if(ok)return;if(known)sessionStorage.setItem(${JSON.stringify(RESTORE_KEY)},location.pathname);history.replaceState(null,'','/')}catch(e){}})();`;

/** Applies the path stashed by the guard script, once the app has hydrated. */
export function restoreStashedPath() {
  try {
    const saved = sessionStorage.getItem(RESTORE_KEY);
    if (!saved) return;
    sessionStorage.removeItem(RESTORE_KEY);
    window.history.replaceState(null, '', saved);
  } catch { /* storage unavailable: stay on the base page */ }
}
