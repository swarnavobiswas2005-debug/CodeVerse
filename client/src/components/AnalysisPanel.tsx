import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitFork,
  Info,
  Repeat,
} from 'lucide-react';
import { pickRandomJoke } from '../data/devJokes';
import type { CodeAnalysis, TranslateResponse, ValidationResult } from '../types';

interface AnalysisPanelProps {
  analysis: CodeAnalysis | null;
  translation: TranslateResponse | null;
  validation: ValidationResult | null;
  onJumpToLine?: (line: number) => void;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  analysis,
  translation,
  validation,
  onJumpToLine,
}) => {
  if (!analysis) {
    return (
      <div className="p-6 text-center text-[12px] text-[#666666] dark:text-[#929292] space-y-3">
        <div className="space-y-1.5">
          <p className="font-medium text-[#141414] dark:text-[#F5F5F5]">No analysis yet</p>
          <p className="leading-relaxed">
            Run <span className="font-mono text-[#FF7849]">Analyze</span> or <span className="font-mono text-[#FF7849]">Translate</span> to inspect program logic, functions, variables, control flow, and IR.
          </p>
        </div>
        <p className="pt-2 border-t border-[#EBEBEB] dark:border-[#242424] font-mono text-[10.5px] leading-relaxed text-[#888888] dark:text-[#666666]">
          <span className="text-[#FF7849]/80">// </span>
          {pickRandomJoke()}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-hidden divide-y divide-[#E2E2E2] dark:divide-[#262626] text-[12px]">
      {/* Translation Explanation */}
      {translation && (
        <div className="p-3.5 space-y-2.5 bg-[#FAFAFA] dark:bg-[#191919]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#FF7849] font-medium">
              Explanation
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-[3px] font-mono text-[10px] border ${
                translation.isDemo
                  ? 'border-[#D8A35D]/40 bg-[#D8A35D]/10 text-[#9B6E2A] dark:text-[#D8A35D]'
                  : 'border-[#5BB98C]/40 bg-[#5BB98C]/10 text-[#2E7553] dark:text-[#5BB98C]'
              }`}
            >
              {translation.isDemo
                ? 'DEMO SAMPLE'
                : `${translation.provider}${translation.model ? ` · ${translation.model}` : ''}`}
            </span>
          </div>

          <p className="text-[#222222] dark:text-[#E6E6E6] leading-relaxed">{translation.explanation}</p>

          {translation.keyChanges.length > 0 && (
            <ul className="space-y-1 pt-0.5">
              {translation.keyChanges.map((change, i) => (
                <li key={i} className="flex items-start gap-2 text-[#555555] dark:text-[#929292]">
                  <span className="text-[#FF7849] font-mono shrink-0">›</span>
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          )}

          {(translation.complexityNotes || translation.behaviorNotes) && (
            <div className="space-y-2 pt-2 border-t border-[#E2E2E2] dark:border-[#262626]">
              {translation.complexityNotes && (
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">
                    Complexity
                  </span>
                  <p className="text-[#333333] dark:text-[#CFCFCF] mt-0.5">{translation.complexityNotes}</p>
                </div>
              )}
              {translation.behaviorNotes && (
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">
                    Behavior Notes
                  </span>
                  <p className="text-[#333333] dark:text-[#CFCFCF] mt-0.5">{translation.behaviorNotes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Purpose & Logic */}
      <div className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
            Purpose & Logic
          </span>
          <span className="font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E] truncate">
            {analysis.parserUsed}
          </span>
        </div>
        <p className="text-[#141414] dark:text-[#F5F5F5] leading-relaxed">{analysis.purpose}</p>
        <p className="text-[#555555] dark:text-[#929292] leading-relaxed">{analysis.overallLogic}</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-4 divide-x divide-[#E2E2E2] dark:divide-[#262626] bg-[#FAFAFA] dark:bg-[#141414]">
        <div className="p-2.5">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">Lines</div>
          <div className="font-mono text-[14px] font-semibold text-[#141414] dark:text-[#F5F5F5] mt-0.5">
            {analysis.metrics.codeLines}
          </div>
        </div>
        <div className="p-2.5">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">Cx</div>
          <div className="font-mono text-[14px] font-semibold text-[#141414] dark:text-[#F5F5F5] mt-0.5">
            {analysis.metrics.complexityEstimate}
          </div>
        </div>
        <div className="p-2.5">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">Funcs</div>
          <div className="font-mono text-[14px] font-semibold text-[#141414] dark:text-[#F5F5F5] mt-0.5">
            {analysis.functions.length}
          </div>
        </div>
        <div className="p-2.5">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[#777777] dark:text-[#6E6E6E]">Vars</div>
          <div className="font-mono text-[14px] font-semibold text-[#141414] dark:text-[#F5F5F5] mt-0.5">
            {analysis.variables.length}
          </div>
        </div>
      </div>

      {/* Functions */}
      <div className="p-3.5 space-y-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          Functions ({analysis.functions.length})
        </span>
        {analysis.functions.length === 0 ? (
          <p className="text-[#777777] dark:text-[#6E6E6E]">Top-level sequential script.</p>
        ) : (
          <ul className="space-y-1">
            {analysis.functions.map((fn, i) => (
              <li key={i} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => onJumpToLine?.(fn.line)}
                  className="text-left truncate text-[#141414] dark:text-[#E6E6E6] hover:text-[#FF7849] transition-colors"
                >
                  {fn.name}({fn.params})
                </button>
                <span className="text-[10px] text-[#777777] dark:text-[#6E6E6E] shrink-0">:{fn.line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Variables */}
      <div className="p-3.5 space-y-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          Variables ({analysis.variables.length})
        </span>
        {analysis.variables.length === 0 ? (
          <p className="text-[#777777] dark:text-[#6E6E6E]">No explicit variable declarations.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {analysis.variables.slice(0, 14).map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onJumpToLine?.(v.line)}
                className="px-1.5 py-0.5 rounded-[3px] bg-[#F4F4F4] dark:bg-[#1B1B1B] border border-[#DCDCDC] dark:border-[#303030] font-mono text-[11px] text-[#141414] dark:text-[#E6E6E6] hover:border-[#FF7849]"
              >
                {v.name}
                {v.type ? <span className="text-[#777777] dark:text-[#6E6E6E]">:{v.type}</span> : null}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Control Flow */}
      <div className="p-3.5 space-y-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          Control Flow
        </span>
        {analysis.controlFlow.conditionals.length === 0 && analysis.controlFlow.loops.length === 0 ? (
          <p className="text-[#777777] dark:text-[#6E6E6E]">Sequential (no branches or loops).</p>
        ) : (
          <ul className="space-y-1">
            {analysis.controlFlow.conditionals.slice(0, 4).map((c, i) => (
              <li key={`c-${i}`} className="flex items-center gap-2 font-mono text-[11px]">
                <GitFork className="w-3 h-3 text-[#D8A35D] shrink-0" />
                <button type="button" onClick={() => onJumpToLine?.(c.line)} className="truncate hover:text-[#FF7849]">
                  {c.kind} ({c.condition})
                </button>
                <span className="ml-auto text-[10px] text-[#6E6E6E]">:{c.line}</span>
              </li>
            ))}
            {analysis.controlFlow.loops.slice(0, 4).map((l, i) => (
              <li key={`l-${i}`} className="flex items-center gap-2 font-mono text-[11px]">
                <Repeat className="w-3 h-3 text-[#FF7849] shrink-0" />
                <button type="button" onClick={() => onJumpToLine?.(l.line)} className="truncate hover:text-[#FF7849]">
                  {l.kind}: {l.header}
                </button>
                <span className="ml-auto text-[10px] text-[#6E6E6E]">:{l.line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* I/O & Dependencies */}
      <div className="p-3.5 space-y-2.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          I/O & Dependencies
        </span>
        <div className="space-y-1 text-[11.5px] text-[#555555] dark:text-[#929292]">
          <p>
            <span className="text-[#141414] dark:text-[#E6E6E6] font-medium">Inputs:</span>{' '}
            {analysis.ioBehavior.inputs.length > 0 ? analysis.ioBehavior.inputs.join('; ') : 'None (constants)'}
          </p>
          <p>
            <span className="text-[#141414] dark:text-[#E6E6E6] font-medium">Outputs:</span>{' '}
            {analysis.ioBehavior.outputs.length > 0 ? `${analysis.ioBehavior.outputs.length} stdout call(s)` : 'None'}
          </p>
          <p>
            <span className="text-[#141414] dark:text-[#E6E6E6] font-medium">Imports:</span>{' '}
            {analysis.dependencies.length > 0 ? analysis.dependencies.join(', ') : 'None'}
          </p>
        </div>
      </div>

      {/* Validation & Warnings */}
      <div className="p-3.5 space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          {validation?.valid === false || analysis.potentialErrors.some((e) => e.severity === 'warning') ? (
            <AlertTriangle className="w-3 h-3 text-[#D8A35D]" />
          ) : (
            <CheckCircle2 className="w-3 h-3 text-[#5BB98C]" />
          )}
          Validation & Diagnostics
        </div>
        <div className="space-y-1 text-[11.5px]">
          {validation && (
            <p className={validation.valid ? 'text-[#2E7553] dark:text-[#5BB98C]' : 'text-[#E06C75]'}>
              {validation.valid
                ? `Passed: ${validation.checksPerformed.join(', ')}`
                : `Errors: ${validation.errors.join('; ')}`}
            </p>
          )}
          {analysis.potentialErrors.length === 0 ? (
            <p className="text-[#777777] dark:text-[#6E6E6E]">No static warnings found.</p>
          ) : (
            analysis.potentialErrors.map((err, i) => (
              <div key={i} className="flex items-start gap-1.5 text-[#9B6E2A] dark:text-[#D8A35D]">
                {err.severity === 'warning' ? (
                  <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                ) : (
                  <Info className="w-3 h-3 mt-0.5 shrink-0" />
                )}
                <span>
                  {err.line ? <span className="font-mono">L{err.line}: </span> : null}
                  {err.message}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Intermediate Representation */}
      {analysis.intermediateRepresentation.length > 0 && (
        <div className="p-3.5 space-y-2 min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
            Intermediate Representation
          </span>
          <pre className="w-full max-w-full p-2.5 rounded-[4px] bg-[#FAFAFA] dark:bg-[#101010] border border-[#E2E2E2] dark:border-[#262626] font-mono text-[10.5px] leading-[18px] text-[#333333] dark:text-[#BDBDBD] overflow-x-auto whitespace-pre max-h-44">
            {analysis.intermediateRepresentation
              .map((l, i) => `${String(i + 1).padStart(2, '0')}  ${l}`)
              .join('\n')}
          </pre>
        </div>
      )}
    </div>
  );
};
