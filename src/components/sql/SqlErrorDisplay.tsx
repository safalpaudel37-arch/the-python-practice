import { AlertCircle } from 'lucide-react';

export function SqlErrorDisplay({
  title,
  message,
  hint,
}: {
  title: string;
  message: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-red/25 bg-red-100/60 p-4">
      <div className="mb-1.5 flex items-center gap-2">
        <AlertCircle className="size-4 shrink-0 text-red" strokeWidth={1.5} />
        <strong className="font-mono text-[13px] font-medium text-red">{title}</strong>
      </div>
      <p className="font-mono text-[13px] text-ink">{message}</p>
      {hint && (
        <p className="mt-2 font-sans text-xs text-ink-2">
          {hint}
        </p>
      )}
    </div>
  );
}
