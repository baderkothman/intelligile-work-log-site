import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { PAGES } from '@/features/workspace/routes';
import { desktopRouteGuardScript } from '@/features/workspace/lib/desktop';
import { colorModeInitScript, sidebarInitScript, uiScaleInitScript } from '@/components/providers/preferences';

export const metadata: Metadata = {
  title: 'Intelligile — Work Log',
  description: 'A streamlined daily work log with automatically calculated weekly, monthly and yearly reports.'
  // Icons come from the logo files in this folder: favicon.ico, icon.png and apple-icon.png (Next.js file conventions).
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // suppressHydrationWarning (attributes of this element only, not its children):
  // <html> — the init scripts add the `dark` class, `data-sidebar` and the interface scale before React hydrates.
  // <body> — browser extensions (e.g. ColorZilla's `cz-shortcut-listen`) inject attributes before React loads.
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning><script dangerouslySetInnerHTML={{ __html: colorModeInitScript }} /><script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} /><script dangerouslySetInnerHTML={{ __html: uiScaleInitScript }} />{process.env.INTELLIGILE_DESKTOP_BUILD === '1' && <script dangerouslySetInnerHTML={{ __html: desktopRouteGuardScript(PAGES) }} />}<AppProviders>{children}</AppProviders></body></html>;
}
