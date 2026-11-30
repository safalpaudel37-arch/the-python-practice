import { ArrowRight } from 'lucide-react';
import { MAX_ATTEMPTS } from '@/lib/config';
import { AttemptDots } from './AttemptsCounter';

interface Props {
  onReveal: () => void;
}

export default function RevealPrompt({ onReveal }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-2.5">
      <AttemptDots attemptCount={MAX_ATTEMPTS} />
      <p className="text-[13px] text-ink-2">
        {MAX_ATTEMPTS} attempts used — keep trying or view the solution.
      </p>
      <button
        onClick={onReveal}
        className="ml-auto flex h-8 items-center gap-1.5 rounded-lg border border-line-2 bg-surface-2 px-3 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-background"
      >
        Reveal solution
        <ArrowRight className="size-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
