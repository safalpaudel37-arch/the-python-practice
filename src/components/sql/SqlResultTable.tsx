export interface QueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
}

export function SqlResultTable({ results }: { results: QueryResult[] }) {
  return (
    <div className="flex flex-col gap-4">
      {results.map((result, i) => (
        <div key={i}>
          {results.length > 1 && (
            <p className="mb-1.5 font-mono text-xs text-ink-2">
              Result set {i + 1}
            </p>
          )}
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-line bg-surface-2/60">
                  {result.columns.map((col) => (
                    <th
                      key={col}
                      className="whitespace-nowrap px-3 py-2 font-medium text-ink"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={result.columns.length}
                      className="px-3 py-4 text-center font-sans text-xs text-ink-3"
                    >
                      No rows returned
                    </td>
                  </tr>
                ) : (
                  result.rows.map((row, ri) => (
                    <tr key={ri} className="border-b border-line last:border-b-0 hover:bg-surface-2/40">
                      {result.columns.map((col) => (
                        <td key={col} className="whitespace-nowrap px-3 py-2 text-ink-2">
                          {row[col] === null || row[col] === undefined ? (
                            <span className="text-ink-3">NULL</span>
                          ) : (
                            String(row[col])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-1.5 font-mono text-[11px] tabular-nums text-ink-3">
            {result.rows.length} row{result.rows.length === 1 ? '' : 's'}
          </p>
        </div>
      ))}
    </div>
  );
}
