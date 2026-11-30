import { Check, Circle, CircleDot, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuestionStatus } from '@/lib/types';

const STATUS_CONFIG: Record<
  QuestionStatus,
  { Icon: typeof Circle; label: string; className: string }
> = {
  not_started: { Icon: Circle, label: 'Not started', className: 'text-ink-3' },
  attempted: { Icon: CircleDot, label: 'Attempted', className: 'text-copper' },
  solved: { Icon: Check, label: 'Solved', className: 'text-green' },
  skipped: { Icon: ArrowRight, label: 'Skipped', className: 'text-ink-3' },
};

interface Props {
  status: QuestionStatus;
  iconOnly?: boolean;
  className?: string;
}

export default function StatusBadge({ status, iconOnly = false, className }: Props) {
  const { Icon, label, className: colorClass } = STATUS_CONFIG[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs', colorClass, className)}>
      <Icon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {!iconOnly && <span>{label}</span>}
      {iconOnly && <span className="sr-only">{label}</span>}
    </span>
  );
}
