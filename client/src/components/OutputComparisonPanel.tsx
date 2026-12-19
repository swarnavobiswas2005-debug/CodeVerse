import React from 'react';
import {
  Play,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import type { CompareResponse, ExecutionResult, HealthStatus, TestCaseItem } from '../types';

interface OutputComparisonPanelProps {
  testCases: TestCaseItem[];
  onChangeTestCases: (next: TestCaseItem[]) => void;
  onRunCompare: () => void;
  onRunSourceOnly: () => void;
  onRunTargetOnly: () => void;
  running: boolean;
  compareResult: CompareResponse | null;
  sourceRunOnly: ExecutionResult | null;
  targetRunOnly: ExecutionResult | null;
  health: HealthStatus | null;
}

export const OutputComparisonPanel: React.FC<OutputComparisonPanelProps> = ({
  testCases,
  onChangeTestCases,
  onRunCompare,
  onRunSourceOnly,
  onRunTargetOnly,
  running,
  compareResult,
  sourceRunOnly,
  targetRunOnly,
  health,
}) => {
  const addTestCase = () => {
    if (testCases.length >= 5) return;
    onChangeTestCases([
      ...testCases,
      { id: crypto.randomUUID(), label: `Case ${testCases.length + 1}`, stdin: '' },
    ]);
  };

  const updateCase = (id: string, patch: Partial<TestCaseItem>) => {
    onChangeTestCases(testCases.map((tc) => (tc.id === id ? { ...tc, ...patch } : tc)));
  };

  const removeCase = (id: string) => {
    if (testCases.length <= 1) return;
    onChangeTestCases(testCases.filter((tc) => tc.id !== id));
  };

  const sandboxReady = Boolean(health?.execution?.available);

  return (
    <div className="p-3.5 space-y-3 text-[12px]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onRunCompare}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[11.5px] ide-btn-primary disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
            Run & Compare
          </button>
          <button
            type="button"
            onClick={onRunSourceOnly}
            disabled={running}
            className="px-2.5 py-1 rounded-[4px] text-[11.5px] font-medium ide-btn-secondary disabled:opacity-50"
          >
            Run Source
          </button>
          <button
            type="button"
            onClick={onRunTargetOnly}
            disabled={running}
            className="px-2.5 py-1 rounded-[4px] text-[11.5px] font-medium ide-btn-secondary disabled:opacity-50"
          >
            Run Target
          </button>
        </div>

        <button
          type="button"
          onClick={addTestCase}
          disabled={testCases.length >= 5}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] font-mono text-[11px] text-[#666666] dark:text-[#929292] hover:text-[#FF7849] disabled:opacity-40 transition-colors"
        >
          <Plus className="w-3 h-3" />
          add stdin case
        </button>
      </div>

      {/* Sandbox Status */}
      {health && !sandboxReady && (
        <div className="rounded-[4px] border border-[#D8A35D]/35 bg-[#D8A35D]/[0.07] px-3 py-2 flex items-start gap-2.5 text-[11px]">
          <ShieldAlert className="w-3.5 h-3.5 text-[#D8A35D] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold text-[#8A6121] dark:text-[#D8A35D] mr-1.5">
              Sandbox not active:
            </span>
            <span className="text-[#666666] dark:text-[#BDBDBD]">
              CodeVerse refuses to execute untrusted code on the host server. Start Docker or configure{' '}
              <code className="font-mono text-[10.5px] text-[#141414] dark:text-[#F5F5F5]">PISTON_API_URL</code> /{' '}
              <code className="font-mono text-[10.5px] text-[#141414] dark:text-[#F5F5F5]">JUDGE0_API_URL</code> in{' '}
              <code className="font-mono text-[10.5px]">.env</code>.
            </span>
          </div>
        </div>
      )}

      {/* Test Cases */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {testCases.map((tc) => (
          <div
            key={tc.id}
            className="rounded-[4px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#141414] p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={tc.label}
                onChange={(e) => updateCase(tc.id, { label: e.target.value })}
                className="bg-transparent text-[11.5px] font-medium text-[#141414] dark:text-[#F5F5F5] outline-none flex-1"
                placeholder="Case label"
              />
              {testCases.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeCase(tc.id)}
                  className="text-[#929292] hover:text-[#E06C75]"
                  title="Remove"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
            <textarea
              rows={1}
              value={tc.stdin}
              onChange={(e) => updateCase(tc.id, { stdin: e.target.value })}
              placeholder="stdin (optional)"
              className="w-full rounded-[3px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#2A2A2A] px-2 py-1 font-mono text-[11px] text-[#141414] dark:text-[#E6E6E6] outline-none focus:border-[#FF7849] resize-none"
            />
          </div>
        ))}
      </div>

      {/* Single Run Output */}
      {(sourceRunOnly || targetRunOnly) && !compareResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {sourceRunOnly && <RunPane title="source" result={sourceRunOnly} />}
          {targetRunOnly && <RunPane title="target" result={targetRunOnly} />}
        </div>
      )}

      {/* Comparison Results */}
      {compareResult && (
        <div className="space-y-2.5">
          <div
            className={`rounded-[4px] px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-medium ${
              compareResult.verificationStatus === 'verified'
                ? 'border-[#5BB98C]/40 bg-[#5BB98C]/[0.08] text-[#246646] dark:text-[#7FD1A8]'
                : compareResult.verificationStatus === 'different'
                  ? 'border-[#E06C75]/40 bg-[#E06C75]/[0.08] text-[#8B2B33] dark:text-[#EC8F96]'
                  : 'border-[#D8A35D]/40 bg-[#D8A35D]/[0.08] text-[#8A6121] dark:text-[#D8A35D]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {compareResult.verificationStatus === 'verified' && <CheckCircle2 className="w-3.5 h-3.5" />}
              {compareResult.verificationStatus === 'different' && <XCircle className="w-3.5 h-3.5" />}
              {(compareResult.verificationStatus === 'failed' || compareResult.verificationStatus === 'unverified') && (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              {compareResult.verificationStatus === 'verified'
                ? 'VERIFIED — Equivalent output across all test cases'
                : compareResult.verificationStatus === 'different'
                  ? 'DIFFERENT OUTPUT — Behavioral mismatch detected'
                  : compareResult.sandboxUnavailable
                    ? 'UNVERIFIED — Execution sandbox unavailable'
                    : 'EXECUTION FAILED'}
            </span>
          </div>

          {compareResult.results.map((item, idx) => (
            <div
              key={idx}
              className="rounded-[4px] border border-[#E2E2E2] dark:border-[#303030] overflow-hidden"
            >
              <div className="px-3 py-1.5 bg-[#F4F4F4] dark:bg-[#161616] border-b border-[#E2E2E2] dark:border-[#262626] flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#141414] dark:text-[#F5F5F5]">{item.label}</span>
                <span
                  className={
                    item.comparison.verdict === 'equivalent' || item.comparison.verdict === 'equivalent_formatted'
                      ? 'text-[#5BB98C]'
                      : item.comparison.verdict === 'different'
                        ? 'text-[#E06C75]'
                        : 'text-[#D8A35D]'
                  }
                >
                  {item.comparison.verdict.replace('_', ' ')}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E2E2E2] dark:divide-[#262626]">
                <RunPane title="source" result={item.sourceRun} flat />
                <RunPane title="target" result={item.targetRun} flat />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const RunPane: React.FC<{ title: string; result: ExecutionResult; flat?: boolean }> = ({
  title,
  result,
  flat = false,
}) => (
  <div
    className={
      flat
        ? 'p-2.5 bg-white dark:bg-[#101010] space-y-1.5'
        : 'p-2.5 rounded-[4px] border border-[#E2E2E2] dark:border-[#303030] bg-white dark:bg-[#101010] space-y-1.5'
    }
  >
    <div className="flex items-center justify-between font-mono text-[10.5px]">
      <span className="uppercase text-[#777777] dark:text-[#929292]">{title}</span>
      <div className="flex items-center gap-2">
        {result.executionTimeMs !== null && (
          <span className="text-[#777777] dark:text-[#6E6E6E]">{result.executionTimeMs}ms</span>
        )}
        <span
          className={
            result.success
              ? 'text-[#5BB98C]'
              : result.status === 'sandbox_unavailable'
                ? 'text-[#D8A35D]'
                : 'text-[#E06C75]'
          }
        >
          {result.status.replace('_', ' ')}
        </span>
      </div>
    </div>
    {result.stdout ? (
      <pre className="font-mono text-[11px] text-[#141414] dark:text-[#F5F5F5] whitespace-pre-wrap max-h-28 overflow-y-auto">
        {result.stdout}
      </pre>
    ) : (
      <p className="font-mono text-[11px] text-[#888888] dark:text-[#6E6E6E]">
        {result.message || '(no stdout)'}
      </p>
    )}
    {result.stderr && (
      <pre className="p-2 rounded-[3px] bg-[#E06C75]/10 font-mono text-[11px] text-[#8B2B33] dark:text-[#EC8F96] whitespace-pre-wrap max-h-24 overflow-y-auto">
        {result.stderr}
      </pre>
    )}
  </div>
);
