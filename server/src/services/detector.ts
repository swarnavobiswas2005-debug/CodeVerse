import { type LanguageId, LANGUAGE_IDS } from './languages.js';

export interface DetectionResult {
  language: LanguageId;
  confidence: number; // 0..1
  signals: string[];
  candidates: Array<{ language: LanguageId; score: number }>;
}

interface SignatureRule {
  pattern: RegExp;
  weight: number;
  label: string;
}

const SIGNATURES: Record<LanguageId, SignatureRule[]> = {
  java: [
    { pattern: /\bpublic\s+class\s+\w+/, weight: 5, label: 'public class declaration' },
    { pattern: /\bpublic\s+static\s+void\s+main\s*\(\s*String\s*(\[\]|\.\.\.)/, weight: 7, label: 'Java main method' },
    { pattern: /\bSystem\.out\.print(ln)?\s*\(/, weight: 6, label: 'System.out.println' },
    { pattern: /\bimport\s+java\./, weight: 6, label: 'java.* import' },
    { pattern: /\bScanner\s+\w+\s*=\s*new\s+Scanner/, weight: 5, label: 'Scanner input' },
    { pattern: /\b(ArrayList|HashMap|HashSet|List|Map)<[^>]+>/, weight: 4, label: 'Java generics collection' },
    { pattern: /\b(private|protected)\s+(static\s+)?(final\s+)?[\w<>\[\]]+\s+\w+\s*\(/, weight: 3, label: 'Java method modifier' },
    { pattern: /\b@Override\b/, weight: 4, label: '@Override annotation' },
  ],
  python: [
    { pattern: /^\s*def\s+\w+\s*\([^)]*\)\s*(->\s*[^:]+)?\s*:/m, weight: 6, label: 'def function header' },
    { pattern: /^\s*if\s+__name__\s*==\s*['"]__main__['"]\s*:/m, weight: 8, label: '__main__ guard' },
    { pattern: /\bprint\s*\(/, weight: 3, label: 'print() call' },
    { pattern: /^\s*import\s+[\w.]+|^\s*from\s+[\w.]+\s+import\s+/m, weight: 5, label: 'Python import' },
    { pattern: /^\s*elif\s+.*:/m, weight: 6, label: 'elif branch' },
    { pattern: /\bfor\s+\w+\s+in\s+range\s*\(/, weight: 5, label: 'for ... in range()' },
    { pattern: /\blen\s*\(/, weight: 2, label: 'len() built-in' },
    { pattern: /\b(True|False|None)\b/, weight: 3, label: 'Python literal (True/False/None)' },
    { pattern: /^\s*class\s+\w+(\([^)]*\))?\s*:/m, weight: 5, label: 'Python class definition' },
    { pattern: /\binput\s*\(/, weight: 2, label: 'input() call' },
  ],
  c: [
    { pattern: /#include\s*<stdio\.h>/, weight: 7, label: '#include <stdio.h>' },
    { pattern: /#include\s*<stdlib\.h>/, weight: 5, label: '#include <stdlib.h>' },
    { pattern: /#include\s*<(string|math|stdbool|stdint)\.h>/, weight: 5, label: 'C standard header' },
    { pattern: /\bprintf\s*\(/, weight: 5, label: 'printf()' },
    { pattern: /\bscanf\s*\(/, weight: 5, label: 'scanf()' },
    { pattern: /\bmalloc\s*\(|\bcalloc\s*\(|\bfree\s*\(/, weight: 5, label: 'C manual memory API' },
    { pattern: /\bint\s+main\s*\(\s*(void|int\s+argc)/, weight: 4, label: 'C int main()' },
    { pattern: /\bstruct\s+\w+\s*\{/, weight: 3, label: 'struct definition' },
    { pattern: /\btypedef\s+struct\b/, weight: 5, label: 'typedef struct' },
  ],
  cpp: [
    { pattern: /#include\s*<iostream>/, weight: 8, label: '#include <iostream>' },
    { pattern: /#include\s*<(vector|algorithm|map|unordered_map|set|string|bits\/stdc\+\+\.h)>/, weight: 7, label: 'C++ STL header' },
    { pattern: /\bstd::(cout|cin|endl|vector|string|map)/, weight: 6, label: 'std:: namespace usage' },
    { pattern: /\busing\s+namespace\s+std\s*;/, weight: 8, label: 'using namespace std;' },
    { pattern: /\bcout\s*<<|cin\s*>>/, weight: 6, label: 'iostream << / >> operator' },
    { pattern: /\btemplate\s*<typename|class\s+/, weight: 6, label: 'C++ template' },
    { pattern: /\bnullptr\b/, weight: 4, label: 'nullptr keyword' },
    { pattern: /\bvector<[^>]+>/, weight: 5, label: 'vector<T>' },
  ],
  javascript: [
    { pattern: /\bconsole\.(log|error|warn)\s*\(/, weight: 5, label: 'console.log()' },
    { pattern: /\b(const|let)\s+\w+\s*=/, weight: 3, label: 'const/let binding' },
    { pattern: /=>\s*[\{\(]?/, weight: 3, label: 'arrow function' },
    { pattern: /\bfunction\s+\w+\s*\(/, weight: 3, label: 'function declaration' },
    { pattern: /\brequire\s*\(\s*['"][^'"]+['"]\s*\)/, weight: 5, label: 'CommonJS require()' },
    { pattern: /\bmodule\.exports\b/, weight: 5, label: 'module.exports' },
    { pattern: /\bdocument\.(getElementById|querySelector)/, weight: 5, label: 'DOM API' },
    { pattern: /\b(===|!==)\b/, weight: 3, label: 'strict equality ===/!==' },
    { pattern: /\bprocess\.stdin\b|readFileSync\s*\(/, weight: 4, label: 'Node.js I/O' },
  ],
  typescript: [
    { pattern: /\binterface\s+[A-Z]\w*\s*(extends\s+\w+\s*)?\{/, weight: 7, label: 'TS interface declaration' },
    { pattern: /\btype\s+[A-Z]\w*\s*=/, weight: 6, label: 'TS type alias' },
    { pattern: /\)\s*:\s*(string|number|boolean|void|any|unknown|never|Promise<[^>]+>|\w+\[\])/, weight: 6, label: 'TS return type annotation' },
    { pattern: /\b\w+\s*:\s*(string|number|boolean|readonly\s+|Record<|Array<)/, weight: 5, label: 'TS parameter/variable type' },
    { pattern: /\bas\s+(const|string|number|unknown|any)\b/, weight: 4, label: 'TS type assertion' },
    { pattern: /\benum\s+[A-Z]\w*\s*\{/, weight: 4, label: 'TS enum' },
    { pattern: /\bconsole\.(log|error|warn)\s*\(/, weight: 3, label: 'console.log()' },
    { pattern: /\b(const|let)\s+\w+/, weight: 2, label: 'const/let binding' },
  ],
  csharp: [
    { pattern: /\busing\s+System(\.[\w.]+)?\s*;/, weight: 7, label: 'using System;' },
    { pattern: /\bConsole\.(WriteLine|Write|ReadLine)\s*\(/, weight: 7, label: 'Console.WriteLine()' },
    { pattern: /\bnamespace\s+[\w.]+\s*[{;]/, weight: 5, label: 'C# namespace' },
    { pattern: /\bstatic\s+(async\s+)?(void|Task|int)\s+Main\s*\(/, weight: 7, label: 'C# Main method' },
    { pattern: /\b(var|string|int|bool)\s+\w+\s*=\s*new\s+/, weight: 3, label: 'C# object creation' },
    { pattern: /\bpublic\s+string\s+\w+\s*\{\s*get;\s*set;\s*\}/, weight: 7, label: 'C# auto-property' },
    { pattern: /\bList<[^>]+>\s+\w+\s*=/, weight: 4, label: 'C# List<T>' },
  ],
  php: [
    { pattern: /<\?php\b/, weight: 10, label: '<?php opening tag' },
    { pattern: /\$[a-zA-Z_]\w*\s*=/, weight: 4, label: '$variable assignment' },
    { pattern: /\becho\s+/, weight: 4, label: 'echo statement' },
    { pattern: /\b->\w+\s*\(/, weight: 3, label: '-> object method call' },
    { pattern: /\bdeclare\s*\(\s*strict_types\s*=\s*1\s*\)/, weight: 7, label: 'PHP strict_types' },
    { pattern: /\bfunction\s+\w+\s*\([^)]*\$\w+/, weight: 6, label: 'PHP typed $param function' },
    { pattern: /\bPHP_EOL\b/, weight: 6, label: 'PHP_EOL constant' },
  ],
  go: [
    { pattern: /^\s*package\s+main\b/m, weight: 8, label: 'package main' },
    { pattern: /^\s*func\s+main\s*\(\s*\)/m, weight: 8, label: 'func main()' },
    { pattern: /\bfmt\.(Println|Printf|Print|Scan|Scanln)\s*\(/, weight: 7, label: 'fmt.Println()' },
    { pattern: /\bimport\s+(\(\s*["']|["']fmt["'])/, weight: 6, label: 'Go import block' },
    { pattern: /\b:=\s*/, weight: 5, label: 'Go short declaration :=' },
    { pattern: /^\s*func\s+\w+\s*\([^)]*\)\s*[\w\[\]*() ,]*\{/m, weight: 5, label: 'Go func signature' },
    { pattern: /\bmake\s*\(\s*\[\]/, weight: 5, label: 'Go make([]T)' },
    { pattern: /\bdefer\s+/, weight: 4, label: 'Go defer' },
  ],
  rust: [
    { pattern: /\bfn\s+main\s*\(\s*\)/, weight: 8, label: 'fn main()' },
    { pattern: /\bprintln!\s*\(/, weight: 8, label: 'println! macro' },
    { pattern: /\blet\s+mut\s+\w+/, weight: 7, label: 'let mut binding' },
    { pattern: /\buse\s+std::/, weight: 7, label: 'use std:: import' },
    { pattern: /\bimpl\s+\w+/, weight: 6, label: 'impl block' },
    { pattern: /\b(Option|Result)<[^>]+>/, weight: 5, label: 'Option/Result enum' },
    { pattern: /\bmatch\s+[\w.]+\s*\{/, weight: 4, label: 'Rust match expression' },
    { pattern: /\bvec!\s*\[/, weight: 6, label: 'vec! macro' },
    { pattern: /\bfn\s+\w+\s*\([^)]*\)\s*->/, weight: 5, label: 'Rust fn -> return type' },
  ],
};

export function detectLanguage(code: string): DetectionResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      language: 'python',
      confidence: 0,
      signals: ['Empty source code'],
      candidates: [],
    };
  }

  const scores: Record<LanguageId, number> = {
    java: 0,
    python: 0,
    c: 0,
    cpp: 0,
    javascript: 0,
    typescript: 0,
    csharp: 0,
    php: 0,
    go: 0,
    rust: 0,
  };
  const signalsByLang: Record<LanguageId, string[]> = {
    java: [],
    python: [],
    c: [],
    cpp: [],
    javascript: [],
    typescript: [],
    csharp: [],
    php: [],
    go: [],
    rust: [],
  };

  for (const lang of LANGUAGE_IDS) {
    for (const rule of SIGNATURES[lang]) {
      if (rule.pattern.test(trimmed)) {
        scores[lang] += rule.weight;
        signalsByLang[lang].push(rule.label);
      }
    }
  }

  // Disambiguation adjustments
  if (scores.cpp > 0 && scores.c > 0) {
    // Prefer C++ if iostream/std::/cout/vector are present
    if (/iostream|std::|cout|cin|vector<|namespace\s+std/.test(trimmed)) {
      scores.cpp += 3;
    }
  }
  if (scores.typescript > 0 && scores.javascript > 0) {
    // Prefer TypeScript if explicit type annotations exist
    if (/\b(interface|type)\s+[A-Z]|:\s*(string|number|boolean|void|any|Promise<)/.test(trimmed)) {
      scores.typescript += 3;
    }
  }
  if (scores.python > 0 && /;\s*$/m.test(trimmed) && /\{[\s\S]*\}/.test(trimmed) && !/def\s+\w+\s*\(/.test(trimmed)) {
    scores.python = Math.max(0, scores.python - 4);
  }
  if (scores.php > 0 && /<\?php/.test(trimmed)) {
    scores.javascript = Math.max(0, scores.javascript - 2);
  }

  const candidates = LANGUAGE_IDS
    .map((language) => ({ language, score: scores[language] }))
    .sort((a, b) => b.score - a.score);

  const top = candidates[0];
  const second = candidates[1];

  if (!top || top.score === 0) {
    // Fallback heuristics
    let fallback: LanguageId = 'python';
    if (/\{[\s\S]*\}/.test(trimmed) && /;/.test(trimmed)) fallback = 'javascript';
    return {
      language: fallback,
      confidence: 0.25,
      signals: ['Low signature match — heuristic fallback'],
      candidates: [{ language: fallback, score: 1 }],
    };
  }

  const margin = top.score - (second?.score ?? 0);
  const rawConfidence = Math.min(0.99, 0.45 + top.score * 0.03 + margin * 0.03);
  const confidence = Number(rawConfidence.toFixed(2));

  return {
    language: top.language,
    confidence,
    signals: signalsByLang[top.language].slice(0, 5),
    candidates: candidates.filter((c) => c.score > 0).slice(0, 4),
  };
}
