import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PAGES, TITLES, parseSegments } from '@/features/workspace/routes';

type Props = { params: Promise<{ slug?: string[] }> };

// Default views are prerendered; dated URLs (e.g. /weekly/2026-11-02) render on demand.
export function generateStaticParams() {
  return [...PAGES.map(page => ({ slug: page === 'overview' ? [] : [page] })), { slug: ['daily', 'attention'] }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = parseSegments((await params).slug);
  return { title: route ? `${TITLES[route.page]} — Intelligile Work Log` : 'Page not found — Intelligile Work Log' };
}

// The view itself is rendered by the layout's WorkspaceApp from the URL; this page only rejects URLs it can't show.
export default async function WorkspacePage({ params }: Props) {
  if (!parseSegments((await params).slug)) notFound();
  return null;
}
