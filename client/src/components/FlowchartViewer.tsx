import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, ArrowDown } from 'lucide-react';
import type { CodeAnalysis, FlowNode } from '../types';

interface FlowchartViewerProps {
  analysis: CodeAnalysis | null;
  onSelectLine?: (line: number) => void;
}

const NODE_TAG: Record<FlowNode['type'], { label: string; color: string }> = {
  start: { label: 'START', color: 'text-[#5BB98C] border-[#5BB98C]/40' },
  end: { label: 'END', color: 'text-[#929292] border-[#303030]' },
  function: { label: 'FUNC', color: 'text-[#E6E6E6] border-[#555555]' },
  variable: { label: 'VAR', color: 'text-[#FF7849] border-[#FF7849]/40' },
  condition: { label: 'COND', color: 'text-[#D8A35D] border-[#D8A35D]/40' },
  loop: { label: 'LOOP', color: 'text-[#FF7849] border-[#FF7849]/40' },
  io: { label: 'I/O', color: 'text-[#5BB98C] border-[#5BB98C]/40' },
  return: { label: 'RET', color: 'text-[#D8A35D] border-[#D8A35D]/40' },
  process: { label: 'OP', color: 'text-[#929292] border-[#303030]' },
  call: { label: 'CALL', color: 'text-[#E6E6E6] border-[#555555]' },
};

export const FlowchartViewer: React.FC<FlowchartViewerProps> = ({ analysis, onSelectLine }) => {
  const nodes = analysis?.flowchart.nodes || [];
  const edges = analysis?.flowchart.edges || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setPlaying(false);
  }, [analysis]);

  useEffect(() => {
    if (!playing || nodes.length === 0) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= nodes.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 850);
    return () => clearInterval(timer);
  }, [playing, nodes.length]);

  if (!analysis || nodes.length === 0) {
    return (
      <div className="p-6 text-center text-[12px] text-[#666666] dark:text-[#929292] space-y-2">
        <p className="font-medium text-[#141414] dark:text-[#F5F5F5]">No execution flow</p>
        <p className="leading-relaxed">
          Run <span className="font-mono text-[#FF7849]">Analyze</span> or <span className="font-mono text-[#FF7849]">Translate</span> to generate the step-through control flow graph.
        </p>
      </div>
    );
  }

  const activeNode = nodes[activeIndex] || nodes[0];

  return (
    <div className="flex flex-col divide-y divide-[#E2E2E2] dark:divide-[#262626] text-[12px]">
      {/* Controls */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#FAFAFA] dark:bg-[#141414]">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777777] dark:text-[#929292]">
          Step {activeIndex + 1} / {nodes.length}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (activeIndex >= nodes.length - 1) setActiveIndex(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] font-mono text-[11px] ide-btn-secondary"
          >
            {playing ? <Pause className="w-3 h-3 text-[#FF7849]" /> : <Play className="w-3 h-3 text-[#FF7849]" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveIndex(0);
            }}
            title="Reset"
            className="p-1 rounded-[4px] ide-btn-secondary text-[#666666] dark:text-[#929292]"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Selected Step Details */}
      <div className="p-3.5 space-y-2 bg-[#FFFFFF] dark:bg-[#191919]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#141414] dark:text-[#F5F5F5] truncate">{activeNode.label}</span>
          <button
            type="button"
            onClick={() => onSelectLine?.(activeNode.line)}
            className="font-mono text-[10px] text-[#FF7849] hover:underline shrink-0"
          >
            line {activeNode.line}
          </button>
        </div>
        <pre className="p-2 rounded-[4px] bg-[#FAFAFA] dark:bg-[#101010] border border-[#E2E2E2] dark:border-[#262626] font-mono text-[11px] text-[#222222] dark:text-[#E6E6E6] whitespace-pre-wrap break-all">
          {activeNode.detail}
        </pre>
        {activeNode.variables.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {activeNode.variables.map((v, i) => (
              <span
                key={i}
                className="px-1.5 py-0.5 rounded-[3px] border border-[#DCDCDC] dark:border-[#303030] font-mono text-[10px] text-[#555555] dark:text-[#BDBDBD]"
              >
                {v}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Graph List */}
      <div className="p-3.5 flex flex-col items-center">
        {nodes.map((node, idx) => {
          const tag = NODE_TAG[node.type] || NODE_TAG.process;
          const isActive = idx === activeIndex;
          const edge = edges.find((e) => e.from === node.id);

          return (
            <React.Fragment key={node.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setPlaying(false);
                  if (node.line > 0) onSelectLine?.(node.line);
                }}
                className={`w-full px-2.5 py-2 rounded-[4px] border text-left transition-colors ${
                  isActive
                    ? 'border-[#FF7849] bg-[#FF7849]/[0.07]'
                    : 'border-[#E2E2E2] dark:border-[#2A2A2A] bg-[#FAFAFA] dark:bg-[#161616] hover:border-[#BDBDBD] dark:hover:border-[#404040]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`px-1 py-0.5 rounded-[2px] border font-mono text-[9px] leading-none shrink-0 ${tag.color}`}>
                      {tag.label}
                    </span>
                    <span className="text-[12px] font-medium text-[#141414] dark:text-[#F5F5F5] truncate">
                      {node.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E] shrink-0">
                    :{node.line}
                  </span>
                </div>
                <p className="mt-1 pl-1 font-mono text-[10.5px] text-[#666666] dark:text-[#8A8A8A] truncate">
                  {node.detail}
                </p>
              </button>

              {idx < nodes.length - 1 && (
                <div className="flex flex-col items-center py-0.5 text-[#929292] dark:text-[#444444]">
                  <div className="w-px h-2 bg-current" />
                  {edge?.label && (
                    <span className="font-mono text-[8.5px] uppercase tracking-wider text-[#FF7849]">
                      {edge.label}
                    </span>
                  )}
                  <ArrowDown className="w-2.5 h-2.5" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
