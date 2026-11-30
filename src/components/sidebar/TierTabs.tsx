'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { TIER_LABELS, TIER_ORDER, TIER_SHORT_LABELS } from '@/lib/config';
import type { Tier, Question } from '@/lib/types';

interface Props {
  activeTier: Tier;
  onTierChange: (tier: Tier) => void;
  questions: Question[];
}

export default function TierTabs({ activeTier, onTierChange, questions }: Props) {
  const counts = useMemo(
    () =>
      Object.fromEntries(
        TIER_ORDER.map((tier) => [tier, questions.filter((q) => q.tier === tier).length])
      ),
    [questions]
  );

  return (
    <div className="px-3 pt-3">
      <div className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-surface-2 p-1">
        {TIER_ORDER.map((tier) => {
          const active = activeTier === tier;
          return (
            <button
              key={tier}
              onClick={() => onTierChange(tier)}
              title={`${TIER_LABELS[tier]} — ${counts[tier]} questions`}
              className={cn(
                'h-7 rounded-md text-xs font-medium transition-colors duration-150',
                active
                  ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                  : 'text-ink-2 hover:text-ink'
              )}
            >
              {TIER_SHORT_LABELS[tier]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
