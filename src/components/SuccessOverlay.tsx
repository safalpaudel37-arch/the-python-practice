'use client';

import { ArrowRight, Check } from 'lucide-react';
import type { SolveReward } from '@/lib/tracking';

interface Props {
  show: boolean;
  reward?: SolveReward | null;
  onNext: () => void;
  onReview: () => void;
}

/** Calm floating completion bar — lets the learner review or advance at their own pace. */
export default function SuccessOverlay({ show, reward, onNext, onReview }: Props) {
  if (!show) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border border-line-2 bg-surface px-4 py-3 shadow-[var(--shadow-lg)] animate-[pp-slideup_.2s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-green-100 text-green">
          <Check className="size-4" strokeWidth={2} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">Correct</p>
          {reward?.firstSolve && (
            <p className="font-mono text-xs tabular-nums text-ink-3">
              +10 pts · {reward.streak}-day streak
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={onReview}
            className="h-8 rounded-lg border border-line-2 px-3 text-xs font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
          >
            Stay
          </button>
          <button
            onClick={onNext}
            className="flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
          >
            Next
            <ArrowRight className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
