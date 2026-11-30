/* JavaScript Web Worker — runs user JS code in a sandboxed context */

const MAX_LINES = 1000;

function stringify(v) {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'object') {
    try { return JSON.stringify(v); } catch { return String(v); }
  }
  return String(v);
}

function truncate(lines) {
  if (lines.length > MAX_LINES) {
    return lines.slice(0, MAX_LINES).concat('[... output truncated at 1000 lines]');
  }
  return lines;
}

// Delete network globals so user code cannot reach them via self.* or globalThis.*
// Parameter shadowing alone is bypassable; deletion is not.
const _networksToDelete = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts'];
for (const name of _networksToDelete) {
  try { delete self[name]; } catch { /* read-only in some envs — best effort */ }
}

// User JS gets zero imports. A static `import ...` is already a SyntaxError in a
// classic worker; this rejects the dynamic escape hatches — import() and
// require() — before the code is ever run.
const IMPORT_PATTERN = /\bimport\s*\(|(?:^|[^.\w$])require\s*\(/;
function assertNoImports(code) {
  if (IMPORT_PATTERN.test(code)) {
    throw new Error("imports are disabled in this environment");
  }
}

// Bounded window (ms) given to queued microtasks and timers after the synchronous
// portion finishes, so console output from promises / async-await / setTimeout is
// captured too. Bounded so an unresolved promise or long timer can't hang the worker
// (worker-bridge also enforces a hard 60s timeout). Covers the setTimeout delays used
// in questions (≤100ms) with margin.
const ASYNC_WAIT_MS = 150;

// Active run error sink so async errors (unhandled rejections, timer callback
// throws) fail grading instead of silently passing or crashing the worker.
let _activeRunError = null;

self.addEventListener('unhandledrejection', (e) => {
  e.preventDefault();
  if (_activeRunError) {
    const reason = e.reason instanceof Error
      ? `${e.reason.name}: ${e.reason.message}`
      : String(e.reason ?? 'Unhandled promise rejection');
    _activeRunError(reason);
  }
});

self.addEventListener('error', (e) => {
  e.preventDefault();
  if (_activeRunError) {
    const msg = e.error instanceof Error
      ? `${e.error.name}: ${e.error.message}`
      : String(e.message || 'Uncaught error');
    _activeRunError(msg);
  }
});

// Post ready immediately — no WASM loading required
self.postMessage({ type: 'ready' });

function normalizeLines(lines) {
  return truncate(lines).join('\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();
}

async function runCode(code, setupCode, testCode) {
  const stdoutLines = [];
  const stderrLines = [];
  let hadError = false;

  const mockConsole = {
    log: (...args) => stdoutLines.push(args.map(stringify).join(' ')),
    info: (...args) => stdoutLines.push(args.map(stringify).join(' ')),
    warn: (...args) => stderrLines.push('[warn] ' + args.map(stringify).join(' ')),
    error: (...args) => stderrLines.push(args.map(stringify).join(' ')),
    dir: (v) => stdoutLines.push(stringify(v)),
    table: (v) => stdoutLines.push(stringify(v)),
  };

  const beginTestPhase = () => {
    stdoutLines.length = 0;
  };

  _activeRunError = (msg) => {
    hadError = true;
    stderrLines.push(String(msg));
  };

  try {
    assertNoImports(code);
    const wrappedTest = testCode ? `\n;__beginTestPhase();\n{\n${testCode}\n}` : '';
    const fullSource = `${setupCode ? setupCode + '\n' : ''}${code}${wrappedTest}`;
    // Shadow network globals so user code can't make requests
    const fn = new Function(
      'console',
      '__beginTestPhase',
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'importScripts',
      fullSource
    );
    fn(mockConsole, beginTestPhase, undefined, undefined, undefined, undefined);
  } catch (err) {
    hadError = true;
    stderrLines.push(err instanceof Error ? err.name + ': ' + err.message : String(err));
  }

  // Let queued async work run so its console output and async errors are captured before we report.
  await new Promise((resolve) => setTimeout(resolve, ASYNC_WAIT_MS));
  _activeRunError = null;
  return { stdoutLines, stderrLines, hadError };
}

self.onmessage = async function (e) {
  const { type, code, referenceCode, setupCode, testCode } = e.data;

  if (type === 'check') {
    const userRun = await runCode(code, setupCode, testCode);
    const refRun = await runCode(referenceCode, setupCode, testCode);
    const userOut = normalizeLines(userRun.stdoutLines);
    const refOut = normalizeLines(refRun.stdoutLines);
    const correct = !userRun.hadError && !refRun.hadError && refOut.length > 0 && userOut === refOut;
    self.postMessage({ type: 'check_result', correct });
    return;
  }

  if (type !== 'run') return;

  const { stdoutLines, stderrLines } = await runCode(code, setupCode);
  self.postMessage({
    type: 'result',
    stdout: truncate(stdoutLines).join('\n'),
    stderr: stderrLines.join('\n'),
  });
};
