export type ComparisonVerdict = 'equivalent' | 'equivalent_formatted' | 'different' | 'failed';

export interface DiffLine {
  lineNumber: number;
  sourceLine: string;
  targetLine: string;
  status: 'match' | 'whitespace_diff' | 'mismatch';
}

export interface ComparisonResult {
  verdict: ComparisonVerdict;
  summary: string;
  matchType: 'exact' | 'line-endings' | 'trailing-whitespace' | 'numeric-tolerance' | 'json-structural' | 'none';
  sourceOutput: string;
  targetOutput: string;
  diff: DiffLine[];
}

function normalizeLineEndings(s: string): string {
  return s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function normalizeTrailingWhitespace(s: string): string {
  return normalizeLineEndings(s)
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trimEnd();
}

function compareNumericTokens(a: string, b: string, eps = 1e-6): boolean {
  const ta = a.trim().split(/\s+/).filter(Boolean);
  const tb = b.trim().split(/\s+/).filter(Boolean);
  if (ta.length === 0 || ta.length !== tb.length) return false;
  let hadFloat = false;
  for (let i = 0; i < ta.length; i++) {
    if (ta[i] === tb[i]) continue;
    const na = Number(ta[i]);
    const nb = Number(tb[i]);
    if (!Number.isFinite(na) || !Number.isFinite(nb)) return false;
    if (Math.abs(na - nb) > eps * Math.max(1, Math.abs(na), Math.abs(nb))) return false;
    hadFloat = true;
  }
  return hadFloat;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>).sort();
    const keysB = Object.keys(b as Record<string, unknown>).sort();
    if (keysA.length !== keysB.length) return false;
    return keysA.every(
      (k, idx) =>
        k === keysB[idx] &&
        deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])
    );
  }
  return false;
}

export function compareOutputs(
  sourceOutput: string,
  targetOutput: string,
  sourceSucceeded: boolean,
  targetSucceeded: boolean
): ComparisonResult {
  const sLines = normalizeLineEndings(sourceOutput).split('\n');
  const tLines = normalizeLineEndings(targetOutput).split('\n');
  const maxLen = Math.max(sLines.length, tLines.length);
  const diff: DiffLine[] = [];

  for (let i = 0; i < maxLen; i++) {
    const sl = sLines[i] ?? '';
    const tl = tLines[i] ?? '';
    let status: DiffLine['status'] = 'mismatch';
    if (sl === tl) status = 'match';
    else if (sl.trimEnd() === tl.trimEnd()) status = 'whitespace_diff';
    diff.push({ lineNumber: i + 1, sourceLine: sl, targetLine: tl, status });
  }

  if (!sourceSucceeded || !targetSucceeded) {
    return {
      verdict: 'failed',
      summary:
        !sourceSucceeded && !targetSucceeded
          ? 'Both source and translated programs failed to execute.'
          : !sourceSucceeded
            ? 'Source program failed to execute.'
            : 'Translated program failed to execute.',
      matchType: 'none',
      sourceOutput,
      targetOutput,
      diff,
    };
  }

  if (sourceOutput === targetOutput) {
    return {
      verdict: 'equivalent',
      summary: 'Outputs are byte-for-byte identical.',
      matchType: 'exact',
      sourceOutput,
      targetOutput,
      diff,
    };
  }

  if (normalizeLineEndings(sourceOutput) === normalizeLineEndings(targetOutput)) {
    return {
      verdict: 'equivalent_formatted',
      summary: 'Equivalent output (differs only in line endings CRLF vs LF).',
      matchType: 'line-endings',
      sourceOutput,
      targetOutput,
      diff,
    };
  }

  if (normalizeTrailingWhitespace(sourceOutput) === normalizeTrailingWhitespace(targetOutput)) {
    return {
      verdict: 'equivalent_formatted',
      summary: 'Equivalent output (differs only in trailing whitespace/newlines).',
      matchType: 'trailing-whitespace',
      sourceOutput,
      targetOutput,
      diff,
    };
  }

  if (compareNumericTokens(sourceOutput, targetOutput)) {
    return {
      verdict: 'equivalent_formatted',
      summary: 'Equivalent numeric output within floating-point tolerance (1e-6).',
      matchType: 'numeric-tolerance',
      sourceOutput,
      targetOutput,
      diff,
    };
  }

  try {
    const js = JSON.parse(sourceOutput);
    const jt = JSON.parse(targetOutput);
    if (deepEqual(js, jt)) {
      return {
        verdict: 'equivalent_formatted',
        summary: 'Equivalent JSON structure (formatting/key order normalized).',
        matchType: 'json-structural',
        sourceOutput,
        targetOutput,
        diff,
      };
    }
  } catch {
    // Not JSON — fall through to different
  }

  return {
    verdict: 'different',
    summary: 'Outputs differ in behavior. Inspect the diff below to locate the discrepancy.',
    matchType: 'none',
    sourceOutput,
    targetOutput,
    diff,
  };
}
