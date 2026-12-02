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
