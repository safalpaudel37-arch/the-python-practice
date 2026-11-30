"use client";

import { useEffect, useRef, useState } from "react";
import { OutputLine } from "@/components/execution/worker-bridge";

type Props = {
  lines: OutputLine[];
  inputPrompt: string | null;
  onInputSubmit: (value: string) => void;
};

export default function OutputPanel({ lines, inputPrompt, onInputSubmit }: Props) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (inputPrompt !== null) {
      inputRef.current?.focus();
    }
  }, [inputPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines, inputPrompt]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = inputValue;
    setInputValue("");
    onInputSubmit(val);
  }

  function lineClass(type: OutputLine["type"]) {
    switch (type) {
      case "stderr":
      case "error":
        return "text-red";
      case "timeout":
        return "text-copper";
      default:
        return "text-green";
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface font-mono text-sm text-foreground">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-line px-4">
        <span className="text-xs font-medium text-ink-3">Output</span>
        <span className="text-[11px] text-ink-3">stdout</span>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-4">
        {lines.length === 0 && inputPrompt === null && (
          <p className="select-none font-sans text-[13px] text-ink-3">
            Run your code to view output, then submit when ready.
          </p>
        )}

        {lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-all text-[13px] leading-5 animate-[pp-fadein_.18s_cubic-bezier(0.22,1,0.36,1)_both] ${lineClass(line.type)}`}
          >
            {line.text}
          </pre>
        ))}

        {inputPrompt !== null && (
          <form onSubmit={handleSubmit} className="mt-1 flex items-center gap-1">
            <span className="whitespace-pre text-foreground">{inputPrompt}</span>
            <input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="min-w-0 flex-1 border-b border-line-2 bg-transparent text-base text-foreground caret-copper outline-none md:text-sm"
              autoComplete="off"
              spellCheck={false}
            />
          </form>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
