import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-background p-6 text-center">
    <div>
      {/* Colour logo on light; the white logo on dark, where the deep-teal wordmark would disappear. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/intelligile-logo.png" alt="Intelligile" width={1055} height={424} className="mx-auto mb-8 block h-auto w-[180px] dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/intelligile-logo-white.png" alt="Intelligile" width={1055} height={424} className="mx-auto mb-8 hidden h-auto w-[180px] dark:block" />
      <h1 className="text-3xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mb-6 mt-2 text-muted-foreground">The link may be mistyped, or the date in it isn’t valid.</p>
      <Button asChild><Link href="/">Go to your overview</Link></Button>
    </div>
  </main>;
}
