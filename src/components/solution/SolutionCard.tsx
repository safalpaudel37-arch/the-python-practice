import { Check, RotateCcw, ArrowRight } from 'lucide-react';
import type { Question } from '@/lib/types';
import { AUTO_CHECK_TYPES } from '@/lib/config';

interface Props {
  question: Question;
  onTryAgain: () => void;
  onNextQuestion: () => void;
  onMarkSolved: () => void;
}

export default function SolutionCard({
  question,
  onTryAgain,
  onNextQuestion,
  onMarkSolved,
}: Props) {
  const isCodeAnswer = !AUTO_CHECK_TYPES.has(question.type);

  return (
    <div className="px-4 py-4 animate-[pp-slideup_.2s_cubic-bezier(0.22,1,0.36,1)_both]">
      <p className="mb-3 text-xs font-medium text-copper">
        Solution
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-code-bg p-3.5 font-mono text-xs leading-relaxed text-code-ink">
          {question.answer}
          {question.alternative_answer && (
            <>
              {'\n\n'}
              <span className="text-white/40"># Alternative solution:</span>
              {'\n'}
              {question.alternative_answer}
            </>
          )}
        </pre>

        <div className="flex flex-col justify-between gap-4">
          {question.explanation ? (
            <p className="text-[13.5px] leading-relaxed text-ink-2">
              {question.explanation}
            </p>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onTryAgain}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-line-2 px-3 text-[13px] font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
            >
              <RotateCcw className="size-3.5" strokeWidth={1.5} />
              Try again
            </button>
            {isCodeAnswer && (
              <button
                onClick={onMarkSolved}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-line-2 px-3 text-[13px] font-medium text-green transition-colors duration-150 hover:bg-green-100"
              >
                <Check className="size-3.5" strokeWidth={1.5} />
                Mark solved
              </button>
            )}
            <button
              onClick={onNextQuestion}
              className="ml-auto flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
            >
              Next
              <ArrowRight className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
