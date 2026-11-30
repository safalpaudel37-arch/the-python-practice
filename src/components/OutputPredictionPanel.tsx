'use client';

import { useRef, useEffect } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  canSubmit: boolean;
}

export default function OutputPredictionPanel({ value, onChange, onSubmit, canSubmit }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  return (
    <div className="flex h-full flex-col gap-3 bg-background p-4 text-foreground">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-ink-2">
          Type the exact output this code will print.
        </p>
        <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-3 sm:inline-block">
          Ctrl+Enter
        </kbd>
      </div>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Expected output"
        spellCheck={false}
        className={cn(
          'w-full flex-1 resize-none rounded-lg border border-line-2 bg-surface p-3.5',
          'font-mono text-sm text-ink outline-none transition-colors duration-150 focus:border-copper',
          'placeholder:text-ink-3'
        )}
      />
      <div className="flex justify-end lg:hidden">
        <button
          onClick={onSubmit}
          disabled={!canSubmit}
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition-colors duration-150',
            canSubmit
              ? 'bg-primary text-primary-foreground hover:opacity-90'
              : 'cursor-not-allowed bg-surface-2 text-ink-3'
          )}
        >
          <Check className="size-3.5" strokeWidth={1.5} />
          Submit
        </button>
      </div>
    </div>
  );
}
