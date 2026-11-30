import type { PGlite } from '@electric-sql/pglite';

type FieldInfo = { name: string };

const SQL_ALT_ANSWERS: Record<string, string[]> = {
  SQLI022: [
    "SELECT SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed, SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending FROM orders;",
  ],
};

/**
 * Strip `--` line comments and `/* *\/` block comments from SQL while preserving
 * single-quoted strings, double-quoted identifiers, and `$$...$$` blocks.
 */
export function stripSqlComments(sql: string): string {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"') {
      const quote = ch;
      out += quote;
      i++;
      while (i < sql.length) {
        if (sql[i] === quote && sql[i + 1] === quote) {
          out += quote + quote;
          i += 2;
        } else if (sql[i] === quote) {
          out += quote;
          i++;
          break;
        } else {
          out += sql[i++];
        }
      }
    } else if (ch === '$' && sql[i + 1] === '$') {
      out += '$$';
      i += 2;
      while (i < sql.length && !(sql[i] === '$' && sql[i + 1] === '$')) {
        out += sql[i++];
      }
      if (i < sql.length) {
        out += '$$';
        i += 2;
      }
    } else if (ch === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++;
    } else if (ch === '/' && sql[i + 1] === '*') {
      i += 2;
      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
      i += 2;
    } else {
      out += sql[i++];
    }
  }
  return out;
}

/**
 * Masks literals/identifiers-in-quotes and returns whether the final SQL statement
 * contains a depth-0 `ORDER BY` clause (ignoring window `OVER (ORDER BY ...)` or
 * subquery `ORDER BY`).
 */
export function hasTopLevelOrderBy(sql: string): boolean {
  const cleaned = stripSqlComments(sql)
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/'([^']|'')*'/g, ' ')
    .replace(/"([^"]|"")*"/g, ' ');

  const statements: string[] = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (ch === ';' && depth === 0) {
      const part = cleaned.slice(start, i).trim();
      if (part) statements.push(part);
      start = i + 1;
    }
  }
  const tail = cleaned.slice(start).trim();
  if (tail) statements.push(tail);

  const lastStmt = statements.at(-1) ?? '';
  let depthZero = '';
  depth = 0;
  for (let i = 0; i < lastStmt.length; i++) {
    const ch = lastStmt[i];
    if (ch === '(') {
      depth++;
      depthZero += ' ';
    } else if (ch === ')') {
      if (depth > 0) depth--;
      depthZero += ' ';
    } else {
      depthZero += depth === 0 ? ch : ' ';
    }
  }

  return /\bORDER\s+BY\b/i.test(depthZero);
}

function isNumericValue(v: unknown): v is number | bigint | string {
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'bigint') return true;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    return trimmed !== '' && !Number.isNaN(Number(trimmed));
  }
  return false;
}

