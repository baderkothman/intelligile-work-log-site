import type { Metadata } from 'next';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { AppProviders } from '@/components/providers/AppProviders';
import { COLOR_MODE_STORAGE_KEY, sidebarInitScript } from '@/components/providers/preferences';

export const metadata: Metadata = {
  title: 'Intelligile — Work Log',
  description: 'A streamlined daily work log with automatically calculated weekly, monthly and yearly reports.',
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='12' fill='%23152c2c'/%3E%3Cpath d='M15 13h6v22h-6zm11 0h7v22h-7z' fill='%23b9f068'/%3E%3C/svg%3E"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // suppressHydrationWarning (attributes of this element only, not its children):
  // <html> — the init scripts add the `light`/`dark` class and `data-sidebar` before React hydrates.
  // <body> — browser extensions (e.g. ColorZilla's `cz-shortcut-listen`) inject attributes before React loads.
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning><InitColorSchemeScript attribute="class" defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY} /><script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} /><AppRouterCacheProvider options={{ enableCssLayer: true }}><AppProviders>{children}</AppProviders></AppRouterCacheProvider></body></html>;
}
