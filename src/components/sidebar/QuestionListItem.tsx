import { cn } from '@/lib/utils';
import type { Question, QuestionStatus } from '@/lib/types';
import StatusBadge from './StatusBadge';

interface Props {
  question: Question;
  status: QuestionStatus;
  isSelected: boolean;
  onClick: () => void;
}

/** Uniform 32px row: aligned status icon, mono ID, single-line title. */
export default function QuestionListItem({ question, status, isSelected, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      title={question.question}
      className={cn(
        'flex h-8 w-full items-center gap-2 rounded-lg border px-2 text-left transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isSelected
          ? 'border-line-2 bg-surface-2 text-ink'
          : 'border-transparent text-ink-2 hover:bg-surface-2/60 hover:text-ink'
      )}
    >
      <StatusBadge status={status} iconOnly className="w-4 shrink-0 justify-center" />
      <span
        className={cn(
          'w-11 shrink-0 font-mono text-[11px] tabular-nums',
          isSelected ? 'font-medium text-copper' : 'text-ink-3'
        )}
      >
        {question.id}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-[13px]',
          isSelected ? 'font-medium text-ink' : 'text-ink-2'
        )}
      >
        {question.question.split('\n')[0]}
      </span>
    </button>
  );
}
