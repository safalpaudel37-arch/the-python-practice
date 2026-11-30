import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCsvRows } from './helpers/csv';
import { evaluateServerAnswer } from '@/lib/answer-check';

test('all 40 SQL output_prediction questions pass with their answer and reject empty string', () => {
  const rows = readCsvRows('public/sql_questions_rows.csv');
  const predQs = rows.filter(
    (r) => r.type === 'output_prediction' || r.type === 'what_is_the_result',
  );
  assert.equal(predQs.length, 40);

  for (const r of predQs) {
    const q = {
      type: r.type,
      question: r.question,
      answer: r.answer,
      alternative_answer: r.alternative_answer || null,
      expected_output: r.expected_output || null,
    };
    assert.equal(evaluateServerAnswer(q, r.answer, 'sql'), true, `${r.id} should accept expected output`);
    assert.equal(evaluateServerAnswer(q, '', 'sql'), false, `${r.id} must reject empty prediction`);
  }
});

test('pyodide-worker isolates per-run globals with __name__ == "__main__" and destroys PyProxy', () => {
  const src = readFileSync('public/pyodide-worker.js', 'utf8');
  assert.match(src, /__name__\s*=\s*["']__main__["']/);
  assert.match(src, /pyodide\.runPythonAsync\(fullCode,\s*\{\s*globals\s*\}\)/);
  assert.match(src, /globals\.destroy\(\)/);
});
