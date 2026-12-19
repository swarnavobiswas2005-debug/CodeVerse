// Self-contained, zero-dependency core engine for Vercel Serverless Functions (client/api/*)
declare const process: { env: Record<string, string | undefined> };

export type LanguageId =
  | 'java'
  | 'python'
  | 'c'
  | 'cpp'
  | 'javascript'
  | 'typescript'
  | 'csharp'
  | 'php'
  | 'go'
  | 'rust';

export type TranslationMode = 'logic' | 'native' | 'optimized';

export interface VercelRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface VercelResponse {
  status(code: number): VercelResponse;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

export function parseBody(req: VercelRequest): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body as Record<string, unknown>;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

export function allowCors(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export const LANGUAGES: Record<
  LanguageId,
  { id: LanguageId; name: string; extension: string; defaultFileName: string; isCompiled: boolean; pistonLanguage: string; judge0Id: number; idioms: string }
> = {
  java: { id: 'java', name: 'Java', extension: '.java', defaultFileName: 'Main.java', isCompiled: true, pistonLanguage: 'java', judge0Id: 91, idioms: 'Use public class Main with static void main(String[] args).' },
  python: { id: 'python', name: 'Python', extension: '.py', defaultFileName: 'main.py', isCompiled: false, pistonLanguage: 'python', judge0Id: 100, idioms: 'Use PEP 8 snake_case, f-strings, and clean idiomatic Python.' },
  c: { id: 'c', name: 'C', extension: '.c', defaultFileName: 'main.c', isCompiled: true, pistonLanguage: 'c', judge0Id: 103, idioms: 'Use standard C17 headers and return 0 from main.' },
  cpp: { id: 'cpp', name: 'C++', extension: '.cpp', defaultFileName: 'main.cpp', isCompiled: true, pistonLanguage: 'cpp', judge0Id: 105, idioms: 'Use modern C++20 STL containers and std::cout.' },
  javascript: { id: 'javascript', name: 'JavaScript', extension: '.js', defaultFileName: 'main.js', isCompiled: false, pistonLanguage: 'javascript', judge0Id: 102, idioms: 'Use ES2022 const/let and console.log.' },
  typescript: { id: 'typescript', name: 'TypeScript', extension: '.ts', defaultFileName: 'main.ts', isCompiled: true, pistonLanguage: 'typescript', judge0Id: 101, idioms: 'Use strict explicit types and ES2022 syntax.' },
  csharp: { id: 'csharp', name: 'C#', extension: '.cs', defaultFileName: 'Program.cs', isCompiled: true, pistonLanguage: 'csharp', judge0Id: 51, idioms: 'Use class Program with static void Main and Console.WriteLine.' },
  php: { id: 'php', name: 'PHP', extension: '.php', defaultFileName: 'main.php', isCompiled: false, pistonLanguage: 'php', judge0Id: 98, idioms: 'Start with <?php and declare(strict_types=1);.' },
  go: { id: 'go', name: 'Go', extension: '.go', defaultFileName: 'main.go', isCompiled: true, pistonLanguage: 'go', judge0Id: 107, idioms: 'Use package main, fmt package, and short declarations.' },
  rust: { id: 'rust', name: 'Rust', extension: '.rs', defaultFileName: 'main.rs', isCompiled: true, pistonLanguage: 'rust', judge0Id: 108, idioms: 'Use fn main(), snake_case, iterators, and println!.' },
};

export const LANGUAGE_LIST = Object.values(LANGUAGES);
export const LANGUAGE_IDS = Object.keys(LANGUAGES) as LanguageId[];

export function isValidLanguageId(value: string): value is LanguageId {
  return value in LANGUAGES;
}

export function resolveAIProvider(): { provider: 'gemini' | 'openai' | 'anthropic' | 'openai-compatible' | 'none'; model: string } {
  const pref = (process.env.AI_PROVIDER || 'auto').toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const geminiModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
  const openaiKey = process.env.OPENAI_API_KEY?.trim() || '';
  const openaiModel = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() || '';
  const anthropicModel = process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-sonnet-20241022';
  const customUrl = process.env.LLM_BASE_URL?.trim() || '';
  const customModel = process.env.LLM_MODEL?.trim() || 'gpt-4o-mini';

  if (pref === 'none') return { provider: 'none', model: '' };
  if (pref === 'gemini' && geminiKey) return { provider: 'gemini', model: geminiModel };
  if (pref === 'openai' && openaiKey) return { provider: 'openai', model: openaiModel };
  if (pref === 'anthropic' && anthropicKey) return { provider: 'anthropic', model: anthropicModel };
  if (pref === 'openai-compatible' && customUrl) return { provider: 'openai-compatible', model: customModel };
  if (pref === 'auto') {
    if (geminiKey) return { provider: 'gemini', model: geminiModel };
    if (openaiKey) return { provider: 'openai', model: openaiModel };
    if (anthropicKey) return { provider: 'anthropic', model: anthropicModel };
    if (customUrl) return { provider: 'openai-compatible', model: customModel };
  }
  return { provider: 'none', model: '' };
}

const DEFAULT_JUDGE0_URL = 'https://ce.judge0.com';

export function resolveExecutionBackend(): { backend: 'piston' | 'judge0' | 'unavailable'; reason: string | null } {
  const mode = (process.env.EXECUTION_MODE || 'auto').toLowerCase();
  if (mode === 'disabled') {
    return { backend: 'unavailable', reason: 'Execution is disabled by configuration.' };
  }
  if (process.env.PISTON_API_URL?.trim()) return { backend: 'piston', reason: null };
  return { backend: 'judge0', reason: null };
}

const SIGNATURES: Record<LanguageId, Array<{ p: RegExp; w: number; l: string }>> = {
  java: [
    { p: /\bpublic\s+class\s+\w+/, w: 5, l: 'public class' },
    { p: /\bpublic\s+static\s+void\s+main\s*\(\s*String/, w: 7, l: 'Java main()' },
    { p: /\bSystem\.out\.print(ln)?\s*\(/, w: 6, l: 'System.out.println' },
    { p: /\bimport\s+java\./, w: 6, l: 'java.* import' },
    { p: /\bScanner\b/, w: 4, l: 'Scanner' },
  ],
  python: [
    { p: /^\s*def\s+\w+\s*\([^)]*\)\s*(->\s*[^:]+)?\s*:/m, w: 6, l: 'def function' },
    { p: /__name__\s*==\s*['"]__main__['"]/, w: 8, l: '__main__ guard' },
    { p: /\bprint\s*\(/, w: 3, l: 'print()' },
    { p: /^\s*elif\s+/m, w: 6, l: 'elif' },
    { p: /\bfor\s+\w+\s+in\s+range\s*\(/, w: 5, l: 'for in range()' },
    { p: /\b(True|False|None)\b/, w: 3, l: 'Python literal' },
  ],
  c: [
    { p: /#include\s*<stdio\.h>/, w: 7, l: '#include <stdio.h>' },
    { p: /\bprintf\s*\(/, w: 5, l: 'printf()' },
    { p: /\bscanf\s*\(/, w: 5, l: 'scanf()' },
    { p: /\bmalloc\s*\(|\bfree\s*\(/, w: 5, l: 'C memory API' },
    { p: /\bint\s+main\s*\(\s*(void|int\s+argc)/, w: 4, l: 'int main()' },
  ],
  cpp: [
    { p: /#include\s*<iostream>/, w: 8, l: '#include <iostream>' },
    { p: /\bstd::(cout|cin|endl|vector|string)/, w: 6, l: 'std:: namespace' },
    { p: /\busing\s+namespace\s+std\s*;/, w: 8, l: 'using namespace std' },
    { p: /\bcout\s*<<|cin\s*>>/, w: 6, l: 'iostream operator' },
    { p: /\bvector<[^>]+>/, w: 5, l: 'vector<T>' },
  ],
  javascript: [
    { p: /\bconsole\.(log|error|warn)\s*\(/, w: 5, l: 'console.log()' },
    { p: /\b(const|let)\s+\w+\s*=/, w: 3, l: 'const/let' },
    { p: /=>\s*[\{\(]?/, w: 3, l: 'arrow function' },
    { p: /\bfunction\s+\w+\s*\(/, w: 3, l: 'function decl' },
    { p: /\b(===|!==)\b/, w: 3, l: 'strict equality' },
  ],
  typescript: [
    { p: /\binterface\s+[A-Z]\w*\s*\{/, w: 7, l: 'TS interface' },
    { p: /\btype\s+[A-Z]\w*\s*=/, w: 6, l: 'TS type alias' },
    { p: /\)\s*:\s*(string|number|boolean|void|any|unknown)/, w: 6, l: 'TS return type' },
    { p: /\b\w+\s*:\s*(string|number|boolean|Array<|Record<)/, w: 5, l: 'TS type annotation' },
    { p: /\bconsole\.log\s*\(/, w: 3, l: 'console.log()' },
  ],
  csharp: [
    { p: /\busing\s+System/, w: 7, l: 'using System' },
    { p: /\bConsole\.(WriteLine|Write|ReadLine)\s*\(/, w: 7, l: 'Console.WriteLine' },
    { p: /\bstatic\s+(async\s+)?(void|Task|int)\s+Main\s*\(/, w: 7, l: 'C# Main()' },
    { p: /\bnamespace\s+[\w.]+/, w: 5, l: 'C# namespace' },
  ],
  php: [
    { p: /<\?php\b/, w: 10, l: '<?php' },
    { p: /\$[a-zA-Z_]\w*\s*=/, w: 4, l: '$variable' },
    { p: /\becho\s+/, w: 4, l: 'echo' },
    { p: /\bPHP_EOL\b/, w: 6, l: 'PHP_EOL' },
  ],
  go: [
    { p: /^\s*package\s+main\b/m, w: 8, l: 'package main' },
    { p: /^\s*func\s+main\s*\(\s*\)/m, w: 8, l: 'func main()' },
    { p: /\bfmt\.(Println|Printf|Print)\s*\(/, w: 7, l: 'fmt.Println()' },
    { p: /\b:=\s*/, w: 5, l: 'Go :=' },
  ],
  rust: [
    { p: /\bfn\s+main\s*\(\s*\)/, w: 8, l: 'fn main()' },
    { p: /\bprintln!\s*\(/, w: 8, l: 'println!' },
    { p: /\blet\s+mut\s+\w+/, w: 7, l: 'let mut' },
    { p: /\buse\s+std::/, w: 7, l: 'use std::' },
  ],
};

export function detectLanguage(code: string) {
  const trimmed = code.trim();
  if (!trimmed) return { language: 'python' as LanguageId, confidence: 0, signals: ['Empty source'], candidates: [] };

  const scores: Record<LanguageId, number> = { java: 0, python: 0, c: 0, cpp: 0, javascript: 0, typescript: 0, csharp: 0, php: 0, go: 0, rust: 0 };
  const sigs: Record<LanguageId, string[]> = { java: [], python: [], c: [], cpp: [], javascript: [], typescript: [], csharp: [], php: [], go: [], rust: [] };

  for (const lang of LANGUAGE_IDS) {
    for (const r of SIGNATURES[lang]) {
      if (r.p.test(trimmed)) {
        scores[lang] += r.w;
        sigs[lang].push(r.l);
      }
    }
  }
  if (scores.cpp > 0 && /iostream|std::|cout|vector</.test(trimmed)) scores.cpp += 3;
  if (scores.typescript > 0 && /\b(interface|type)\s+[A-Z]|:\s*(string|number|boolean|void)/.test(trimmed)) scores.typescript += 3;

  const candidates = LANGUAGE_IDS.map((language) => ({ language, score: scores[language] })).sort((a, b) => b.score - a.score);
  const top = candidates[0];
  const second = candidates[1];
  if (!top || top.score === 0) {
    const fb: LanguageId = /\{[\s\S]*\}/.test(trimmed) && /;/.test(trimmed) ? 'javascript' : 'python';
    return { language: fb, confidence: 0.3, signals: ['Heuristic fallback'], candidates: [{ language: fb, score: 1 }] };
  }
  const confidence = Number(Math.min(0.99, 0.45 + top.score * 0.03 + (top.score - (second?.score ?? 0)) * 0.03).toFixed(2));
  return { language: top.language, confidence, signals: sigs[top.language].slice(0, 5), candidates: candidates.filter((c) => c.score > 0).slice(0, 4) };
}

export function analyzeCode(code: string, language: LanguageId) {
  const lines = code.split(/\r?\n/);
  const functions: Array<{ name: string; params: string; line: number; returnType?: string }> = [];
  const variables: Array<{ name: string; type?: string; scope: string; line: number }> = [];
  const conditionals: Array<{ kind: string; condition: string; line: number }> = [];
  const loops: Array<{ kind: string; header: string; line: number }> = [];
  const dependencies: string[] = [];
  const inputs: string[] = [];
  const outputs: string[] = [];
  const ir: string[] = [];
  const potentialErrors: Array<{ severity: 'warning' | 'info'; message: string; line?: number }> = [];

  const nodes: Array<{ id: string; type: string; label: string; detail: string; line: number; variables: string[] }> = [
    { id: 'n1', type: 'start', label: 'Start Program', detail: `Entry (${LANGUAGES[language].name})`, line: 1, variables: [] },
  ];
  const edges: Array<{ id: string; from: string; to: string; label?: string }> = [];
  let seq = 2;
  let prevId = 'n1';

  const pushNode = (type: string, label: string, detail: string, line: number, vars: string[] = []) => {
    if (nodes.length >= 13) return;
    const id = `n${seq++}`;
    nodes.push({ id, type, label, detail, line, variables: vars });
    edges.push({ id: `e-${prevId}-${id}`, from: prevId, to: id });
    prevId = id;
  };

  let commentLines = 0;
  let braceBal = 0;

  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    const line = raw.trim();
    if (!line) return;
    if (line.startsWith('//') || line.startsWith('#') || line.startsWith('/*') || line.startsWith('*')) {
      commentLines++;
      return;
    }
    for (const ch of line) {
      if (ch === '{') braceBal++;
      else if (ch === '}') braceBal--;
    }

    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(?:#include\s*([<"][^>"]+[>"])|import\s+([\w.*]+)|using\s+([\w.]+)|use\s+(std::[\w:{}, ]+))/))) {
      const dep = (m[1] || m[2] || m[3] || m[4] || '').trim();
      if (dep && !dependencies.includes(dep)) {
        dependencies.push(dep);
        ir.push(`IMPORT ${dep}`);
      }
    } else if (language === 'python' && (m = line.match(/^def\s+(\w+)\s*\(([^)]*)\)(?:\s*->\s*([^:]+))?\s*:/))) {
      functions.push({ name: m[1], params: m[2].trim(), line: lineNo, returnType: m[3]?.trim() });
      ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      pushNode('function', `Define ${m[1]}()`, `params: ${m[2].trim() || 'none'}`, lineNo);
    } else if ((language === 'go' || language === 'rust') && (m = line.match(/^(?:pub\s+)?(?:func|fn)\s+(?:\([^)]*\)\s*)?(\w+)\s*\(([^)]*)\)/))) {
      functions.push({ name: m[1], params: m[2].trim(), line: lineNo });
      ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      pushNode('function', `Define ${m[1]}()`, `params: ${m[2].trim() || 'none'}`, lineNo);
    } else if (['java', 'c', 'cpp', 'csharp', 'javascript', 'typescript'].includes(language) && (m = line.match(/^(?:export\s+)?(?:(?:public|private|protected|static|final|async|function)\s+)+([\w<>[\]]+)?\s*(\w+)\s*\(([^)]*)\)\s*(?::\s*[\w<>[\]| ]+)?\s*\{?$/))) {
      const name = m[2];
      if (!['if', 'for', 'while', 'switch', 'catch', 'return'].includes(name)) {
        functions.push({ name, params: m[3].trim(), line: lineNo });
        ir.push(`FUNC ${name}(${m[3].trim()})`);
        pushNode('function', `Define ${name}()`, `params: ${m[3].trim() || 'none'}`, lineNo);
      }
    }

    if ((m = line.match(/^(?:else\s+)?if\s*\(?(.+?)\)?\s*(?:\{|:|$)/)) && !line.includes('__name__')) {
      conditionals.push({ kind: 'if', condition: m[1].slice(0, 60), line: lineNo });
      ir.push(`IF (${m[1].slice(0, 60)})`);
      pushNode('condition', 'Branch', m[1].slice(0, 60), lineNo);
    } else if ((m = line.match(/^(for|while)\s*\(?([^:{]+)\)?\s*[:{]/))) {
      loops.push({ kind: m[1], header: m[2].trim().slice(0, 60), line: lineNo });
      ir.push(`LOOP ${m[1]} ${m[2].trim().slice(0, 60)}`);
      pushNode('loop', `${m[1].toUpperCase()} Loop`, m[2].trim().slice(0, 60), lineNo);
    }

    if ((m = line.match(/^(?:const|let|var|int|long|double|float|boolean|bool|String|string|auto)\s+(?:mut\s+)?(\w+)(?:\s*:\s*([^=]+))?\s*=\s*(.+?);?$/)) || (language === 'python' && (m = line.match(/^([a-zA-Z_]\w*)\s*(?::\s*([^=]+))?\s*=\s*(.+)/)))) {
      if (!['if', 'return', 'for'].includes(m[1]) && !variables.some((v) => v.name === m![1])) {
        variables.push({ name: m[1], type: m[2]?.trim(), scope: 'local', line: lineNo });
        ir.push(`DECLARE ${m[1]} = ${m[3].trim().slice(0, 45)}`);
        pushNode('variable', `Assign ${m[1]}`, line.slice(0, 60), lineNo, [m[1]]);
      }
    }

    if (/System\.out\.print|Console\.Write|cout\s*<<|printf\s*\(|fmt\.Print|println!\s*\(|console\.log|print\s*\(|echo\s+/.test(line)) {
      outputs.push(line.slice(0, 65));
      ir.push(`OUTPUT ${line.slice(0, 50)}`);
      pushNode('io', 'Write Output', line.slice(0, 60), lineNo);
    }
    if (/Scanner|Console\.ReadLine|cin\s*>>|scanf\s*\(|fmt\.Scan|stdin|input\s*\(|readline/.test(line)) {
      inputs.push(line.slice(0, 65));
      ir.push(`INPUT ${line.slice(0, 50)}`);
      pushNode('io', 'Read Input', line.slice(0, 60), lineNo);
    }
  });

  if (['java', 'c', 'cpp', 'csharp', 'go', 'rust', 'php'].includes(language) && braceBal !== 0) {
    potentialErrors.push({ severity: 'warning', message: `Unbalanced curly braces (net: ${braceBal}).` });
  }

  const endId = `n${seq}`;
  nodes.push({ id: endId, type: 'end', label: 'End Program', detail: 'Execution completes', line: lines.length, variables: [] });
  edges.push({ id: `e-${prevId}-${endId}`, from: prevId, to: endId });

  const codeLines = Math.max(lines.filter((l) => l.trim().length > 0).length - commentLines, 0);
  const complexityEstimate = 1 + conditionals.length + loops.length + Math.max(0, functions.length - 1);

  return {
    language,
    parserUsed: `${LANGUAGES[language].name} Structural Analyzer`,
    purpose: `A ${LANGUAGES[language].name} program with ${functions.length} function(s), ${loops.length} loop(s), ${conditionals.length} branch(es), and ${outputs.length} output statement(s).`,
    overallLogic: `${codeLines} active lines, estimated cyclomatic complexity ${complexityEstimate}, ${variables.length} tracked variable(s).`,
    functions,
    variables,
    controlFlow: { conditionals, loops },
    ioBehavior: { inputs: [...new Set(inputs)], outputs: [...new Set(outputs)] },
    dependencies,
    potentialErrors,
    intermediateRepresentation: ir.slice(0, 25),
    metrics: { totalLines: lines.length, codeLines, commentLines, complexityEstimate },
    flowchart: { nodes, edges },
  };
}

export function validateCode(code: string, language: LanguageId) {
  const trimmed = code.trim();
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!trimmed) errors.push('Translated code is empty.');
  const stripped = trimmed.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
  const count = (ch: string) => (stripped.match(new RegExp(`\\${ch}`, 'g')) || []).length;
  if (['java', 'c', 'cpp', 'csharp', 'go', 'rust', 'php'].includes(language) && count('{') !== count('}')) {
    errors.push(`Unbalanced curly braces: ${count('{')} open vs ${count('}')} close.`);
  }
  if (language === 'php' && !trimmed.startsWith('<?php')) warnings.push('Missing <?php opening tag.');
  if (language === 'go' && !/package\s+main/.test(trimmed)) warnings.push('Go program usually needs package main.');
  return { valid: errors.length === 0, warnings, errors, checksPerformed: ['non-empty', 'delimiter-balance', 'entry-point-sanity'] };
}

export const DEMO_SAMPLES = [
  {
    id: 'sum-two-numbers',
    title: 'Sum of Two Numbers',
    description: 'Simple arithmetic example.',
    category: 'Basics',
    defaultSource: 'java' as LanguageId,
    defaultTarget: 'python' as LanguageId,
    expectedOutput: '30',
    testCases: [{ label: 'Default constants', stdin: '', expectedOutput: '30' }],
    implementations: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int a = 10;\n        int b = 20;\n        System.out.println(a + b);\n    }\n}`,
      python: `a = 10\nb = 20\nprint(a + b)`,
      c: `#include <stdio.h>\n\nint main(void) {\n    int a = 10;\n    int b = 20;\n    printf("%d\\n", a + b);\n    return 0;\n}`,
      cpp: `#include <iostream>\n\nint main() {\n    int a = 10;\n    int b = 20;\n    std::cout << (a + b) << std::endl;\n    return 0;\n}`,
      javascript: `const a = 10;\nconst b = 20;\nconsole.log(a + b);`,
      typescript: `const a: number = 10;\nconst b: number = 20;\nconsole.log(a + b);`,
      csharp: `using System;\n\nclass Program {\n    static void Main() {\n        int a = 10;\n        int b = 20;\n        Console.WriteLine(a + b);\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\n$a = 10;\n$b = 20;\necho ($a + $b) . PHP_EOL;`,
      go: `package main\n\nimport "fmt"\n\nfunc main() {\n\ta := 10\n\tb := 20\n\tfmt.Println(a + b)\n}`,
      rust: `fn main() {\n    let a = 10;\n    let b = 20;\n    println!("{}", a + b);\n}`,
    } as Record<LanguageId, string>,
  },
  {
    id: 'fibonacci-sequence',
    title: 'Fibonacci Sequence',
    description: 'Iterative loop computing the first 10 Fibonacci numbers.',
    category: 'Algorithms',
    defaultSource: 'python' as LanguageId,
    defaultTarget: 'java' as LanguageId,
    expectedOutput: '0 1 1 2 3 5 8 13 21 34',
    testCases: [{ label: 'First 10 terms', stdin: '', expectedOutput: '0 1 1 2 3 5 8 13 21 34' }],
    implementations: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int n = 10, a = 0, b = 1;\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < n; i++) {\n            if (i > 0) out.append(" ");\n            out.append(a);\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        System.out.println(out.toString());\n    }\n}`,
      python: `def fibonacci(n):\n    a, b = 0, 1\n    result = []\n    for _ in range(n):\n        result.append(str(a))\n        a, b = b, a + b\n    return " ".join(result)\n\nif __name__ == "__main__":\n    print(fibonacci(10))`,
      c: `#include <stdio.h>\n\nint main(void) {\n    int n = 10, a = 0, b = 1;\n    for (int i = 0; i < n; i++) {\n        if (i > 0) printf(" ");\n        printf("%d", a);\n        int next = a + b;\n        a = b;\n        b = next;\n    }\n    printf("\\n");\n    return 0;\n}`,
      cpp: `#include <iostream>\n\nint main() {\n    int n = 10, a = 0, b = 1;\n    for (int i = 0; i < n; i++) {\n        if (i > 0) std::cout << " ";\n        std::cout << a;\n        int next = a + b;\n        a = b;\n        b = next;\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
      javascript: `function fibonacci(n) {\n  let a = 0, b = 1;\n  const result = [];\n  for (let i = 0; i < n; i++) {\n    result.push(a);\n    [a, b] = [b, a + b];\n  }\n  return result.join(" ");\n}\nconsole.log(fibonacci(10));`,
      typescript: `function fibonacci(n: number): string {\n  let a = 0, b = 1;\n  const result: number[] = [];\n  for (let i = 0; i < n; i++) {\n    result.push(a);\n    [a, b] = [b, a + b];\n  }\n  return result.join(" ");\n}\nconsole.log(fibonacci(10));`,
      csharp: `using System;\nusing System.Collections.Generic;\n\nclass Program {\n    static void Main() {\n        int n = 10, a = 0, b = 1;\n        var result = new List<int>();\n        for (int i = 0; i < n; i++) {\n            result.Add(a);\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        Console.WriteLine(string.Join(" ", result));\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\n$n = 10; $a = 0; $b = 1; $out = [];\nfor ($i = 0; $i < $n; $i++) {\n    $out[] = $a;\n    [$a, $b] = [$b, $a + $b];\n}\necho implode(" ", $out) . PHP_EOL;`,
      go: `package main\n\nimport (\n\t"fmt"\n\t"strconv"\n\t"strings"\n)\n\nfunc main() {\n\tn, a, b := 10, 0, 1\n\tparts := make([]string, 0, n)\n\tfor i := 0; i < n; i++ {\n\t\tparts = append(parts, strconv.Itoa(a))\n\t\ta, b = b, a+b\n\t}\n\tfmt.Println(strings.Join(parts, " "))\n}`,
      rust: `fn main() {\n    let n = 10;\n    let (mut a, mut b) = (0, 1);\n    let mut parts: Vec<String> = Vec::with_capacity(n);\n    for _ in 0..n {\n        parts.push(a.to_string());\n        let next = a + b;\n        a = b;\n        b = next;\n    }\n    println!("{}", parts.join(" "));\n}`,
    } as Record<LanguageId, string>,
  },
];

export function findDemoTranslation(sourceCode: string, sourceLanguage: LanguageId, targetLanguage: LanguageId, mode: TranslationMode) {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
  const sample = DEMO_SAMPLES.find((s) => norm(s.implementations[sourceLanguage]) === norm(sourceCode));
  if (!sample) return null;
  return {
    translatedCode: sample.implementations[targetLanguage],
    explanation: `[DEMO MODE — Reference sample] Translated "${sample.title}" from ${sourceLanguage} to ${targetLanguage} (${mode}). Set GEMINI_API_KEY in Vercel Environment Variables to translate arbitrary code.`,
    keyChanges: [
      `Converted entry point and stdout call from ${sourceLanguage} to ${targetLanguage}.`,
      `Preserved exact output format ("${sample.expectedOutput}").`,
    ],
    complexityNotes: 'Time: O(n), Space: O(1)–O(n).',
    behaviorNotes: 'Built-in reference sample (not a live LLM call).',
    suggestedTests: sample.testCases,
  };
}

export function stripFences(text: string): string {
  const t = text.trim();
  const m = t.match(/^```(?:json|[\w+-]+)?\s*\n([\s\S]*?)\n```$/);
  return m ? m[1].trim() : t;
}

export async function callLLMTranslate(params: {
  sourceCode: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode: TranslationMode;
  ir: string[];
}) {
  const { provider, model } = resolveAIProvider();
  if (provider === 'none') {
    throw Object.assign(
      new Error('No AI API key configured. Add GEMINI_API_KEY (or OPENAI_API_KEY / ANTHROPIC_API_KEY) in Vercel Environment Variables, or enable Demo Mode.'),
      { code: 'AI_NOT_CONFIGURED', statusCode: 503 }
    );
  }

  const src = LANGUAGES[params.sourceLanguage];
  const tgt = LANGUAGES[params.targetLanguage];
  const system = `You are CodeVerse, a compiler engineer. Translate ${src.name} to ${tgt.name} preserving exact runtime behavior and stdout formatting.
Respond with ONLY a valid JSON object (no markdown fences):
{"translatedCode":"string","explanation":"string","keyChanges":["string"],"complexityNotes":"string","behaviorNotes":"string","suggestedTests":[{"label":"string","stdin":"string","expectedOutput":"string"}]}
Target conventions: ${tgt.idioms}`;

  const user = `Mode: ${params.mode}\nIR:\n${params.ir.slice(0, 12).join('\n')}\n\nSOURCE (${src.name}):\n${params.sourceCode}`;

  let rawText = '';
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY || '')}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.15, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) throw Object.assign(new Error(`Gemini API error (${res.status}): ${(await res.text()).slice(0, 200)}`), { code: 'AI_PROVIDER_ERROR', statusCode: 502 });
    const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 4096, temperature: 0.15, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!res.ok) throw Object.assign(new Error(`Anthropic API error (${res.status})`), { code: 'AI_PROVIDER_ERROR', statusCode: 502 });
    const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
    rawText = data.content?.find((c) => c.type === 'text')?.text || '';
  } else {
    const base = provider === 'openai' ? 'https://api.openai.com/v1' : (process.env.LLM_BASE_URL || '').replace(/\/+$/, '');
    const key = provider === 'openai' ? process.env.OPENAI_API_KEY || '' : process.env.LLM_API_KEY || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, temperature: 0.15, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
    });
    if (!res.ok) throw Object.assign(new Error(`LLM API error (${res.status})`), { code: 'AI_PROVIDER_ERROR', statusCode: 502 });
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    rawText = data.choices?.[0]?.message?.content || '';
  }

  const cleaned = stripFences(rawText);
  const s = cleaned.indexOf('{');
  const e = cleaned.lastIndexOf('}');
  const parsed = JSON.parse(s >= 0 && e > s ? cleaned.slice(s, e + 1) : cleaned) as Record<string, unknown>;
  const translatedCode = typeof parsed.translatedCode === 'string' ? stripFences(parsed.translatedCode) : '';
  if (!translatedCode.trim()) throw Object.assign(new Error('AI returned empty translatedCode.'), { code: 'AI_PARSE_ERROR', statusCode: 502 });

  return {
    translatedCode,
    explanation: typeof parsed.explanation === 'string' ? parsed.explanation : 'Translated preserving core logic.',
    keyChanges: Array.isArray(parsed.keyChanges) ? parsed.keyChanges.filter((x): x is string => typeof x === 'string').slice(0, 6) : [],
    complexityNotes: typeof parsed.complexityNotes === 'string' ? parsed.complexityNotes : '',
    behaviorNotes: typeof parsed.behaviorNotes === 'string' ? parsed.behaviorNotes : '',
    suggestedTests: Array.isArray(parsed.suggestedTests) ? parsed.suggestedTests.slice(0, 4) : [],
    provider,
    model,
  };
}

export async function runInSandbox(code: string, language: LanguageId, stdin: string) {
  const { backend, reason } = resolveExecutionBackend();
  if (backend === 'unavailable') {
    return { success: false, status: 'sandbox_unavailable', backend: 'unavailable', stdout: '', stderr: '', exitCode: null, executionTimeMs: null, message: reason || 'Sandbox unavailable.' };
  }
  const lang = LANGUAGES[language];
  const start = Date.now();
  if (backend === 'piston') {
    const base = (process.env.PISTON_API_URL || '').replace(/\/+$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.PISTON_API_KEY) headers.Authorization = `Bearer ${process.env.PISTON_API_KEY}`;
    const res = await fetch(`${base}/execute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ language: lang.pistonLanguage, version: '*', files: [{ name: lang.defaultFileName, content: code }], stdin }),
    });
    const data = (await res.json()) as { compile?: { code?: number; stdout?: string; stderr?: string }; run?: { code?: number; stdout?: string; stderr?: string } };
    if (data.compile && data.compile.code !== 0) {
      return { success: false, status: 'compile_error', backend: 'piston', stdout: data.compile.stdout || '', stderr: data.compile.stderr || '', exitCode: data.compile.code ?? 1, executionTimeMs: Date.now() - start };
    }
    const ok = data.run?.code === 0;
    return { success: ok, status: ok ? 'ok' : 'runtime_error', backend: 'piston', stdout: data.run?.stdout || '', stderr: data.run?.stderr || '', exitCode: data.run?.code ?? null, executionTimeMs: Date.now() - start };
  }
  const base = (process.env.JUDGE0_API_URL || DEFAULT_JUDGE0_URL).replace(/\/+$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_API_KEY) headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
  if (process.env.JUDGE0_API_HOST) headers['X-RapidAPI-Host'] = process.env.JUDGE0_API_HOST;
  try {
    const res = await fetch(`${base}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: lang.judge0Id,
        stdin,
        cpu_time_limit: 5,
        memory_limit: 128000,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return {
        success: false,
        status: 'error',
        backend: 'judge0',
        stdout: '',
        stderr: `Judge0 sandbox error (${res.status}): ${errText.slice(0, 200)}`,
        exitCode: null,
        executionTimeMs: Date.now() - start,
      };
    }
    const data = (await res.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      time?: string | null;
      status?: { id: number; description?: string };
    };
    const statusId = data.status?.id ?? 0;
    const ok = statusId === 3;
    const isCompile = statusId === 6;
    const isTimeout = statusId === 5;
    return {
      success: ok,
      status: ok ? 'ok' : isCompile ? 'compile_error' : isTimeout ? 'timeout' : 'runtime_error',
      backend: 'judge0',
      stdout: data.stdout || '',
      stderr: data.stderr || data.compile_output || (!ok ? data.status?.description || '' : ''),
      compileOutput: data.compile_output || undefined,
      exitCode: ok ? 0 : 1,
      executionTimeMs: data.time ? Math.round(Number(data.time) * 1000) : Date.now() - start,
    };
  } catch (err) {
    return {
      success: false,
      status: 'error',
      backend: 'judge0',
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Failed to reach Judge0 sandbox.',
      exitCode: null,
      executionTimeMs: Date.now() - start,
    };
  }
}

export function compareOutputs(sourceOutput: string, targetOutput: string, sourceOk: boolean, targetOk: boolean) {
  const norm = (s: string) => s.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trimEnd();
  if (!sourceOk || !targetOk) return { verdict: 'failed', summary: 'One or both programs failed to execute.', matchType: 'none', sourceOutput, targetOutput, diff: [] };
  if (sourceOutput === targetOutput) return { verdict: 'equivalent', summary: 'Byte-for-byte identical output.', matchType: 'exact', sourceOutput, targetOutput, diff: [] };
  if (norm(sourceOutput) === norm(targetOutput)) return { verdict: 'equivalent_formatted', summary: 'Equivalent after whitespace normalization.', matchType: 'trailing-whitespace', sourceOutput, targetOutput, diff: [] };
  return { verdict: 'different', summary: 'Outputs differ.', matchType: 'none', sourceOutput, targetOutput, diff: [] };
}
