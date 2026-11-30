'use client';

import { useState, useEffect } from 'react';
import { Lightbulb, Lock, X } from 'lucide-react';
import type { Question } from '@/lib/types';
import type { WrongAttemptContext } from '@/components/Compiler';

interface Props {
  question?: Question;
  /** Undefined until the user has a wrong attempt — the hint stays locked. */
  wrongContext?: WrongAttemptContext;
}

type HintState = 'idle' | 'loading' | 'shown' | 'error';

export default function HintButton({ question, wrongContext }: Props) {
  const [open, setOpen] = useState(false);
  const [hintState, setHintState] = useState<HintState>('idle');
  const [hintText, setHintText] = useState('');

  useEffect(() => {
    setHintState('idle');
    setHintText('');
  }, [wrongContext]);

  const locked = !question || !wrongContext;

  const fetchHint = async () => {
    if (!question || !wrongContext) return;
    setHintState('loading');
    try {
      const res = await fetch('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: question.id,
          questionText: question.question,
          questionType: question.type,
          questionLanguage: question.language,
          correctAnswer: question.answer,
          userCode: wrongContext.userCode,
          userAnswer: wrongContext.userAnswer,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = await res.json();
      if (!res.ok || !data.hint) throw new Error(data.error ?? 'No hint');
      setHintText(data.hint);
      setHintState('shown');
    } catch {
      setHintState('error');
    }
  };

  const handleOpen = () => {
    if (locked) return;
    setOpen(true);
    if (hintState === 'idle' || hintState === 'error') {
      fetchHint();
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        disabled={locked}
        title={locked ? 'Submit an attempt first to unlock a hint' : 'Get a hint'}
        className={
          locked
            ? 'flex h-8 cursor-not-allowed items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 text-[13px] font-medium text-ink-3'
            : 'flex h-8 items-center gap-1.5 rounded-lg border border-line-2 bg-surface px-3 text-[13px] font-medium text-copper transition-colors duration-150 hover:bg-copper-050'
        }
      >
        <Lightbulb className="size-3.5" strokeWidth={1.5} />
        Hint
        {locked && <Lock className="size-3" strokeWidth={1.5} />}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-4 animate-[pp-fadein_.16s_ease_both]"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Hint"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-line-2 bg-surface shadow-[var(--shadow-lg)] animate-[pp-pop_.2s_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <span className="flex items-center gap-2 text-sm font-medium text-ink">
                <Lightbulb className="size-4 text-copper" strokeWidth={1.5} />
                Hint
              </span>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close hint"
                className="grid size-7 place-items-center rounded-lg text-ink-3 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-5">
              {hintState === 'loading' && (
                <div className="space-y-2.5">
                  <div className="pp-skeleton h-3 w-full rounded" />
                  <div className="pp-skeleton h-3 w-5/6 rounded" />
                  <div className="pp-skeleton h-3 w-3/5 rounded" />
                  <p className="pt-1 text-xs text-ink-3">Generating hint</p>
                </div>
              )}

              {hintState === 'shown' && (
                <p className="text-sm leading-relaxed text-ink animate-[pp-fadein_.2s_ease_both]">
                  {hintText}
                </p>
              )}

              {hintState === 'error' && (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-red">Could not generate a hint.</p>
                  <button
                    onClick={fetchHint}
                    className="self-start rounded-lg border border-line-2 px-3 py-1.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
                  >
                    Try again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
