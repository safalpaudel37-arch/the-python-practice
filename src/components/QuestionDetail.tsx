'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import { formatTopic } from '@/lib/utils';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { TYPE_SHORT_LABELS } from '@/lib/config';
import { splitPrompt } from '@/lib/questions';
import type { Question } from '@/lib/types';

interface Props {
  question: Question | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Splits prompt prose from any embedded code block so prose renders in readable
 * body type and code snippets render in monospace.
 */
function parsePromptDisplay(question: Question): {
  prose: string;
  codeBlock: string | null;
  codeInEditor: 'blanks' | 'bug' | null;
} {
  if (question.type === 'fill_in_the_blank' || question.type === 'spot_the_bug') {
    const { prose, code } = splitPrompt(question);
    if (code) {
      return {
        prose,
        codeBlock: null,
        codeInEditor: question.type === 'spot_the_bug' ? 'bug' : 'blanks',
      };
    }
  }

  if (question.type === 'output_prediction' || question.type === 'what_is_the_result') {
    const { prose, code } = splitPrompt(question);
    if (code) {
      return { prose, codeBlock: code, codeInEditor: null };
    }
  }

  return { prose: question.question, codeBlock: null, codeInEditor: null };
}

export default function QuestionDetail({ question, open, onOpenChange }: Props) {
  if (!question) {
    return (
      <div className="border-b border-line bg-surface px-4 py-3 text-sm text-ink-2">
        Select a question to begin
      </div>
    );
  }

  const { prose, codeBlock, codeInEditor } = parsePromptDisplay(question);

  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <div className="border-b border-line bg-surface">
        <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors duration-150 hover:bg-surface-2/50">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2">
              {TYPE_SHORT_LABELS[question.type] ?? question.type}
            </span>
            <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-xs text-ink-2">
              {formatTopic(question.topic)}
            </span>
            {!open && (
              <p className="min-w-0 truncate text-sm text-ink-2">
                {prose.split('\n')[0]}
              </p>
            )}
          </div>
          <span className="shrink-0 text-ink-3">
            {open ? (
              <ChevronDown className="size-4" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="size-4" strokeWidth={1.5} />
            )}
          </span>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="space-y-3 px-4 pb-4 pt-1">
            <p className="max-w-3xl whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink">
              {prose}
            </p>
            {codeBlock && (
              <pre className="max-w-3xl overflow-x-auto whitespace-pre-wrap rounded-lg border border-line bg-code-bg p-3.5 font-mono text-[13px] leading-relaxed text-code-ink">
                {codeBlock}
              </pre>
            )}
            {codeInEditor === 'blanks' && (
              <p className="text-xs text-ink-3">
                Fill in the <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-copper">___</code> blanks in the editor below.
              </p>
            )}
            {codeInEditor === 'bug' && (
              <p className="text-xs text-ink-3">
                Find and fix the bug in the editor below.
              </p>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
