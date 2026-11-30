import test from 'node:test';
import assert from 'node:assert/strict';
import { readCsvRows } from './helpers/csv';
import {
  matchesBlankTemplate,
  passesPythonCodeGuard,
  passesJsCodeGuard,
} from '@/lib/code-guards';
import {
  evaluateServerAnswer,
  normalizePythonSetLine,
  type QuestionRow,
} from '@/lib/answer-check';
import { splitPrompt } from '@/lib/questions';
import type { Language, QuestionType } from '@/lib/types';

function toQuestionRow(r: Record<string, string>): QuestionRow {
  return {
    type: r.type,
    question: r.question,
    answer: r.answer,
    alternative_answer: r.alternative_answer || null,
    expected_output: r.expected_output || null,
  };
}

function getTemplate(r: Record<string, string>, language: Language): string {
  return splitPrompt({
    id: r.id,
    tier: 'simple',
    topic: r.topic,
    type: r.type as QuestionType,
    question: r.question,
    answer: r.answer,
    alternative_answer: r.alternative_answer || null,
    explanation: r.explanation || '',
    language,
  }).code;
}

test('all Python CSV solutions pass code guards and evaluateServerAnswer', () => {
  const rows = readCsvRows('public/questions_rows-1.csv');
  assert.equal(rows.length, 148);

  for (const r of rows) {
    const q = toQuestionRow(r);
    if (r.type === 'output_prediction' || r.type === 'what_is_the_result') {
      assert.equal(
        evaluateServerAnswer(q, q.expected_output ?? q.answer, 'python'),
        true,
        `${r.id} prediction should accept expected output`,
      );
      continue;
    }

    assert.equal(
      passesPythonCodeGuard(r.answer, r.question, r.answer),
      true,
      `${r.id} answer should pass Python code guard`,
    );
    if (r.alternative_answer) {
      assert.equal(
        passesPythonCodeGuard(r.alternative_answer, r.question, r.answer),
        true,
        `${r.id} alternative_answer should pass Python code guard`,
      );
    }

    if (r.type === 'fill_in_the_blank') {
      const tmpl = getTemplate(r, 'python');
      assert.equal(
        matchesBlankTemplate(r.answer, tmpl),
        true,
        `${r.id} answer should match blank template`,
      );
    }

    assert.equal(
      evaluateServerAnswer(q, r.expected_output, 'python', r.answer),
      true,
      `${r.id} should pass evaluateServerAnswer with expected_output and answer code`,
    );
  }
});

test('all JS and SQL fill_in_the_blank and JS code solutions pass guards', () => {
  const jsRows = readCsvRows('public/javascript_questions_rows.csv');
  for (const r of jsRows) {
    if (r.type === 'fill_in_the_blank') {
      const tmpl = getTemplate(r, 'javascript');
      assert.equal(matchesBlankTemplate(r.answer, tmpl), true, `${r.id} JS blank template`);
    }
    if (r.type === 'write_the_code' || r.type === 'fill_in_the_blank' || r.type === 'spot_the_bug') {
      assert.equal(passesJsCodeGuard(r.answer, r.question, r.answer), true, `${r.id} JS code guard`);
      if (r.alternative_answer) {
        assert.equal(
          passesJsCodeGuard(r.alternative_answer, r.question, r.answer),
          true,
          `${r.id} JS alt code guard`,
        );
      }
    }
  }

  const sqlRows = readCsvRows('public/sql_questions_rows.csv');
  for (const r of sqlRows) {
    if (r.type === 'fill_in_the_blank') {
      const tmpl = getTemplate(r, 'sql');
      assert.equal(matchesBlankTemplate(r.answer, tmpl), true, `${r.id} SQL blank template`);
    }
  }
});

test('hardcoded print(25) and missing class Temperature are rejected on E001', () => {
  const pyRows = readCsvRows('public/questions_rows-1.csv');
  const e001 = pyRows.find((r) => r.id === 'E001')!;
  const q = toQuestionRow(e001);

  assert.equal(evaluateServerAnswer(q, '25', 'python', 'print(25)'), false);
  assert.equal(evaluateServerAnswer(q, '25', 'python', 'x = 25\nprint(x)'), false);
  assert.equal(evaluateServerAnswer(q, '25', 'python', e001.answer), true);
});

test('fill_in_the_blank rejects remaining ___ or deleted template structure on E016', () => {
  const pyRows = readCsvRows('public/questions_rows-1.csv');
  const e016 = pyRows.find((r) => r.id === 'E016')!;
  const q = toQuestionRow(e016);
  const tmpl = getTemplate(e016, 'python');

  assert.equal(evaluateServerAnswer(q, '10', 'python', `${tmpl}\n# ___`), false);
  assert.equal(evaluateServerAnswer(q, '10', 'python', 'x = 10\nprint(x)'), false);
  assert.equal(evaluateServerAnswer(q, '10', 'python', e016.answer), true);
});

test('write_the_code alternative_answer (source code) is not accepted as stdout on H010', () => {
  const pyRows = readCsvRows('public/questions_rows-1.csv');
  const h010 = pyRows.find((r) => r.id === 'H010')!;
  const q = toQuestionRow(h010);

  assert.ok(q.alternative_answer);
  assert.equal(evaluateServerAnswer(q, q.alternative_answer!, 'python', h010.alternative_answer), false);
  assert.equal(evaluateServerAnswer(q, '30', 'python', h010.alternative_answer), true);
});

test('Python set output order normalization accepts both {a, b} and {b, a} on I003 while leaving dicts intact', () => {
  const pyRows = readCsvRows('public/questions_rows-1.csv');
  const i003 = pyRows.find((r) => r.id === 'I003')!;
  const q = toQuestionRow(i003);

  assert.equal(evaluateServerAnswer(q, "{'b', 'a'}", 'python', i003.answer), true);
  assert.equal(evaluateServerAnswer(q, "{'a', 'b'}", 'python', i003.answer), true);
  assert.equal(normalizePythonSetLine("{'a': 1, 'b': 2}"), "{'a': 1, 'b': 2}");
  assert.equal(normalizePythonSetLine("{'b:1', 'a:2'}"), "{'a:2', 'b:1'}");
});
