import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ArchExample {
  id: string;
  label: string;
  srcTag: string;
  tgtTag: string;
  astNodes: Array<{ depth: number; kind: string; text: string }>;
  irOps: string[];
  digest: string;
  metrics: Array<{ label: string; value: string; pct: number }>;
}

const ARCH_EXAMPLES: ArchExample[] = [
  {
    id: 'java-py',
    label: 'Java → Python',
    srcTag: 'Main.java',
    tgtTag: 'main.py',
    astNodes: [
      { depth: 0, kind: 'ClassDecl', text: 'Main' },
      { depth: 1, kind: 'MethodDecl', text: 'main(String[] args)' },
      { depth: 2, kind: 'VarDecl', text: 'int a = 10' },
      { depth: 2, kind: 'VarDecl', text: 'int b = 20' },
      { depth: 2, kind: 'CallExpr', text: 'System.out.println(a + b)' },
    ],
    irOps: [
      '0x00  FUNC    entry.main()',
      '0x01  CONST   %r0 <- i32(10)',
      '0x02  CONST   %r1 <- i32(20)',
      '0x03  ADD     %r2 <- %r0, %r1',
      '0x04  STDOUT  emit(%r2)',
      '0x05  RET     exit(0)',
    ],
    digest: 'sha256:9f86d081884c...7a0a',
    metrics: [
      { label: 'Token Compression', value: '-61%', pct: 61 },
      { label: 'Semantic Parity', value: '100%', pct: 100 },
      { label: 'AST Node Match', value: '5 / 5', pct: 100 },
    ],
  },
  {
    id: 'ts-rs',
    label: 'TS → Rust',
    srcTag: 'twoSum.ts',
    tgtTag: 'main.rs',
    astNodes: [
      { depth: 0, kind: 'FuncDecl', text: 'twoSum(nums, target)' },
      { depth: 1, kind: 'NewExpr', text: 'Map<number, number>' },
      { depth: 1, kind: 'ForLoop', text: 'i = 0 .. nums.length' },
      { depth: 2, kind: 'IfStmt', text: 'seen.has(target - n)' },
      { depth: 3, kind: 'ReturnStmt', text: '[idx, i]' },
    ],
    irOps: [
      '0x00  ALLOC   %map <- hashmap()',
      '0x01  LOOP    %i in 0..len(nums)',
      '0x02  SUB     %comp <- %target - %n',
      '0x03  BR_IF   contains(%map, %comp)',
      '0x04  STORE   %map[%n] <- %i',
      '0x05  RET     Option<(usize,usize)>',
    ],
    digest: 'sha256:4b227777d4dd...f1c2',
    metrics: [
      { label: 'Memory Safety', value: 'Owned', pct: 96 },
      { label: 'Time Complexity', value: 'O(n)', pct: 88 },
      { label: 'AST Node Match', value: '5 / 5', pct: 100 },
    ],
  },
  {
    id: 'py-go',
    label: 'Python → Go',
    srcTag: 'fib.py',
    tgtTag: 'main.go',
    astNodes: [
      { depth: 0, kind: 'FuncDef', text: 'fibonacci(n)' },
      { depth: 1, kind: 'Assign', text: 'a, b = 0, 1' },
      { depth: 1, kind: 'ForLoop', text: '_ in range(n)' },
      { depth: 2, kind: 'CallExpr', text: 'result.append(str(a))' },
      { depth: 1, kind: 'Return', text: '" ".join(result)' },
    ],
    irOps: [
      '0x00  ALLOC   %buf <- slice(cap=n)',
      '0x01  MOV     %a=0, %b=1',
      '0x02  LOOP    %i in 0..n',
      '0x03  APPEND  %buf, itoa(%a)',
      '0x04  SWAP    %a,%b <- %b,%a+%b',
      '0x05  STDOUT  join(%buf, " ")',
    ],
    digest: 'sha256:ef2d127de37b...e94b',
    metrics: [
      { label: 'Zero-Copy Cap', value: 'Pre-alloc', pct: 92 },
      { label: 'Semantic Parity', value: '100%', pct: 100 },
      { label: 'AST Node Match', value: '5 / 5', pct: 100 },
    ],
  },
];

