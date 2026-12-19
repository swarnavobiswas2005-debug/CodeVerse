import ts from 'typescript';
import { type LanguageId, LANGUAGES } from './languages.js';

export interface FlowNode {
  id: string;
  type: 'start' | 'end' | 'io' | 'variable' | 'condition' | 'loop' | 'function' | 'return' | 'process' | 'call';
  label: string;
  detail: string;
  line: number;
  variables: string[];
  branch?: 'true' | 'false' | 'body' | 'next';
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface CodeAnalysis {
  language: LanguageId;
  parserUsed: string;
  purpose: string;
  overallLogic: string;
  functions: Array<{ name: string; params: string; line: number; returnType?: string }>;
  variables: Array<{ name: string; type?: string; scope: string; line: number }>;
  controlFlow: {
    conditionals: Array<{ kind: string; condition: string; line: number }>;
    loops: Array<{ kind: string; header: string; line: number }>;
  };
  ioBehavior: {
    inputs: string[];
    outputs: string[];
  };
  dependencies: string[];
  potentialErrors: Array<{ severity: 'warning' | 'info'; message: string; line?: number }>;
  intermediateRepresentation: string[];
  metrics: {
    totalLines: number;
    codeLines: number;
    commentLines: number;
    complexityEstimate: number;
  };
  flowchart: {
    nodes: FlowNode[];
    edges: FlowEdge[];
  };
}

function safeLine(code: string, pos: number): number {
  let line = 1;
  for (let i = 0; i < pos && i < code.length; i++) {
    if (code.charCodeAt(i) === 10) line++;
  }
  return line;
}

function analyzeWithTypeScriptAST(code: string, language: LanguageId): Partial<CodeAnalysis> {
  const scriptKind = language === 'typescript' ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(
    language === 'typescript' ? 'source.ts' : 'source.js',
    code,
    ts.ScriptTarget.ES2022,
    true,
    scriptKind
  );

  const functions: CodeAnalysis['functions'] = [];
  const variables: CodeAnalysis['variables'] = [];
  const conditionals: CodeAnalysis['controlFlow']['conditionals'] = [];
  const loops: CodeAnalysis['controlFlow']['loops'] = [];
  const dependencies: string[] = [];
  const inputs: string[] = [];
  const outputs: string[] = [];
  const ir: string[] = [];
  const potentialErrors: CodeAnalysis['potentialErrors'] = [];

  const getLine = (node: ts.Node) => sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;

  function visit(node: ts.Node, scope: string) {
    if (ts.isImportDeclaration(node)) {
      const mod = node.moduleSpecifier.getText(sourceFile).replace(/['"]/g, '');
      dependencies.push(mod);
      ir.push(`IMPORT module "${mod}"`);
    } else if (ts.isFunctionDeclaration(node) && node.name) {
      const name = node.name.text;
      const params = node.parameters.map((p) => p.getText(sourceFile)).join(', ');
      const returnType = node.type?.getText(sourceFile);
      functions.push({ name, params, line: getLine(node), returnType });
      ir.push(`FUNC ${name}(${params})${returnType ? ` -> ${returnType}` : ''}`);
      ts.forEachChild(node, (child) => visit(child, name));
      return;
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const name = node.name.text;
      const type = node.type?.getText(sourceFile);
      if (node.initializer && (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))) {
        const params = node.initializer.parameters.map((p) => p.getText(sourceFile)).join(', ');
        functions.push({ name, params, line: getLine(node), returnType: node.initializer.type?.getText(sourceFile) });
        ir.push(`FUNC ${name}(${params})`);
        ts.forEachChild(node.initializer, (child) => visit(child, name));
        return;
      }
      variables.push({ name, type, scope, line: getLine(node) });
      const initText = node.initializer ? node.initializer.getText(sourceFile).slice(0, 60) : 'undefined';
      ir.push(`DECLARE ${name} = ${initText}`);
    } else if (ts.isIfStatement(node)) {
      const condition = node.expression.getText(sourceFile).slice(0, 70);
      conditionals.push({ kind: 'if', condition, line: getLine(node) });
      ir.push(`IF (${condition})`);
    } else if (ts.isSwitchStatement(node)) {
      const condition = node.expression.getText(sourceFile).slice(0, 70);
      conditionals.push({ kind: 'switch', condition, line: getLine(node) });
      ir.push(`SWITCH (${condition})`);
    } else if (ts.isForStatement(node)) {
      const header = `for (${node.initializer?.getText(sourceFile) ?? ''}; ${node.condition?.getText(sourceFile) ?? ''}; ${node.incrementor?.getText(sourceFile) ?? ''})`.slice(0, 80);
      loops.push({ kind: 'for', header, line: getLine(node) });
      ir.push(`LOOP ${header}`);
    } else if (ts.isForOfStatement(node) || ts.isForInStatement(node)) {
      const header = `${node.initializer.getText(sourceFile)} ${ts.isForOfStatement(node) ? 'of' : 'in'} ${node.expression.getText(sourceFile)}`.slice(0, 80);
      loops.push({ kind: ts.isForOfStatement(node) ? 'for-of' : 'for-in', header, line: getLine(node) });
      ir.push(`LOOP ${header}`);
    } else if (ts.isWhileStatement(node) || ts.isDoStatement(node)) {
      const condition = node.expression.getText(sourceFile).slice(0, 70);
      loops.push({ kind: ts.isWhileStatement(node) ? 'while' : 'do-while', header: condition, line: getLine(node) });
      ir.push(`LOOP while (${condition})`);
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sourceFile);
      if (/^console\.(log|info|warn|error)$/.test(callee)) {
        const arg = node.arguments.map((a) => a.getText(sourceFile)).join(', ').slice(0, 60);
        outputs.push(`${callee}(${arg})`);
        ir.push(`OUTPUT ${arg}`);
      } else if (/readFileSync|readline|prompt\b|process\.stdin/.test(callee)) {
        inputs.push(`${callee}(...)`);
        ir.push(`INPUT via ${callee}`);
      } else if (callee === 'require' && node.arguments[0]) {
        dependencies.push(node.arguments[0].getText(sourceFile).replace(/['"]/g, ''));
      }
      if (callee === 'eval') {
        potentialErrors.push({ severity: 'warning', message: 'Use of eval() is unsafe and difficult to translate safely.', line: getLine(node) });
      }
    }

    ts.forEachChild(node, (child) => visit(child, scope));
  }

  visit(sourceFile, 'global');

  // Parse diagnostics for JS/TS syntax errors
  const syntacticDiagnostics = (sourceFile as unknown as { parseDiagnostics?: ts.Diagnostic[] }).parseDiagnostics || [];
  for (const diag of syntacticDiagnostics.slice(0, 5)) {
    const pos = diag.start ?? 0;
    const msg = ts.flattenDiagnosticMessageText(diag.messageText, '\n');
    potentialErrors.push({
      severity: 'warning',
      message: `Syntax issue: ${msg}`,
      line: safeLine(code, pos),
    });
  }

  return {
    parserUsed: 'TypeScript Compiler AST',
    functions,
    variables,
    controlFlow: { conditionals, loops },
    ioBehavior: { inputs: [...new Set(inputs)], outputs: [...new Set(outputs)] },
    dependencies: [...new Set(dependencies)],
    potentialErrors,
    intermediateRepresentation: ir.slice(0, 30),
  };
}

function analyzeStructurally(code: string, language: LanguageId): Partial<CodeAnalysis> {
  const lines = code.split(/\r?\n/);
  const functions: CodeAnalysis['functions'] = [];
  const variables: CodeAnalysis['variables'] = [];
  const conditionals: CodeAnalysis['controlFlow']['conditionals'] = [];
  const loops: CodeAnalysis['controlFlow']['loops'] = [];
  const dependencies: string[] = [];
  const inputs: string[] = [];
  const outputs: string[] = [];
  const ir: string[] = [];
  const potentialErrors: CodeAnalysis['potentialErrors'] = [];

  const seenVars = new Set<string>();
  const seenFuncs = new Set<string>();
  const seenDeps = new Set<string>();

  const addDep = (dep: string) => {
    const d = dep.trim();
    if (d && !seenDeps.has(d)) {
      seenDeps.add(d);
      dependencies.push(d);
      ir.push(`IMPORT ${d}`);
    }
  };

  let braceBalance = 0;
  let parenBalance = 0;

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const line = rawLine.trim();
    if (!line || line.startsWith('//') || (language === 'python' && line.startsWith('#'))) return;

    // Bracket balance check
    for (const ch of line) {
      if (ch === '{') braceBalance++;
      else if (ch === '}') braceBalance--;
      else if (ch === '(') parenBalance++;
      else if (ch === ')') parenBalance--;
    }

    // Dependencies
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^#include\s*([<"][^>"]+[>"])/))) addDep(m[1]);
    else if ((m = line.match(/^import\s+([\w.*]+);?/))) addDep(m[1]);
    else if ((m = line.match(/^from\s+([\w.]+)\s+import\s+(.+)/))) addDep(`${m[1]} (${m[2].trim()})`);
    else if ((m = line.match(/^using\s+([\w.]+)\s*;/))) addDep(m[1]);
    else if ((m = line.match(/^use\s+(std::[\w:{}, ]+|[\w:]+)\s*;/))) addDep(m[1]);
    else if ((m = line.match(/^(require|require_once|include|include_once)\s*\(?\s*['"]([^'"]+)['"]/))) addDep(m[2]);

    // Functions
    if (language === 'python' && (m = line.match(/^def\s+(\w+)\s*\(([^)]*)\)(?:\s*->\s*([^:]+))?\s*:/))) {
      if (!seenFuncs.has(m[1])) {
        seenFuncs.add(m[1]);
        functions.push({ name: m[1], params: m[2].trim(), line: lineNo, returnType: m[3]?.trim() });
        ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      }
    } else if (language === 'go' && (m = line.match(/^func\s+(?:\([^)]*\)\s*)?(\w+)\s*\(([^)]*)\)\s*([^{\s]+)?/))) {
      if (!seenFuncs.has(m[1])) {
        seenFuncs.add(m[1]);
        functions.push({ name: m[1], params: m[2].trim(), line: lineNo, returnType: m[3]?.trim() });
        ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      }
    } else if (language === 'rust' && (m = line.match(/^(?:pub\s+)?fn\s+(\w+)\s*(?:<[^>]+>)?\s*\(([^)]*)\)(?:\s*->\s*([^{\s]+))?/))) {
      if (!seenFuncs.has(m[1])) {
        seenFuncs.add(m[1]);
        functions.push({ name: m[1], params: m[2].trim(), line: lineNo, returnType: m[3]?.trim() });
        ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      }
    } else if (language === 'php' && (m = line.match(/^(?:public|private|protected)?\s*(?:static\s+)?function\s+(\w+)\s*\(([^)]*)\)/))) {
      if (!seenFuncs.has(m[1])) {
        seenFuncs.add(m[1]);
        functions.push({ name: m[1], params: m[2].trim(), line: lineNo });
        ir.push(`FUNC ${m[1]}(${m[2].trim()})`);
      }
    } else if (
      ['java', 'csharp', 'c', 'cpp'].includes(language) &&
      (m = line.match(/^(?:(?:public|private|protected|static|final|virtual|override|async|const|unsigned|inline)\s+)*([\w<>[\]:*&]+)\s+(\w+)\s*\(([^)]*)\)\s*(?:\{|const\s*\{)?$/)) &&
      !['if', 'for', 'while', 'switch', 'catch', 'return', 'new', 'else'].includes(m[2])
    ) {
      if (!seenFuncs.has(m[2])) {
        seenFuncs.add(m[2]);
        functions.push({ name: m[2], params: m[3].trim(), line: lineNo, returnType: m[1].trim() });
        ir.push(`FUNC ${m[2]}(${m[3].trim()}) -> ${m[1].trim()}`);
      }
    }

    // Conditionals
    if ((m = line.match(/^(?:else\s+)?if\s*\(?(.+?)\)?\s*(?:\{|:|$)/))) {
      const cond = m[1].replace(/\)$/, '').trim().slice(0, 70);
      if (cond && !cond.startsWith('__name__')) {
        conditionals.push({ kind: line.startsWith('else') ? 'else if' : 'if', condition: cond, line: lineNo });
        ir.push(`IF (${cond})`);
      }
    } else if ((m = line.match(/^elif\s+(.+?)\s*:/))) {
      conditionals.push({ kind: 'elif', condition: m[1].trim().slice(0, 70), line: lineNo });
      ir.push(`ELIF (${m[1].trim().slice(0, 70)})`);
    } else if ((m = line.match(/^(switch|match)\s*\(?([^{:]+)\)?\s*[:{]/))) {
      conditionals.push({ kind: m[1], condition: m[2].trim().slice(0, 70), line: lineNo });
      ir.push(`${m[1].toUpperCase()} (${m[2].trim().slice(0, 70)})`);
    }

    // Loops
    if ((m = line.match(/^for\s*\(([^)]+)\)/))) {
      loops.push({ kind: 'for', header: m[1].trim().slice(0, 80), line: lineNo });
      ir.push(`LOOP for (${m[1].trim().slice(0, 80)})`);
    } else if ((m = line.match(/^for\s+(.+?)\s*[:{]/))) {
      loops.push({ kind: 'for', header: m[1].trim().slice(0, 80), line: lineNo });
      ir.push(`LOOP for ${m[1].trim().slice(0, 80)}`);
    } else if ((m = line.match(/^while\s*\(?(.+?)\)?\s*[:{]/))) {
      loops.push({ kind: 'while', header: m[1].trim().slice(0, 80), line: lineNo });
      ir.push(`LOOP while (${m[1].trim().slice(0, 80)})`);
    }

    // Variables
    if (language === 'python' && (m = line.match(/^([a-zA-Z_]\w*)\s*(?::\s*([^=]+))?\s*=\s*(.+)/))) {
      if (!seenVars.has(m[1]) && !['if', 'elif', 'return'].includes(m[1])) {
        seenVars.add(m[1]);
        variables.push({ name: m[1], type: m[2]?.trim(), scope: 'module', line: lineNo });
        ir.push(`DECLARE ${m[1]} = ${m[3].trim().slice(0, 50)}`);
      }
    } else if (language === 'go' && (m = line.match(/^([a-zA-Z_]\w*(?:\s*,\s*\w+)*)\s*:=\s*(.+)/))) {
      const name = m[1].split(',')[0].trim();
      if (!seenVars.has(name)) {
        seenVars.add(name);
        variables.push({ name, type: 'inferred', scope: 'local', line: lineNo });
        ir.push(`DECLARE ${name} := ${m[2].trim().slice(0, 50)}`);
      }
    } else if (language === 'rust' && (m = line.match(/^let\s+(?:mut\s+)?(\w+)(?:\s*:\s*([^=]+))?\s*=\s*(.+?);?$/))) {
      if (!seenVars.has(m[1])) {
        seenVars.add(m[1]);
        variables.push({ name: m[1], type: m[2]?.trim() || 'inferred', scope: 'local', line: lineNo });
        ir.push(`DECLARE ${m[1]} = ${m[3].trim().slice(0, 50)}`);
      }
    } else if (language === 'php' && (m = line.match(/^(\$[a-zA-Z_]\w*)\s*=\s*(.+?);?$/))) {
      if (!seenVars.has(m[1])) {
        seenVars.add(m[1]);
        variables.push({ name: m[1], scope: 'local', line: lineNo });
        ir.push(`DECLARE ${m[1]} = ${m[2].trim().slice(0, 50)}`);
      }
    } else if (
      ['java', 'c', 'cpp', 'csharp'].includes(language) &&
      (m = line.match(/^(?:final\s+|const\s+|var\s+)?(int|long|double|float|boolean|bool|char|String|string|auto|List<[^>]+>|ArrayList<[^>]+>|HashMap<[^>]+>|vector<[^>]+>|std::string)\s+(\w+)\s*=\s*(.+?);$/))
    ) {
      if (!seenVars.has(m[2])) {
        seenVars.add(m[2]);
        variables.push({ name: m[2], type: m[1], scope: 'local', line: lineNo });
        ir.push(`DECLARE ${m[1]} ${m[2]} = ${m[3].trim().slice(0, 50)}`);
      }
    }

    // I/O
    if (/System\.out\.print|Console\.Write|cout\s*<<|printf\s*\(|fmt\.Print|println!\s*\(|print\s*\(|echo\s+/.test(line)) {
      outputs.push(line.slice(0, 80));
      ir.push(`OUTPUT ${line.slice(0, 60)}`);
    }
    if (/Scanner|BufferedReader|Console\.ReadLine|cin\s*>>|scanf\s*\(|fgets\s*\(|fmt\.Scan|stdin|input\s*\(|readline/.test(line)) {
      inputs.push(line.slice(0, 80));
      ir.push(`INPUT ${line.slice(0, 60)}`);
    }

    // Potential error hints
    if (/\/\s*0\b/.test(line)) {
      potentialErrors.push({ severity: 'warning', message: 'Potential division by zero literal detected.', line: lineNo });
    }
    if (language === 'c' && /\bgets\s*\(/.test(line)) {
      potentialErrors.push({ severity: 'warning', message: 'Unsafe gets() call can cause buffer overflow; prefer fgets().', line: lineNo });
    }
    if (language === 'java' && /==\s*["']|["']\s*==/.test(line)) {
      potentialErrors.push({ severity: 'warning', message: 'Comparing Java strings with == checks reference identity; use .equals().', line: lineNo });
    }
    if (language === 'python' && /except\s*:/.test(line)) {
      potentialErrors.push({ severity: 'info', message: 'Bare except clause catches system exits; prefer catching Exception.', line: lineNo });
    }
    if (/\bTODO\b|\bFIXME\b/.test(line)) {
      potentialErrors.push({ severity: 'info', message: 'Unresolved TODO/FIXME comment in source code.', line: lineNo });
    }
  });

  if (['java', 'c', 'cpp', 'csharp', 'go', 'rust', 'php'].includes(language) && braceBalance !== 0) {
    potentialErrors.push({
      severity: 'warning',
      message: `Unbalanced curly braces detected (net balance: ${braceBalance > 0 ? `+${braceBalance}` : braceBalance}).`,
    });
  }
  if (parenBalance !== 0) {
    potentialErrors.push({
      severity: 'info',
      message: `Possible unbalanced parentheses detected (net balance: ${parenBalance > 0 ? `+${parenBalance}` : parenBalance}).`,
    });
  }

  return {
    parserUsed: `${LANGUAGES[language].name} Structural Analyzer`,
    functions,
    variables,
    controlFlow: { conditionals, loops },
    ioBehavior: { inputs: [...new Set(inputs)].slice(0, 8), outputs: [...new Set(outputs)].slice(0, 8) },
    dependencies,
    potentialErrors,
    intermediateRepresentation: ir.slice(0, 30),
  };
}

function buildFlowchart(code: string, analysis: Omit<CodeAnalysis, 'flowchart'>): CodeAnalysis['flowchart'] {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  let seq = 1;
  const nextId = () => `n${seq++}`;

  const startId = nextId();
  nodes.push({
    id: startId,
    type: 'start',
    label: 'Start Program',
    detail: `Entry point (${LANGUAGES[analysis.language].name})`,
    line: 1,
    variables: [],
  });

  let prevId = startId;
  const lines = code.split(/\r?\n/);

  const funcSet = new Set(analysis.functions.map((f) => f.line));
  const condMap = new Map(analysis.controlFlow.conditionals.map((c) => [c.line, c]));
  const loopMap = new Map(analysis.controlFlow.loops.map((l) => [l.line, l]));
  const varMap = new Map<number, string[]>();
  for (const v of analysis.variables) {
    const arr = varMap.get(v.line) || [];
    arr.push(v.name);
    varMap.set(v.line, arr);
  }

  const MAX_NODES = 14;

  for (let i = 0; i < lines.length && nodes.length < MAX_NODES - 1; i++) {
    const lineNo = i + 1;
    const line = lines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('#include') || line.startsWith('import ') || line.startsWith('using ') || line === '{' || line === '}') {
      continue;
    }

    let node: FlowNode | null = null;

    if (funcSet.has(lineNo)) {
      const fn = analysis.functions.find((f) => f.line === lineNo)!;
      node = {
        id: nextId(),
        type: 'function',
        label: `Define ${fn.name}()`,
        detail: `Parameters: ${fn.params || 'none'}${fn.returnType ? ` | Returns: ${fn.returnType}` : ''}`,
        line: lineNo,
        variables: fn.params ? fn.params.split(',').map((s) => s.trim()).filter(Boolean) : [],
      };
    } else if (loopMap.has(lineNo)) {
      const lp = loopMap.get(lineNo)!;
      node = {
        id: nextId(),
        type: 'loop',
        label: `${lp.kind.toUpperCase()} Loop`,
        detail: lp.header,
        line: lineNo,
        variables: varMap.get(lineNo) || [],
      };
    } else if (condMap.has(lineNo)) {
      const cd = condMap.get(lineNo)!;
      node = {
        id: nextId(),
        type: 'condition',
        label: `Check Condition`,
        detail: `${cd.kind} (${cd.condition})`,
        line: lineNo,
        variables: varMap.get(lineNo) || [],
      };
    } else if (/return\b/.test(line) && !line.startsWith('return 0;')) {
      node = {
        id: nextId(),
        type: 'return',
        label: 'Return Value',
        detail: line.slice(0, 64),
        line: lineNo,
        variables: [],
      };
    } else if (/System\.out\.print|Console\.Write|cout\s*<<|printf\s*\(|fmt\.Print|println!\s*\(|console\.log|print\s*\(|echo\s+/.test(line)) {
      node = {
        id: nextId(),
        type: 'io',
        label: 'Write Output',
        detail: line.slice(0, 68),
        line: lineNo,
        variables: varMap.get(lineNo) || [],
      };
    } else if (/Scanner|Console\.ReadLine|cin\s*>>|scanf\s*\(|fmt\.Scan|input\s*\(|readFileSync/.test(line)) {
      node = {
        id: nextId(),
        type: 'io',
        label: 'Read Input',
        detail: line.slice(0, 68),
        line: lineNo,
        variables: varMap.get(lineNo) || [],
      };
    } else if (varMap.has(lineNo)) {
      const vars = varMap.get(lineNo)!;
      node = {
        id: nextId(),
        type: 'variable',
        label: `Assign ${vars.join(', ')}`,
        detail: line.slice(0, 68),
        line: lineNo,
        variables: vars,
      };
    }

    if (node) {
      nodes.push(node);
      edges.push({
        id: `e-${prevId}-${node.id}`,
        from: prevId,
        to: node.id,
        label: nodes[nodes.length - 2]?.type === 'condition' ? 'branch' : nodes[nodes.length - 2]?.type === 'loop' ? 'iterate' : undefined,
      });
      prevId = node.id;
    }
  }

  const endId = nextId();
  nodes.push({
    id: endId,
    type: 'end',
    label: 'End Program',
    detail: 'Execution completes',
    line: lines.length,
    variables: [],
  });
  edges.push({ id: `e-${prevId}-${endId}`, from: prevId, to: endId });

  return { nodes, edges };
}

export function analyzeCode(code: string, language: LanguageId): CodeAnalysis {
  const lines = code.split(/\r?\n/);
  const totalLines = lines.length;
  const commentLines = lines.filter((l) => {
    const t = l.trim();
    return t.startsWith('//') || t.startsWith('#') || t.startsWith('/*') || t.startsWith('*');
  }).length;
  const codeLines = lines.filter((l) => l.trim().length > 0).length - commentLines;

  const partial =
    language === 'javascript' || language === 'typescript'
      ? analyzeWithTypeScriptAST(code, language)
      : analyzeStructurally(code, language);

  const functions = partial.functions || [];
  const variables = partial.variables || [];
  const controlFlow = partial.controlFlow || { conditionals: [], loops: [] };
  const ioBehavior = partial.ioBehavior || { inputs: [], outputs: [] };
  const dependencies = partial.dependencies || [];
  const potentialErrors = partial.potentialErrors || [];
  const intermediateRepresentation = partial.intermediateRepresentation || [];

  const complexityEstimate =
    1 + controlFlow.conditionals.length + controlFlow.loops.length + Math.max(0, functions.length - 1);

  const langName = LANGUAGES[language].name;
  const parts: string[] = [];
  if (functions.length > 0) parts.push(`defines ${functions.length} function${functions.length > 1 ? 's' : ''} (${functions.slice(0, 3).map((f) => f.name).join(', ')})`);
  if (controlFlow.loops.length > 0) parts.push(`iterates using ${controlFlow.loops.length} loop${controlFlow.loops.length > 1 ? 's' : ''}`);
  if (controlFlow.conditionals.length > 0) parts.push(`branches across ${controlFlow.conditionals.length} conditional${controlFlow.conditionals.length > 1 ? 's' : ''}`);
  if (ioBehavior.inputs.length > 0) parts.push('reads external input');
  if (ioBehavior.outputs.length > 0) parts.push('produces standard output');

  const purpose =
    parts.length > 0
      ? `A ${langName} program that ${parts.join(', ')}.`
      : `A concise ${langName} snippet executing sequential statements.`;

  const overallLogic =
    `The program contains ${Math.max(codeLines, 0)} active lines of ${langName} code with an estimated cyclomatic complexity of ${complexityEstimate}. ` +
    (variables.length > 0 ? `It tracks ${variables.length} key variable${variables.length > 1 ? 's' : ''} (${variables.slice(0, 5).map((v) => v.name).join(', ')}). ` : '') +
    (dependencies.length > 0 ? `It relies on ${dependencies.length} import/dependency declaration${dependencies.length > 1 ? 's' : ''}.` : 'It uses only built-in language primitives with no external imports.');

  const base: Omit<CodeAnalysis, 'flowchart'> = {
    language,
    parserUsed: partial.parserUsed || `${langName} Analyzer`,
    purpose,
    overallLogic,
    functions,
    variables,
    controlFlow,
    ioBehavior,
    dependencies,
    potentialErrors,
    intermediateRepresentation,
    metrics: {
      totalLines,
      codeLines: Math.max(codeLines, 0),
      commentLines,
      complexityEstimate,
    },
  };

  return {
    ...base,
    flowchart: buildFlowchart(code, base),
  };
}
