export function normalizeWs(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Strip `#` line comments outside string literals for Python source.
 */
function stripPythonComments(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === "'" || ch === '"') {
      const triple = code.slice(i, i + 3) === ch.repeat(3);
      const quote = triple ? ch.repeat(3) : ch;
      out += quote;
      i += quote.length;
      while (i < code.length) {
        if (code[i] === '\\' && i + 1 < code.length) {
          out += code.slice(i, i + 2);
          i += 2;
        } else if (code.startsWith(quote, i)) {
          out += quote;
          i += quote.length;
          break;
        } else {
          out += code[i++];
        }
      }
    } else if (ch === '#') {
      while (i < code.length && code[i] !== '\n') i++;
    } else {
      out += code[i++];
    }
  }
  return out;
}

/**
 * Strip `//` and `/* *\/` comments outside quoted strings/templates for JS source.
 */
function stripJsComments(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += quote;
      i++;
      while (i < code.length) {
        if (code[i] === '\\' && i + 1 < code.length) {
          out += code.slice(i, i + 2);
          i += 2;
        } else if (code[i] === quote) {
          out += quote;
          i++;
          break;
        } else {
          out += code[i++];
        }
      }
    } else if (ch === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
    } else if (ch === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
    } else {
      out += code[i++];
    }
  }
  return out;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Verifies that a `fill_in_the_blank` submission has no unfilled `___` markers
 * and retains every fixed non-blank segment of the template in order.
 */
export function matchesBlankTemplate(userCode: string, templateCode: string): boolean {
  if (!templateCode.trim()) return true;
  if (/_{3,}/.test(userCode)) return false;

  if (templateCode.trim() === 'Answer: ___') {
    return userCode.trim().length > 0;
  }

  const fixedParts = templateCode
    .split(/_{3,}/g)
    .map(normalizeWs)
    .filter((p) => p.length > 0);

  const normalizedUser = normalizeWs(userCode);
  let pos = 0;
  for (const part of fixedParts) {
    const idx = normalizedUser.indexOf(part, pos);
    if (idx === -1) return false;
    pos = idx + part.length;
  }
  return true;
}

const PY_LITERAL_PRINT =
  /^print\s*\(\s*(?:['"][^'"]*['"]|-?\d+(?:\.\d+)?|True|False|None)(?:\s*,\s*(?:['"][^'"]*['"]|-?\d+(?:\.\d+)?|True|False|None))*\s*\)$/;

/**
 * Rejects hardcoded literal-only `print(...)` submissions and ensures named
 * functions/classes required by the prompt exist in Python code submissions.
 */
export function passesPythonCodeGuard(
  userCode: string,
  promptText: string,
  referenceAnswer: string,
): boolean {
  const strippedUser = stripPythonComments(userCode);
  const userLines = strippedUser
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (userLines.length === 0) return false;

  const requiredNames = Array.from(
    referenceAnswer.matchAll(/^(?:async\s+)?(?:def|class)\s+([A-Za-z_][A-Za-z0-9_]*)/gm),
  )
    .map((m) => m[1])
    .filter((name) => new RegExp(`\\b${escapeRegex(name)}\\b`).test(promptText));

  for (const name of requiredNames) {
    const escaped = escapeRegex(name);
    const pattern = new RegExp(`\\b(?:def|class)\\s+${escaped}\\b|\\b${escaped}\\s*=`);
    if (!pattern.test(strippedUser)) return false;
  }

  const refLines = stripPythonComments(referenceAnswer)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (
    userLines.every((l) => PY_LITERAL_PRINT.test(l)) &&
    !(refLines.length > 0 && refLines.every((l) => PY_LITERAL_PRINT.test(l)))
  ) {
    return false;
  }

  return true;
}

const JS_LITERAL_LOG =
  /^console\.(?:log|info|dir|table)\s*\(\s*(?:['"`][^'"`]*['"`]|-?\d+(?:\.\d+)?|true|false|null|undefined)(?:\s*,\s*(?:['"`][^'"`]*['"`]|-?\d+(?:\.\d+)?|true|false|null|undefined))*\s*\)\s*;?$/;

/**
 * Rejects hardcoded literal-only `console.log(...)` submissions and ensures named
 * functions/classes required by the prompt exist in JS code submissions.
 */
export function passesJsCodeGuard(
  userCode: string,
  promptText: string,
  referenceAnswer: string,
): boolean {
  const strippedUser = stripJsComments(userCode);
  const userLines = strippedUser
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (userLines.length === 0) return false;

  const requiredNames = Array.from(
    referenceAnswer.matchAll(/^(?:async\s+)?(?:function\*?\s+|class\s+)([A-Za-z_$][A-Za-z0-9_$]*)/gm),
  )
    .map((m) => m[1])
    .filter((name) => new RegExp(`\\b${escapeRegex(name)}\\b`).test(promptText));

  for (const name of requiredNames) {
    const escaped = escapeRegex(name);
    const pattern = new RegExp(`\\b(?:function\\*?|class)\\s+${escaped}\\b|\\b${escaped}\\s*=`);
    if (!pattern.test(strippedUser)) return false;
  }

  const refLines = stripJsComments(referenceAnswer)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (
    userLines.every((l) => JS_LITERAL_LOG.test(l)) &&
    !(refLines.length > 0 && refLines.every((l) => JS_LITERAL_LOG.test(l)))
  ) {
    return false;
  }

  return true;
}
