import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AVAILABLE_TABLES } from './seedData';
import { SqlResultTable } from './SqlResultTable';
import type { SqlExecutionResult } from './usePglite';

interface TableData {
  columns: string[];
  rows: Record<string, unknown>[];
}

interface Props {
  runQuery: (sql: string) => Promise<SqlExecutionResult>;
  ready: boolean;
  refreshKey?: number;
}

export function SqlSchemaPanel({ runQuery, ready, refreshKey = 0 }: Props) {
  const [tableData, setTableData] = useState<Record<string, TableData | null>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ready) return;
    setLoading(true);
    Promise.all(
      AVAILABLE_TABLES.map(async (table) => {
        const result = await runQuery(`SELECT * FROM ${table.name} LIMIT 100;`);
        if (result.status === 'success' && result.results.length > 0) {
          return [table.name, result.results[0]] as const;
        }
        return [table.name, null] as const;
      })
    ).then((entries) => {
      setTableData(Object.fromEntries(entries));
      setLoading(false);
    });
  // runQuery is stable (useCallback with no deps), so it's safe to omit
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, refreshKey]);

  return (
    <div className="font-mono text-xs">
      {loading && (
        <p className="mb-2 font-sans text-xs text-ink-3">Refreshing tables</p>
      )}
      <div className="flex flex-col gap-1.5">
        {AVAILABLE_TABLES.map((table) => {
          const data = tableData[table.name];
          return (
            <details key={table.name} className="group">
              <summary className="flex cursor-pointer select-none list-none items-center gap-1.5 py-0.5 text-ink transition-colors duration-150 hover:text-copper">
                <ChevronRight
                  className="size-3.5 shrink-0 text-ink-3 transition-transform duration-150 group-open:rotate-90"
                  strokeWidth={1.5}
                />
                <span>{table.name}</span>
                {data != null && (
                  <span className="tabular-nums text-ink-3">({data.rows.length} rows)</span>
                )}
              </summary>

              <div className="mt-1.5 pl-1">
                {data == null ? (
                  <p className="px-1 font-sans text-xs text-ink-3">
                    {loading ? 'Loading' : 'No data'}
                  </p>
                ) : (
                  <SqlResultTable results={[data]} />
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
