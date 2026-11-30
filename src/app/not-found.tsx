'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';

export default function NotFound() {
  const pathname = usePathname() ?? '/unknown';

  return (
    <div className="pp-screen flex min-h-[100dvh] flex-col bg-background text-foreground">
      <header className="mx-auto flex h-14 w-full max-w-[1120px] items-center px-6">
        <Link href="/" aria-label="Programming Learner home">
          <Logo />
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <p className="font-mono text-xs tabular-nums text-ink-3">404</p>
        <h1 className="mt-2 text-2xl font-medium tracking-[-0.015em] text-ink md:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-2">
          Nothing is mapped to <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink">{pathname}</code>.
        </p>

        <div className="mt-7 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
          >
            Back to home
          </Link>
          <Link
            href="/python"
            className="inline-flex h-10 items-center rounded-lg border border-line-2 bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
          >
            Browse problems
          </Link>
        </div>
      </main>
    </div>
  );
}
