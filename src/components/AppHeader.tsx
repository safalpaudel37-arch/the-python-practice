'use client';

import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Keyboard, Menu, Moon, Sun } from 'lucide-react';
import { RunSubmitButtons } from '@/components/RunSubmitButtons';
import HintButton from '@/components/solution/HintButton';
import { Logo } from '@/components/brand/Logo';
import { UserMenu } from '@/components/auth/UserMenu';
import { TIER_COLOR_VAR, TIER_LABELS } from '@/lib/config';
import type { Question, QuestionStatus } from '@/lib/types';
import type { CurrentUser } from '@/lib/auth/user';
import type { WrongAttemptContext } from '@/components/Compiler';

interface HintProps {
  question: Question;
  wrongContext: WrongAttemptContext;
}

interface Props {
  isDark: boolean;
  onToggleTheme: () => void;
  onMobileMenuOpen: () => void;
  onRun: () => void;
  onSubmit: () => void;
  onShowShortcuts: () => void;
  onPrevQuestion?: () => void;
  onNextQuestion?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  tierPosition?: { index: number; total: number } | null;
  isRunning: boolean;
  isLoading: boolean;
  canSubmit: boolean;
  statuses: Record<string, QuestionStatus>;
  showBackButton?: boolean;
  hideRun?: boolean;
  hintProps?: HintProps;
  question?: Question | null;
  user?: CurrentUser | null;
}

export default function AppHeader({
  isDark,
  onToggleTheme,
  onMobileMenuOpen,
  onRun,
  onSubmit,
  onShowShortcuts,
  onPrevQuestion,
  onNextQuestion,
  hasPrev = false,
  hasNext = false,
  tierPosition = null,
  isRunning,
  isLoading,
  canSubmit,
  statuses,
  showBackButton = false,
  hideRun = false,
  hintProps,
  question,
  user = null,
}: Props) {
  const totalSolved = Object.values(statuses).filter((s) => s === 'solved').length;
  const backHref = `/${question?.language ?? 'python'}`;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4">
      {/* Left: navigation + context */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {showBackButton ? (
          <Link
            href={backHref}
            aria-label="Back to questions"
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-background text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            <ArrowLeft className="size-4" strokeWidth={1.5} />
          </Link>
        ) : (
          <button
            onClick={onMobileMenuOpen}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-ink-2 transition-colors duration-150 hover:text-ink lg:hidden"
            aria-label="Open question browser"
          >
            <Menu className="size-4" strokeWidth={1.5} />
          </button>
        )}

        <Link href="/" className="hidden shrink-0 sm:block">
          <Logo compact />
        </Link>

        {question && (
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-4 w-px bg-line hidden sm:block" />
            <span className="font-mono text-xs font-medium tabular-nums text-ink">
              {question.id}
            </span>
            <span className="hidden items-center gap-1.5 text-xs text-ink-2 sm:inline-flex">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: TIER_COLOR_VAR[question.tier] }}
              />
              {TIER_LABELS[question.tier]}
            </span>
          </div>
        )}

        {/* Question stepper */}
        {(onPrevQuestion || onNextQuestion) && (
          <div className="ml-1 flex items-center gap-1">
            <button
              onClick={onPrevQuestion}
              disabled={!hasPrev}
              title="Previous question (Ctrl/Cmd + Left)"
              aria-label="Previous question"
              className="grid size-7 place-items-center rounded-md border border-line text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" strokeWidth={1.5} />
            </button>
            {tierPosition && (
              <span className="hidden px-1 font-mono text-[11px] tabular-nums text-ink-3 md:inline">
                {tierPosition.index}/{tierPosition.total}
              </span>
            )}
            <button
              onClick={onNextQuestion}
              disabled={!hasNext}
              title="Next question (Ctrl/Cmd + Right)"
              aria-label="Next question"
              className="grid size-7 place-items-center rounded-md border border-line text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" strokeWidth={1.5} />
            </button>
          </div>
        )}

        {totalSolved > 0 && (
          <span className="hidden font-mono text-xs tabular-nums text-ink-3 xl:inline">
            {totalSolved} solved
          </span>
        )}
      </div>

      {/* Right: actions + utilities */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex items-center gap-2 lg:hidden">
          <RunSubmitButtons
            onRun={onRun}
            onSubmit={onSubmit}
            isRunning={isRunning}
            isLoading={isLoading}
            canSubmit={canSubmit}
            hideRun={hideRun}
          />
          <HintButton question={question ?? undefined} wrongContext={hintProps?.wrongContext} />
        </div>

        <button
          onClick={onShowShortcuts}
          className="hidden size-8 place-items-center rounded-lg border border-line bg-surface text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink sm:grid"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard className="size-4" strokeWidth={1.5} />
        </button>

        <button
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
        >
          {isDark ? (
            <Sun className="size-4" strokeWidth={1.5} />
          ) : (
            <Moon className="size-4" strokeWidth={1.5} />
          )}
        </button>

        <UserMenu user={user} />
      </div>
    </header>
  );
}
