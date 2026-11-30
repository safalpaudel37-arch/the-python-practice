'use client';

import { useState, useMemo, useEffect } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Tier, Question, QuestionStatus } from '@/lib/types';
import { TIER_LABELS, TIER_COLOR_VAR } from '@/lib/config';
import TierTabs from './TierTabs';
import QuestionSearch from './QuestionSearch';
import QuestionList from './QuestionList';
import StatusBadge from './StatusBadge';

interface Props {
  questions: Question[];
  selectedId: string;
  statuses: Record<string, QuestionStatus>;
  onSelect: (id: string) => void;
  /** When true, renders full-width (no fixed width) — used inside the mobile Sheet */
  fullWidth?: boolean;
  /** Controlled collapse state (desktop only) */
  isCollapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export default function QuestionBrowser({
  questions,
  selectedId,
  statuses,
  onSelect,
  fullWidth = false,
  isCollapsed = false,
  onToggleCollapsed,
}: Props) {
  const selectedQuestion = useMemo(
    () => questions.find((q) => q.id === selectedId),
    [questions, selectedId]
  );

  const [activeTier, setActiveTier] = useState<Tier>(selectedQuestion?.tier ?? 'simple');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyTodo, setOnlyTodo] = useState(false);

  // Keep sidebar tier synced when user opens or steps into a question in another tier
  useEffect(() => {
    if (selectedQuestion?.tier) {
      setActiveTier(selectedQuestion.tier);
    }
  }, [selectedQuestion?.tier]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return questions.filter((item) => {
      if (item.tier !== activeTier) return false;
      if (onlyTodo && statuses[item.id] === 'solved') return false;
      if (
        q &&
        !item.question.toLowerCase().includes(q) &&
        !item.topic.toLowerCase().includes(q) &&
        !item.id.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [activeTier, onlyTodo, searchQuery, questions, statuses]);

  const handleTierChange = (tier: Tier) => {
    setActiveTier(tier);
    setSearchQuery('');
  };

  const tierQuestions = useMemo(
    () => questions.filter((q) => q.tier === activeTier),
    [questions, activeTier]
  );
  const tierSolved = tierQuestions.filter((q) => statuses[q.id] === 'solved').length;
  const tierPct = tierQuestions.length
    ? Math.round((tierSolved / tierQuestions.length) * 100)
    : 0;

  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden bg-surface',
        !fullWidth && 'border-r border-line transition-[width] duration-200',
        !fullWidth && (isCollapsed ? 'w-12' : 'w-[272px]'),
        fullWidth && 'w-full'
      )}
    >
      {/* Header */}
      {!fullWidth && (
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3">
          {!isCollapsed && (
            <span className="text-xs font-medium text-ink-2">
              Questions
            </span>
          )}
          <button
            onClick={onToggleCollapsed}
            className={cn(
              'flex size-7 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-surface-2 hover:text-ink',
              isCollapsed && 'mx-auto'
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      )}

      {isCollapsed && !fullWidth ? (
        <div className="flex flex-col items-center gap-1 overflow-y-auto px-1 pt-2">
          {tierQuestions.map((q) => (
            <button
              key={q.id}
              onClick={() => onSelect(q.id)}
              title={`${q.id} — ${q.topic}`}
              className={cn(
                'flex size-8 items-center justify-center rounded-md transition-colors duration-150',
                q.id === selectedId ? 'bg-surface-2' : 'hover:bg-surface-2/60'
              )}
            >
              <StatusBadge status={statuses[q.id] ?? 'not_started'} iconOnly />
            </button>
          ))}
        </div>
      ) : (
        <>
          <TierTabs activeTier={activeTier} onTierChange={handleTierChange} questions={questions} />

          {/* Tier progress + Todo toggle */}
          <div className="px-3 pt-3">
            <div className="flex items-center justify-between pb-1.5">
              <span className="flex items-center gap-1.5 text-xs text-ink-2">
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: TIER_COLOR_VAR[activeTier] }}
                />
                <span>{TIER_LABELS[activeTier]}</span>
                <span className="font-mono text-[11px] tabular-nums text-ink-3">
                  {tierSolved}/{tierQuestions.length}
                </span>
              </span>
              <button
                onClick={() => setOnlyTodo((v) => !v)}
                className={cn(
                  'rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors duration-150',
                  onlyTodo
                    ? 'bg-surface-2 text-ink'
                    : 'text-ink-3 hover:text-ink-2'
                )}
              >
                {onlyTodo ? 'Unsolved' : 'All'}
              </button>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{ width: `${tierPct}%`, backgroundColor: TIER_COLOR_VAR[activeTier] }}
              />
            </div>
          </div>

          <QuestionSearch value={searchQuery} onChange={setSearchQuery} />
          <QuestionList
            questions={filtered}
            selectedId={selectedId}
            statuses={statuses}
            onSelect={onSelect}
          />
        </>
      )}
    </div>
  );
}