export const ArchitectureSection: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const [pulseNode, setPulseNode] = useState(0);
  const ex = ARCH_EXAMPLES[idx];

  useEffect(() => {
    const id = setInterval(() => {
      setPulseNode((p) => (p + 1) % 6);
    }, 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="border-b border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#0F0F0F]">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] tracking-[0.04em] text-[#FF7849]">
              architecture
            </span>
            <h2 className="text-2xl font-semibold tracking-[-0.025em]">
              Live AST → IR → Verification Inspector
            </h2>
          </div>

          <div className="inline-flex rounded-[4px] border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#161616] overflow-hidden">
            {ARCH_EXAMPLES.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIdx(i)}
                className={`relative px-3 py-1.5 font-mono text-[11px] transition-colors ${
                  i > 0 ? 'border-l border-[#DCDCDC] dark:border-[#303030]' : ''
                } ${
                  i === idx
                    ? 'text-[#141414] dark:text-[#F5F5F5]'
                    : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {i === idx && (
                  <motion.span
                    layoutId="arch-switcher"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute inset-0 bg-[#EAEAEA] dark:bg-[#242424]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3-Column Technical Architecture Diagram */}
        <div className="grid grid-cols-1 lg:grid-cols-3 border border-[#DCDCDC] dark:border-[#2B2B2B] rounded-[6px] bg-white dark:bg-[#121212] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E2E2] dark:divide-[#242424] overflow-hidden">

          {/* Column 1: AST Tree */}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#FF7849] uppercase tracking-wider">01 · AST Nodes</span>
              <span className="text-[#777777] dark:text-[#6E6E6E]">{ex.srcTag}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={`ast-${ex.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="space-y-1.5 font-mono text-[11px]"
              >
                {ex.astNodes.map((n, i) => {
                  const active = pulseNode % ex.astNodes.length === i;
                  return (
                    <div
                      key={i}
                      style={{ paddingLeft: `${8 + n.depth * 14}px` }}
                      className={`py-1.5 pr-2 rounded-[3px] border transition-colors ${
                        active
                          ? 'border-[#FF7849]/50 bg-[#FF7849]/[0.08] text-[#141414] dark:text-[#F5F5F5]'
                          : 'border-transparent bg-[#F6F6F6] dark:bg-[#171717] text-[#555555] dark:text-[#929292]'
                      }`}
                    >
                      <span className="text-[#FF7849] mr-1.5">{n.kind}</span>
                      <span className="text-[#141414] dark:text-[#DFDFDF]">{n.text}</span>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Column 2: Intermediate Representation */}
          <div className="p-5 space-y-3 bg-[#FAFAFA] dark:bg-[#101010]">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#FF7849] uppercase tracking-wider">02 · Lowered IR</span>
              <span className="text-[#777777] dark:text-[#6E6E6E]">bytecode</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={`ir-${ex.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-1 font-mono text-[11px]"
              >
                {ex.irOps.map((op, i) => {
                  const active = pulseNode === i;
                  return (
                    <div
                      key={i}
                      className={`px-2 py-1 rounded-[2px] flex items-center gap-2 transition-colors ${
                        active
                          ? 'bg-[#FF7849]/15 text-[#141414] dark:text-[#FFFFFF]'
                          : 'text-[#555555] dark:text-[#9E9E9E]'
                      }`}
                    >
                      <span
                        className={`w-1 h-1 rounded-full shrink-0 ${
                          active ? 'bg-[#FF7849]' : 'bg-[#444444]'
                        }`}
                      />
                      <span className="truncate">{op}</span>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Column 3: Verification Matrix */}
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#5BB98C] uppercase tracking-wider">03 · Equivalence</span>
              <span className="text-[#777777] dark:text-[#6E6E6E]">{ex.tgtTag}</span>
            </div>

            <div className="space-y-3">
              {ex.metrics.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#666666] dark:text-[#929292]">{m.label}</span>
                    <span className="text-[#141414] dark:text-[#F5F5F5]">{m.value}</span>
                  </div>
                  <div className="h-[3px] bg-[#E6E6E6] dark:bg-[#242424] overflow-hidden">
                    <motion.div
                      key={`${ex.id}-${m.label}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${m.pct}%` }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-[#FF7849]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#E2E2E2] dark:border-[#242424] font-mono text-[10.5px] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[#777777] dark:text-[#6E6E6E]">output_hash</span>
                <span className="text-[#5BB98C]">MATCH</span>
              </div>
              <p className="text-[#666666] dark:text-[#8A8A8A] truncate">{ex.digest}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
