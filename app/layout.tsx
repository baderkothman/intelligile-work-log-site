import type { Metadata } from 'next';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { AppProviders } from '@/components/providers/AppProviders';
import { PAGES } from '@/features/workspace/routes';
import { desktopRouteGuardScript } from '@/features/workspace/lib/desktop';
import { COLOR_MODE_STORAGE_KEY, sidebarInitScript } from '@/components/providers/preferences';

export const metadata: Metadata = {
  title: 'Intelligile — Work Log',
  description: 'A streamlined daily work log with automatically calculated weekly, monthly and yearly reports.'
  // Icons come from the logo files in this folder: favicon.ico, icon.png and apple-icon.png (Next.js file conventions).
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // suppressHydrationWarning (attributes of this element only, not its children):
  // <html> — the init scripts add the `light`/`dark` class and `data-sidebar` before React hydrates.
  // <body> — browser extensions (e.g. ColorZilla's `cz-shortcut-listen`) inject attributes before React loads.
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning><InitColorSchemeScript attribute="class" defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY} /><script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />{process.env.INTELLIGILE_DESKTOP_BUILD === '1' && <script dangerouslySetInnerHTML={{ __html: desktopRouteGuardScript(PAGES) }} />}<AppRouterCacheProvider options={{ enableCssLayer: true }}><AppProviders>{children}</AppProviders></AppRouterCacheProvider></body></html>;
}
