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

export interface LanguageDefinition {
  id: LanguageId;
  name: string;
  shortName: string;
  extension: string;
  monacoId: string;
  color: string;
  defaultFileName: string;
  isCompiled: boolean;
}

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

export interface DetectionResult {
  language: LanguageId;
  confidence: number;
  signals: string[];
  candidates: Array<{ language: LanguageId; score: number }>;
}

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
  checksPerformed: string[];
}

export interface TestCaseItem {
  id: string;
  label: string;
  stdin: string;
  expectedOutput?: string;
}

export interface TranslateResponse {
  id?: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  detection: DetectionResult | null;
  mode: TranslationMode;
  translatedCode: string;
  explanation: string;
  keyChanges: string[];
  complexityNotes: string;
  behaviorNotes: string;
  suggestedTests: Array<{ label: string; stdin: string; expectedOutput?: string }>;
  analysis: CodeAnalysis;
  validation: ValidationResult;
  provider: string;
  model: string | null;
  isDemo: boolean;
  verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
  pipelineSteps: string[];
}

export interface ExecutionResult {
  success: boolean;
  status: 'ok' | 'compile_error' | 'runtime_error' | 'timeout' | 'sandbox_unavailable' | 'error';
  backend: 'docker' | 'piston' | 'judge0' | 'unavailable';
  stdout: string;
  stderr: string;
  compileOutput?: string;
  exitCode: number | null;
  executionTimeMs: number | null;
  message?: string;
}

export interface DiffLine {
  lineNumber: number;
  sourceLine: string;
  targetLine: string;
  status: 'match' | 'whitespace_diff' | 'mismatch';
}

export interface ComparisonResult {
  verdict: 'equivalent' | 'equivalent_formatted' | 'different' | 'failed';
  summary: string;
  matchType: string;
  sourceOutput: string;
  targetOutput: string;
  diff: DiffLine[];
}

export interface CompareTestCaseResult {
  label: string;
  stdin: string;
  expectedOutput?: string;
  sourceRun: ExecutionResult;
  targetRun: ExecutionResult;
  comparison: ComparisonResult;
}

export interface CompareResponse {
  verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
  sandboxUnavailable: boolean;
  sandboxMessage: string | null;
  results: CompareTestCaseResult[];
}

export interface HealthStatus {
  status: string;
  ai: {
    configured: boolean;
    provider: string;
    model: string | null;
  };
  execution: {
    available: boolean;
    backend: string;
    reason: string | null;
  };
  storage: {
    backend: string;
  };
}

export interface DemoSample {
  id: string;
  title: string;
  description: string;
  category: string;
  defaultSource: LanguageId;
  defaultTarget: LanguageId;
  expectedOutput: string;
  testCases: Array<{ label: string; stdin: string; expectedOutput: string }>;
  implementations: Record<LanguageId, string>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  themePreference: 'dark' | 'light';
  defaultSourceLang: string;
  defaultTargetLang: string;
  createdAt: string;
}

export interface TranslationRecord {
  id: string;
  userId: string;
  title: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  sourceCode: string;
  translatedCode: string;
  mode: TranslationMode;
  provider: string;
  isDemo: boolean;
  verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
  explanation: string;
  tags: string[];
  sourceOutput?: string;
  targetOutput?: string;
  saved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TranslationStats {
  totalTranslations: number;
  verifiedTranslations: number;
  savedProjects: number;
  languagePairs: Array<{ pair: string; count: number }>;
  languageUsage: Array<{ language: string; count: number }>;
}
