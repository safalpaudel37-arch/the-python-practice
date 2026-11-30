'use client';

import { RotateCcw } from 'lucide-react';
import HintButton from '@/components/solution/HintButton';
import { RunSubmitButtons } from '@/components/RunSubmitButtons';
import type { Question } from '@/lib/types';
import type { WrongAttemptContext } from '@/components/Compiler';

type Status = 'idle' | 'loading' | 'running' | 'error';

interface HintProps {
  question: Question;
  wrongContext: WrongAttemptContext;
}

interface Props {
  status: Status;
  bridgeReady: boolean;
  onRun: () => void;
  onSubmit: () => void;
  onReset?: () => void;
  canSubmit: boolean;
  hideRun?: boolean;
  hintProps?: HintProps;
  language?: 'python' | 'javascript' | 'sql';
  question?: Question | null;
}

export default function CompilerToolbar({
  status,
  bridgeReady,
  onRun,
  onSubmit,
  onReset,
  canSubmit,
  hideRun = false,
  hintProps,
  language = 'python',
  question,
}: Props) {
  const isRunning = status === 'running';
  const isLoading = status === 'loading' || !bridgeReady;
  const filename =
    language === 'sql' ? 'query.sql' : language === 'javascript' ? 'main.js' : 'main.py';
  const loadingLabel =
    language === 'sql'
      ? 'Loading SQL'
      : language === 'javascript'
        ? 'Loading JavaScript'
        : 'Loading Python';

  return (
    <div className="hidden h-11 shrink-0 items-center justify-between border-b border-line bg-surface px-4 lg:flex">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs text-ink-2">{filename}</span>
        {isLoading && !isRunning && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <span className="size-1.5 rounded-full bg-ink-3" />
            {loadingLabel}
          </span>
        )}
        {bridgeReady && !isRunning && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <span className="size-1.5 rounded-full bg-green" />
            ready
          </span>
        )}
        {isRunning && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-copper">
            <span className="size-1.5 rounded-full bg-copper" />
            running
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onReset && !hideRun && (
          <button
            onClick={onReset}
            title="Reset editor"
            aria-label="Reset editor"
            className="grid size-8 place-items-center rounded-lg border border-line text-ink-3 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
          >
            <RotateCcw className="size-3.5" strokeWidth={1.5} />
          </button>
        )}

        <RunSubmitButtons
          onRun={onRun}
          onSubmit={onSubmit}
          isRunning={isRunning}
          isLoading={isLoading}
          canSubmit={canSubmit}
          hideRun={hideRun}
        />

        <span className="mx-1 h-4 w-px bg-line" />

        <HintButton
          question={hintProps?.question ?? question ?? undefined}
          wrongContext={hintProps?.wrongContext}
        />
      </div>
    </div>
  );
}
