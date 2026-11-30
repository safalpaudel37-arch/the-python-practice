'use client';

import { Play, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  onRun: () => void;
  onSubmit: () => void;
  isRunning: boolean;
  isLoading: boolean;
  canSubmit: boolean;
  hideRun?: boolean;
}

export function RunSubmitButtons({
  onRun,
  onSubmit,
  isRunning,
  isLoading,
  canSubmit,
  hideRun = false,
}: Props) {
  return (
    <div className="flex items-center gap-2">
      {!hideRun && (
        <button
          onClick={onRun}
          disabled={isLoading || isRunning}
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98]',
            isRunning || isLoading
              ? 'cursor-not-allowed border-line text-ink-3'
              : 'border-line-2 bg-surface text-ink hover:bg-surface-2'
          )}
        >
          {isRunning ? (
            <>
              <span className="size-3 animate-[pp-spin_.7s_linear_infinite] rounded-full border-[1.5px] border-copper border-t-transparent" />
              Running
            </>
          ) : (
            <>
              <Play className="size-3.5" strokeWidth={1.5} />
              Run
            </>
          )}
        </button>
      )}

      <button
        onClick={onSubmit}
        disabled={!canSubmit}
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98]',
          canSubmit
            ? 'bg-primary text-primary-foreground hover:opacity-90'
            : 'cursor-not-allowed bg-surface-2 text-ink-3'
        )}
      >
        <Check className="size-3.5" strokeWidth={1.5} />
        Submit
      </button>
    </div>
  );
}
