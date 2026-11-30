import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { readCsvRows } from './helpers/csv';
import { JS_SETUP_CODE, JS_TEST_HARNESSES } from '@/lib/js-test-harnesses';
import { validateQuestion } from '@/lib/question-schema';

const WORKER_SRC = readFileSync('public/js-worker.js', 'utf8');

function spawnTestWorker() {
  const listeners: Record<string, ((e: unknown) => void)[]> = {};
  let resolveCheck: ((correct: boolean) => void) | null = null;

  const sandbox: Record<string, unknown> = {
    setTimeout,
    clearTimeout,
    queueMicrotask,
    Promise,
    Error,
    TypeError,
    RangeError,
    SyntaxError,
    Object,
    Array,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Proxy,
    Reflect,
    Symbol,
    JSON,
    Math,
    Date,
    RegExp,
    Number,
    String,
    Boolean,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    structuredClone,
    console,
    fetch: () => {},
    XMLHttpRequest: () => {},
    WebSocket: () => {},
    EventSource: () => {},
    importScripts: () => {},
    addEventListener(type: string, fn: (e: unknown) => void) {
      listeners[type] = listeners[type] ?? [];
      listeners[type].push(fn);
    },
    dispatchEvent(type: string, event: unknown) {
      for (const fn of listeners[type] ?? []) fn(event);
    },
    postMessage(msg: { type: string; correct?: boolean }) {
      if (msg.type === 'check_result' && resolveCheck) {
        const res = resolveCheck;
        resolveCheck = null;
        res(Boolean(msg.correct));
      }
    },
  };
  sandbox.self = sandbox;

  vm.runInNewContext(WORKER_SRC, sandbox);

  const onmessage = sandbox.onmessage as (e: { data: Record<string, unknown> }) => Promise<void>;

  return {
    check(code: string, referenceCode: string, setupCode?: string, testCode?: string): Promise<boolean> {
      return new Promise((resolve) => {
        resolveCheck = resolve;
        void onmessage({
          data: { type: 'check', code, referenceCode, setupCode, testCode },
        });
      });
    },
  };
}

test('all 115 run-graded JS questions, 19 alternatives, and blank rejections pass in js-worker', async () => {
  const rows = readCsvRows('public/javascript_questions_rows.csv');
  const runQs = rows.filter(
    (r) => r.type === 'write_the_code' || r.type === 'fill_in_the_blank' || r.type === 'spot_the_bug',
  );
  assert.equal(runQs.length, 115);

  const BATCH = 20;
  for (let i = 0; i < runQs.length; i += BATCH) {
    const slice = runQs.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async (q) => {
        const worker = spawnTestWorker();
        const setup = JS_SETUP_CODE[q.id];
        const harness = JS_TEST_HARNESSES[q.id];

        const ansPass = await worker.check(q.answer, q.answer, setup, harness);
        assert.equal(ansPass, true, `${q.id} reference answer should pass`);

        if (q.alternative_answer) {
          const altPass = await worker.check(q.alternative_answer, q.answer, setup, harness);
          assert.equal(altPass, true, `${q.id} alternative_answer should pass`);
        }

        const blankPass = await worker.check('// Write your JavaScript code here\n', q.answer, setup, harness);
        assert.equal(blankPass, false, `${q.id} blank code must not pass`);
      }),
    );
  }
});

test('js-worker rejects sync throws, async unhandled rejections/errors, and allows exploratory console.log with harness', async () => {
  const worker = spawnTestWorker();

  const rows = readCsvRows('public/javascript_questions_rows.csv');
  const jsb002 = rows.find((r) => r.id === 'JSB002')!;
  const jsh004 = rows.find((r) => r.id === 'JSH004')!;

  // Sync error must fail
  assert.equal(
    await worker.check('throw new Error("boom");', jsb002.answer, JS_SETUP_CODE.JSB002, JS_TEST_HARNESSES.JSB002),
    false,
  );

  // Unhandled promise rejection event during async wait must fail
  assert.equal(
    await worker.check(
      `async function getSquare(n) {
        setTimeout(() => self.dispatchEvent('unhandledrejection', { reason: new Error('async boom'), preventDefault() {} }), 10);
        return n * n;
      }`,
      jsh004.answer,
      JS_SETUP_CODE.JSH004,
      JS_TEST_HARNESSES.JSH004,
    ),
    false,
  );

  // Uncaught async timer error event must fail even when stdout would otherwise match
  assert.equal(
    await worker.check(
      `${jsb002.answer}
      setTimeout(() => self.dispatchEvent('error', { error: new Error('timer boom'), message: 'timer boom', preventDefault() {} }), 10);`,
      jsb002.answer,
      JS_SETUP_CODE.JSB002,
      JS_TEST_HARNESSES.JSB002,
    ),
    false,
  );

  // Exploratory console.log in learner code must not break a harnessed function check
  assert.equal(
    await worker.check(
      `${jsb002.answer}\nconsole.log(capitalize('debug test'));`,
      jsb002.answer,
      JS_SETUP_CODE.JSB002,
      JS_TEST_HARNESSES.JSB002,
    ),
    true,
  );
});

test('validateQuestion enforces JS console output / harness and formatting across all 201 JS rows', () => {
  const rows = readCsvRows('public/javascript_questions_rows.csv');
  assert.equal(rows.length, 201);

  for (const r of rows) {
    const { errors } = validateQuestion(
      {
        id: r.id,
        tier: r.tier,
        topic: r.topic,
        type: r.type,
        question: r.question,
        answer: r.answer,
        alternative_answer: r.alternative_answer || null,
        explanation: r.explanation,
        expected_output: r.expected_output || null,
      },
      'javascript',
    );
    assert.deepEqual(errors, [], `${r.id} should pass validateQuestion`);
  }

  const { errors: silentErrors } = validateQuestion(
    {
      id: 'JS_NEW_SILENT',
      tier: 'simple',
      topic: 'functions',
      type: 'write_the_code',
      question: 'Write add(a, b).',
      answer: 'function add(a, b) { return a + b; }',
      alternative_answer: null,
      explanation: 'Adds a and b.',
      expected_output: null,
    },
    'javascript',
  );
  assert.ok(silentErrors.some((e) => e.field === 'answer'));
});
