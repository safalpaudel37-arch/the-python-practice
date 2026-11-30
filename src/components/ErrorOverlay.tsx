'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface Props {
  show: boolean;
  onDone: () => void;
}

const ANIMATION_MS = 1600;

/** Brief, non-blocking incorrect-attempt indicator without colored glow or backdrop lock. */
export default function ErrorOverlay({ show, onDone }: Props) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => onDoneRef.current(), ANIMATION_MS);
    return () => clearTimeout(id);
  }, [show]);

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-xl border border-red/25 bg-surface px-4 py-2.5 shadow-[var(--shadow)] animate-[pp-slideup_.18s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-red-100 text-red">
          <X className="size-3.5" strokeWidth={2} />
        </span>
        <span className="text-[13px] font-medium text-ink">
          Not quite — check output or try a hint
        </span>
      </div>
    </div>
  );
}
