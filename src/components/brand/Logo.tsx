import { cn } from '@/lib/utils';

/** Flat geometric monogram + wordmark. */
export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          'grid size-7 place-items-center rounded-md font-mono text-xs font-medium',
          dark ? 'bg-surface-2 text-ink border border-line' : 'bg-ink text-surface'
        )}
      >
        PL
      </span>
      {!compact && (
        <span
          className={cn(
            'text-[16px] font-medium tracking-[-0.01em] leading-none',
            dark ? 'text-[#ededed]' : 'text-ink'
          )}
        >
          Programming Learner
        </span>
      )}
    </span>
  );
}
