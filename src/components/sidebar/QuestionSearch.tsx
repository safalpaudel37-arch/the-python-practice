'use client';

import { Search } from 'lucide-react';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function QuestionSearch({ value, onChange }: Props) {
  return (
    <div className="px-3 pt-3">
      <label className="flex h-8 items-center gap-2 rounded-lg border border-line-2 bg-background px-2.5 transition-colors duration-150 focus-within:border-copper">
        <Search className="size-3.5 shrink-0 text-ink-3" strokeWidth={1.5} />
        <input
          type="search"
          placeholder="Search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
        />
      </label>
    </div>
  );
}
