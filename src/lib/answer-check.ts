import { prisma } from '@/lib/prisma';
import { PREDICTION_TYPES } from '@/lib/question-schema';
import { splitPrompt } from '@/lib/questions';
import { matchesBlankTemplate, passesPythonCodeGuard } from '@/lib/code-guards';
import { normalizeOutput } from '@/lib/utils';
import type { Language } from '@/lib/types';

export type QuestionRow = {
  type: string;
  question: string;
  answer: string;
  alternative_answer: string | null;
  expected_output: string | null;
};

async function findQuestion(id: string, language: Language): Promise<QuestionRow | null> {
  const select = {
    type: true,
    question: true,
    answer: true,
    alternative_answer: true,
    expected_output: true,
  } as const;
  if (language === 'javascript') {
    return prisma.javascript_questions.findUnique({ where: { id }, select });
  }
  if (language === 'sql') {
    return prisma.sql_questions.findUnique({ where: { id }, select });
  }
  return prisma.questions.findUnique({ where: { id }, select });
}

/**
 * Look up a question's type without returning solution fields.
 */
export async function findQuestionType(id: string, language: Language): Promise<string | null> {
  const select = { type: true } as const;
  const row =
    language === 'javascript'
      ? await prisma.javascript_questions.findUnique({ where: { id }, select })
      : language === 'sql'
        ? await prisma.sql_questions.findUnique({ where: { id }, select })
        : await prisma.questions.findUnique({ where: { id }, select });
  return row?.type ?? null;
}

/**
 * Find which language table a question id belongs to.
 * Queries all three tables in parallel — no ID-prefix guessing.
 * Returns `null` if the id doesn't exist in any table.
 */
export async function findQuestionLanguage(id: string): Promise<Language | null> {
  const [py, js, sq] = await Promise.all([
    prisma.questions.findUnique({ where: { id }, select: { id: true } }),
    prisma.javascript_questions.findUnique({ where: { id }, select: { id: true } }),
    prisma.sql_questions.findUnique({ where: { id }, select: { id: true } }),
  ]);
  if (py) return 'python';
  if (js) return 'javascript';
  if (sq) return 'sql';
  return null;
}

const PRIMITIVE_SET_ITEM = /^(?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?|True|False|None)$/;

/**
 * Normalizes flat Python primitive set literals (e.g. `{'b', 'a'}`) so
 * Python hash-seed iteration order does not cause spurious mismatches.
 * Dicts (`:` outside quotes) and nested structures are left unchanged.
 */
export function normalizePythonSetLine(line: string): string {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}') || trimmed.length <= 2) {
    return line;
  }

  const inner = trimmed.slice(1, -1);
  const items: string[] = [];
  let cur = '';
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < inner.length) {
        cur += inner[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      cur += ch;
    } else if (ch === ':' || ch === '{' || ch === '}' || ch === '[' || ch === ']' || ch === '(' || ch === ')') {
      return line;
    } else if (ch === ',') {
      items.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }

  if (quote) return line;
  items.push(cur.trim());

  if (items.length === 0 || items.some((item) => !PRIMITIVE_SET_ITEM.test(item))) {
    return line;
  }

  items.sort();
  return `{${items.join(', ')}}`;
}

/**
 * Pure server-side answer evaluation against a loaded question row.
 */
export function evaluateServerAnswer(
  q: QuestionRow,
  userAnswer: string,
  language: Language,
  userCode?: string,
): boolean {
  if (PREDICTION_TYPES.has(q.type)) {
    const expected = q.expected_output ?? q.answer;
    if (!expected) return false;

    const normUser = normalizeOutput(userAnswer);
    if (normUser === normalizeOutput(expected)) return true;
    if (q.alternative_answer && normUser === normalizeOutput(q.alternative_answer)) return true;
    return false;
  }

  // Run-graded server types must compare against precomputed expected_output only;
  // never fall back to `answer` / `alternative_answer` (which hold source code).
  if (!q.expected_output) return false;

  if (typeof userCode === 'string') {
    if (q.type === 'fill_in_the_blank') {
      const { code: template } = splitPrompt({
        id: '',
        tier: 'simple',
        topic: '',
        type: 'fill_in_the_blank',
        question: q.question,
        answer: q.answer,
        alternative_answer: q.alternative_answer,
        explanation: '',
        language,
      });
      if (!matchesBlankTemplate(userCode, template)) return false;
    }

    if (language === 'python' && !passesPythonCodeGuard(userCode, q.question, q.answer)) {
      return false;
    }
  }

  if (language === 'python') {
    const normalizePy = (s: string) =>
      normalizeOutput(s)
        .split('\n')
        .map(normalizePythonSetLine)
        .join('\n');
    return normalizePy(userAnswer) === normalizePy(q.expected_output);
  }

  return normalizeOutput(userAnswer) === normalizeOutput(q.expected_output);
}

/**
 * Server-side answer check (replaces the Supabase `check_answer` RPC).
 */
export async function checkAnswerServer(
  questionId: string,
  userAnswer: string,
  language: Language,
  userCode?: string,
): Promise<boolean> {
  const q = await findQuestion(questionId, language);
  if (!q) return false;
  return evaluateServerAnswer(q, userAnswer, language, userCode);
}