function canonicalJson(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(v as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries.map(([k, val]) => `${JSON.stringify(k)}:${canonicalJson(val)}`).join(',')}}`;
}

function sanitizeExplainCell(val: unknown): unknown {
  if (typeof val === 'string') {
    return val
      .replace(/actual time=\d+\.\d+\.\.\d+\.\d+/g, 'actual time=X')
      .replace(/Planning Time:\s*\d+\.\d+\s*ms/gi, 'Planning Time: X ms')
      .replace(/Execution Time:\s*\d+\.\d+\s*ms/gi, 'Execution Time: X ms');
  }
  if (Array.isArray(val)) return val.map(sanitizeExplainCell);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (
        k === 'Actual Startup Time' ||
        k === 'Actual Total Time' ||
        k === 'Planning Time' ||
        k === 'Execution Time'
      ) {
        out[k] = typeof v === 'number' ? 0 : v;
      } else {
        out[k] = sanitizeExplainCell(v);
      }
    }
    return out;
  }
  return val;
}

function normalizeVolatileRows(fields: FieldInfo[], rows: unknown[][]): unknown[][] {
  if (fields.length === 1 && fields[0]?.name === 'QUERY PLAN') {
    return rows.map((row) => row.map(sanitizeExplainCell));
  }
  return rows;
}

export function cellsEqual(a: unknown, b: unknown): boolean {
  const va = a === undefined ? null : a;
  const vb = b === undefined ? null : b;
  if (va === null || vb === null) return va === vb;

  if (va instanceof Date && vb instanceof Date) {
    if (va.getTime() === vb.getTime()) return true;
    const now = Date.now();
    // Allow minor clock drift for live NOW() / CURRENT_TIMESTAMP calls
    if (Math.abs(now - va.getTime()) < 60_000 && Math.abs(now - vb.getTime()) < 60_000) {
      return Math.abs(va.getTime() - vb.getTime()) <= 5000;
    }
    return false;
  }
  if (va instanceof Date || vb instanceof Date) {
    const sa = va instanceof Date ? va.toISOString() : String(va);
    const sb = vb instanceof Date ? vb.toISOString() : String(vb);
    return sa === sb;
  }

  if (isNumericValue(va) && isNumericValue(vb)) {
    if (typeof va === 'bigint' && typeof vb === 'bigint') return va === vb;
    const na = Number(va);
    const nb = Number(vb);
    if (Number.isFinite(na) && Number.isFinite(nb)) {
      return Math.abs(na - nb) < 1e-6;
    }
  }

  if (typeof va === 'object' && typeof vb === 'object') {
    return canonicalJson(va) === canonicalJson(vb);
  }

  return String(va) === String(vb);
}

function cellSortKey(v: unknown): string {
  const val = v === undefined ? null : v;
  if (val === null) return 'N:';
  if (val instanceof Date) return `D:${val.toISOString()}`;
  if (typeof val === 'boolean') return `B:${String(val)}`;
  if (isNumericValue(val)) {
    const n = Number(val);
    return Number.isFinite(n) ? `M:${n.toFixed(6)}` : `M:${String(val)}`;
  }
  if (typeof val === 'object') return `O:${canonicalJson(val)}`;
  return `S:${String(val)}`;
}

function rowSortKey(row: unknown[]): string {
  return JSON.stringify(row.map(cellSortKey));
}

export function rowsEqual(
  userFields: FieldInfo[],
  userRows: unknown[][],
  refFields: FieldInfo[],
  refRows: unknown[][],
  ordered: boolean,
): boolean {
  if (userFields.length !== refFields.length || userRows.length !== refRows.length) {
    return false;
  }

  const normUser = normalizeVolatileRows(userFields, userRows);
  const normRef = normalizeVolatileRows(refFields, refRows);

  const u = ordered
    ? normUser
    : [...normUser].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
  const r = ordered
    ? normRef
    : [...normRef].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));

  return u.every((rowA, i) => {
    const rowB = r[i];
    if (rowA.length !== rowB.length) return false;
    return rowA.every((cell, j) => cellsEqual(cell, rowB[j]));
  });
}

function tokenizeSql(sql: string): string[] {
  const tokens: string[] = [];
  let i = 0;

  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") j += 2;
        else if (sql[j] === "'") {
          j++;
          break;
        } else {
          j++;
        }
      }
      tokens.push(sql.slice(i, j));
      i = j;
      continue;
    }

    if (ch === '"') {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === '"' && sql[j + 1] === '"') j += 2;
        else if (sql[j] === '"') {
          j++;
          break;
        } else {
          j++;
        }
      }
      tokens.push(sql.slice(i, j));
      i = j;
      continue;
    }

    if (ch === '$' && sql[i + 1] === '$') {
      const end = sql.indexOf('$$', i + 2);
      const j = end === -1 ? sql.length : end + 2;
      tokens.push(sql.slice(i, j).replace(/\s+/g, ' '));
      i = j;
      continue;
    }

    const three = sql.slice(i, i + 3);
    if (three === '->>') {
      tokens.push(three);
      i += 3;
      continue;
    }

    const two = sql.slice(i, i + 2);
    if (['!=', '<=', '>=', '<>', '::', '||', '->', '@>', '<@', '@@', '?|', '?&'].includes(two)) {
      tokens.push(two === '!=' ? '<>' : two);
      i += 2;
      continue;
    }

    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < sql.length && /[0-9.]/.test(sql[j])) j++;
      tokens.push(sql.slice(i, j));
      i = j;
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < sql.length && /[A-Za-z0-9_$]/.test(sql[j])) j++;
      const word = sql.slice(i, j).toUpperCase();
      tokens.push(word === 'INTEGER' || word === 'INT4' ? 'INT' : word === 'DECIMAL' ? 'NUMERIC' : word === 'BOOLEAN' ? 'BOOL' : word);
      i = j;
      continue;
    }

    tokens.push(ch);
    i++;
  }

  // Collapse multi-word SQL synonyms
  const collapsed: string[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    const next = tokens[k + 1];
    const next2 = tokens[k + 2];

    if (t === 'CHARACTER' && next === 'VARYING') {
      collapsed.push('VARCHAR');
      k += 1;
    } else if (t === 'INNER' && next === 'JOIN') {
      collapsed.push('JOIN');
      k += 1;
    } else if ((t === 'LEFT' || t === 'RIGHT' || t === 'FULL') && next === 'OUTER' && next2 === 'JOIN') {
      collapsed.push(t, 'JOIN');
      k += 2;
    } else {
      collapsed.push(t);
    }
  }

  return collapsed;
}

export function normalizeSqlForCompare(raw: string): string {
  const withoutComments = stripSqlComments(raw)
    .trim()
    .replace(/^answer:\s*/i, '')
    .replace(/;+\s*$/g, '');
  return tokenizeSql(withoutComments).join(' ');
}

export function sqlEquivalent(
  userSql: string,
  referenceSql: string,
  alternativeSql?: string | null,
  questionId?: string,
): boolean {
  const normUser = normalizeSqlForCompare(userSql);
  if (!normUser) return false;
  if (normUser === normalizeSqlForCompare(referenceSql)) return true;
  if (alternativeSql && normUser === normalizeSqlForCompare(alternativeSql)) return true;
  const extras = questionId ? SQL_ALT_ANSWERS[questionId] : undefined;
  if (extras?.some((alt) => normUser === normalizeSqlForCompare(alt))) return true;
  return false;
}

async function capturePublicSnapshot(db: PGlite): Promise<string> {
  const columns = await db.exec(
    `SELECT table_name, column_name, data_type, is_nullable, column_default
     FROM information_schema.columns
     WHERE table_schema = 'public'
     ORDER BY table_name, ordinal_position`,
    { rowMode: 'array' },
  );

  const constraints = await db.exec(
    `SELECT c.conrelid::regclass::text AS rel, c.contype::text AS contype, pg_get_constraintdef(c.oid) AS def
     FROM pg_constraint c
     JOIN pg_namespace n ON n.oid = c.connamespace
     WHERE n.nspname = 'public'
     ORDER BY 1, 2, 3`,
    { rowMode: 'array' },
  );

  const indexes = await db.exec(
    `SELECT tablename, regexp_replace(indexdef, '^CREATE (UNIQUE )?INDEX \\S+ ON ', 'CREATE \\1INDEX _ ON ') AS normdef
     FROM pg_indexes
     WHERE schemaname = 'public'
     ORDER BY 1, 2`,
    { rowMode: 'array' },
  );

  const views = await db.exec(
    `SELECT table_name, view_definition
     FROM information_schema.views
     WHERE table_schema = 'public'
     ORDER BY table_name`,
    { rowMode: 'array' },
  );

  const funcs = await db.exec(
    `SELECT p.proname, pg_get_functiondef(p.oid) AS def
     FROM pg_proc p
     JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
     ORDER BY 1, 2`,
    { rowMode: 'array' },
  );

  const roles = await db.exec(
    `SELECT rolname, rolcanlogin, rolsuper
     FROM pg_roles
     WHERE rolname NOT LIKE 'pg_%'
     ORDER BY rolname`,
    { rowMode: 'array' },
  );

  const grants = await db.exec(
    `SELECT grantee, table_name, privilege_type
     FROM information_schema.role_table_grants
     WHERE table_schema = 'public' AND grantee NOT LIKE 'pg_%'
     ORDER BY 1, 2, 3`,
    { rowMode: 'array' },
  );

  const tablesRes = await db.exec(
    `SELECT c.relname, c.relkind::text AS relkind, pg_get_expr(c.relpartbound, c.oid) AS partbound
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
     ORDER BY c.relname`,
    { rowMode: 'array' },
  );

  const tablesMeta = (tablesRes[0]?.rows ?? []) as unknown[][];
  const tableData: [string, unknown[][]][] = [];
  for (const [relname, relkind] of tablesMeta) {
    if (relkind === 'r' && typeof relname === 'string') {
      const escaped = relname.replace(/"/g, '""');
      const dataRes = await db.exec(`SELECT * FROM "${escaped}"`, { rowMode: 'array' });
      const rows = (dataRes[0]?.rows ?? []) as unknown[][];
      const sorted = [...rows].sort((a, b) => rowSortKey(a).localeCompare(rowSortKey(b)));
      tableData.push([relname, sorted]);
    }
  }

  return canonicalJson({
    columns: columns[0]?.rows ?? [],
    constraints: constraints[0]?.rows ?? [],
    indexes: indexes[0]?.rows ?? [],
    views: views[0]?.rows ?? [],
    funcs: funcs[0]?.rows ?? [],
    roles: roles[0]?.rows ?? [],
    grants: grants[0]?.rows ?? [],
    tablesMeta,
    tableData,
  });
}

type TxResult =
  | {
      ok: true;
      statementCount: number;
      fields: FieldInfo[];
      rows: unknown[][];
      snapshot?: string;
    }
  | { ok: false };

async function execInRollbackTx(
  db: PGlite,
  sql: string,
  setupSql: string | undefined,
  withSnapshot: boolean,
): Promise<TxResult> {
  const nonEmpty = stripSqlComments(sql).trim();
  if (!nonEmpty) return { ok: false };

  let savedSeqs: { qname: string; val: number | string; isCalled: boolean }[] = [];
  try {
    const seqRes = await db.exec(
      `SELECT quote_ident(schemaname) || '.' || quote_ident(sequencename) AS qname,
              COALESCE(last_value, start_value) AS val,
              (last_value IS NOT NULL) AS is_called
       FROM pg_sequences
       WHERE schemaname = 'public'`,
      { rowMode: 'array' },
    );
    savedSeqs = ((seqRes[0]?.rows ?? []) as unknown[][]).map(([qname, val, isCalled]) => ({
      qname: String(qname),
      val: typeof val === 'number' || typeof val === 'string' ? val : Number(val),
      isCalled: Boolean(isCalled),
    }));
  } catch {
    savedSeqs = [];
  }

  try {
    await db.exec('BEGIN');
    if (setupSql?.trim()) {
      await db.exec(setupSql);
    }
    const results = await db.exec(sql, { rowMode: 'array' });
    if (!Array.isArray(results) || results.length === 0) {
      await db.exec('ROLLBACK');
      return { ok: false };
    }
    const last = results[results.length - 1];
    const snapshot = withSnapshot ? await capturePublicSnapshot(db) : undefined;
    await db.exec('ROLLBACK');
    return {
      ok: true,
      statementCount: results.length,
      fields: (last?.fields ?? []).map((f: { name: string }) => ({ name: f.name })),
      rows: (last?.rows ?? []) as unknown[][],
      snapshot,
    };
  } catch {
    try {
      await db.exec('ROLLBACK');
    } catch {
      /* ignore rollback errors */
    }
    return { ok: false };
  } finally {
    for (const s of savedSeqs) {
      try {
        await db.query('SELECT setval($1::regclass, $2::bigint, $3::boolean)', [
          s.qname,
          String(s.val),
          s.isCalled,
        ]);
      } catch {
        /* ignore if sequence was dropped */
      }
    }
  }
}

export async function checkSqlAnswer(
  db: PGlite,
  userSql: string,
  referenceSql: string,
  opts?: { setupSql?: string; alternativeSql?: string | null; questionId?: string },
): Promise<boolean> {
  if (!stripSqlComments(userSql).trim()) return false;

  const setupSql = opts?.setupSql;
  const refExec = await execInRollbackTx(db, referenceSql, setupSql, true);

  // Case 1: Reference query returns rows — compare result sets (respecting top-level ORDER BY).
  if (refExec.ok && refExec.fields.length > 0 && refExec.rows.length > 0) {
    const userExec = await execInRollbackTx(db, userSql, setupSql, false);
    if (!userExec.ok || userExec.statementCount === 0) return false;
    return rowsEqual(
      userExec.fields,
      userExec.rows,
      refExec.fields,
      refExec.rows,
      hasTopLevelOrderBy(referenceSql),
    );
  }

  // Case 2: Reference statement is DDL / DML (no result columns) — compare schema+data snapshots.
  if (refExec.ok && refExec.fields.length === 0) {
    const baseExec = await execInRollbackTx(db, 'SELECT 1;', setupSql, true);
    if (baseExec.ok && refExec.snapshot !== baseExec.snapshot) {
      const userExec = await execInRollbackTx(db, userSql, setupSql, true);
      if (!userExec.ok || userExec.statementCount === 0) return false;
      return userExec.snapshot === refExec.snapshot;
    }
    return sqlEquivalent(userSql, referenceSql, opts?.alternativeSql, opts?.questionId);
  }

  // Case 3: Reference SELECT returns 0 rows on SEED_SQL — verify both return empty with matching shape & SQL equivalence.
  if (refExec.ok && refExec.fields.length > 0 && refExec.rows.length === 0) {
    const userExec = await execInRollbackTx(db, userSql, setupSql, false);
    if (!userExec.ok || userExec.fields.length !== refExec.fields.length || userExec.rows.length !== 0) {
      return false;
    }
    return sqlEquivalent(userSql, referenceSql, opts?.alternativeSql, opts?.questionId);
  }

  // Case 4: Reference SQL relies on schema/extensions outside SEED_SQL — fall back to token-normalized SQL comparison.
  return sqlEquivalent(userSql, referenceSql, opts?.alternativeSql, opts?.questionId);
}
