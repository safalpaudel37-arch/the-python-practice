import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Subtle account prompt shown to guest learners on the dashboard. */
export function GuestBanner() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
      <p className="text-[13px] text-ink-2">
        Practicing as a guest — progress is saved on this device only.
      </p>
      <Link
        href="/login"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line-2 bg-background px-3 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
      >
        Create account
        <ArrowRight className="size-3.5" strokeWidth={1.5} />
      </Link>
    </div>
  );
}
