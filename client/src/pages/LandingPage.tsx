import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, ChevronDown, Terminal, RotateCw } from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SpotlightCard } from '../components/SpotlightCard';
import { SignalCanvas } from '../components/SignalCanvas';
import { TelemetryBar } from '../components/TelemetryBar';
import { ScrambleText } from '../components/ScrambleText';
import { ArchitectureSection } from '../components/ArchitectureSection';

const EASE = [0.22, 1, 0.36, 1] as const;

const PREVIEW_EXAMPLES = [
  {
    id: 'java-py',
    label: 'Java → Python',
    sourceFile: 'Main.java',
    targetFile: 'main.py',
    mode: 'Native',
    sourceLines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int a = 10;',
      '        int b = 20;',
      '        System.out.println(a + b);',
      '    }',
      '}',
    ],
    targetLines: [
      'a = 10',
      'b = 20',
      'print(a + b)',
    ],
    stdout: '30',
    analysis: '1 entry · 2 vars · sequential · O(1)',
  },
  {
    id: 'ts-rs',
    label: 'TypeScript → Rust',
    sourceFile: 'twoSum.ts',
    targetFile: 'main.rs',
    mode: 'Logic Preservation',
    sourceLines: [
      'function twoSum(nums: number[], target: number) {',
      '  const seen = new Map<number, number>();',
      '  for (let i = 0; i < nums.length; i++) {',
      '    const comp = target - nums[i];',
      '    if (seen.has(comp)) return [seen.get(comp), i];',
      '    seen.set(nums[i], i);',
      '  }',
      '  return [];',
      '}',
      'console.log(twoSum([2, 7, 11, 15], 9));',
    ],
    targetLines: [
      'use std::collections::HashMap;',
      '',
      'fn two_sum(nums: &[i32], target: i32) -> Option<(usize, usize)> {',
      '    let mut seen = HashMap::new();',
      '    for (i, &num) in nums.iter().enumerate() {',
      '        let comp = target - num;',
      '        if let Some(&idx) = seen.get(&comp) {',
      '            return Some((idx, i));',
      '        }',
      '        seen.insert(num, i);',
      '    }',
      '    None',
      '}',
    ],
    stdout: 'Indices: 0, 1',
    analysis: '1 fn · 1 loop · 1 branch · HashMap O(n)',
  },
  {
    id: 'py-go',
    label: 'Python → Go',
    sourceFile: 'fib.py',
    targetFile: 'main.go',
    mode: 'Optimized',
    sourceLines: [
      'def fibonacci(n):',
      '    a, b = 0, 1',
      '    out = []',
      '    for _ in range(n):',
      '        out.append(str(a))',
      '        a, b = b, a + b',
      '    return " ".join(out)',
      '',
      'print(fibonacci(10))',
    ],
    targetLines: [
      'package main',
      '',
      'import ("fmt"; "strconv"; "strings")',
      '',
      'func main() {',
      '    n, a, b := 10, 0, 1',
      '    parts := make([]string, 0, n)',
      '    for i := 0; i < n; i++ {',
      '        parts = append(parts, strconv.Itoa(a))',
      '        a, b = b, a+b',
      '    }',
      '    fmt.Println(strings.Join(parts, " "))',
      '}',
    ],
    stdout: '0 1 1 2 3 5 8 13 21 34',
    analysis: '1 fn · 1 loop · pre-allocated slice · O(n)',
  },
];

const CAPABILITIES = [
  {
    index: '01',
    title: 'Static analysis first',
    desc: 'JS and TS go through the real TypeScript compiler AST. The other eight languages use a structural analyzer to pull out functions, loops, branches, imports, and I/O before calling the model.',
  },
  {
    index: '02',
    title: 'Three output modes',
    desc: 'Logic keeps the original algorithm close to the source. Native rewrites it the way people write that language. Optimized trims allocations or redundant passes without changing stdout.',
  },
  {
    index: '03',
    title: 'No host execution',
    desc: 'Submitted code never touches the Express process. Runs go into ephemeral Docker containers (--network=none, memory/CPU/PID limits) or an external Piston/Judge0 instance.',
  },
  {
    index: '04',
    title: 'Real stdout diffing',
    desc: 'Pass the same stdin test cases into both binaries. The comparator flags exact matches, CRLF/whitespace-only diffs, float tolerance, JSON equality, or real behavioral drift.',
  },
  {
    index: '05',
    title: 'Step-through control flow',
    desc: 'Click any node in the flow graph (functions, branches, loops, I/O) to jump straight to that line inside the source Monaco editor.',
  },
  {
    index: '06',
    title: 'Export real files',
    desc: 'Edit filenames before saving with auto-locked extensions (.py, .java, .cpp, .rs, etc.). Download the target file, the source file, both separately, or a single UTF-8 .zip.',
  },
];

const PIPELINE = [
  { step: '01', name: 'Detect', detail: 'Weighted token/signature scoring picks the source language and shows match confidence.' },
  { step: '02', name: 'Parse & IR', detail: 'Extracts functions, vars, branches, loops, I/O, warnings, and a flat IR trace.' },
  { step: '03', name: 'Translate', detail: 'Sends source + IR to your configured LLM, strips fences, runs syntax/brace checks.' },
  { step: '04', name: 'Run & Diff', detail: 'Executes source and target side by side in a sandbox and checks if stdout matches.' },
];

const FAQS = [
  {
    q: 'Why not just regex-replace syntax?',
    a: 'Line-by-line regex breaks as soon as scoping, types, collections, or I/O differ (Java Scanner vs Python input(), Go slices vs TS arrays). CodeVerse parses structure and builds an IR summary first so the translation targets behavior, not tokens.',
  },
  {
    q: 'How does it avoid executing malicious code?',
    a: 'It refuses to run untrusted code on the main server. Execution only happens inside Docker (--network=none, read-only rootfs, CPU/RAM/PID caps, timeout) or a configured Piston/Judge0 API. No sandbox configured means execution returns unavailable.',
  },
  {
    q: 'What if no LLM API key is set?',
    a: 'You get an honest 503 error instead of fake output. Demo Mode is opt-in and clearly tagged; it serves built-in reference samples while static analysis and flowcharting still run live on whatever you paste.',
  },
  {
    q: 'When does a translation get marked Verified?',
    a: 'Only after both source and translated programs compile/run cleanly inside a sandbox and return matching stdout across your stdin cases. Never before.',
  },
];

/** Minimal syntax highlighter matching the Obsidian Dark / #FF7849 editor palette */
function highlightCodeLine(line: string): React.ReactNode {
  const keywords =
    /\b(public|class|static|void|int|def|for|in|return|if|let|const|function|use|fn|mut|Some|None|package|import|func|var|new|println)\b/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = keywords.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    parts.push(
      <span key={match.index} className="text-[#C84B1E] dark:text-[#FF8C61]">
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts.length > 0 ? parts : ' ';
}

export const LandingPage: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [replaySeed, setReplaySeed] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);
  const [hoverPreview, setHoverPreview] = useState(false);

  const [activePipe, setActivePipe] = useState(0);
  const [pipePaused, setPipePaused] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { scrollYProgress } = useScroll();
  const scrollScale = useSpring(scrollYProgress, { stiffness: 300, damping: 32, restDelta: 0.001 });

  const preview = PREVIEW_EXAMPLES[activeIdx];
  const isStreaming = visibleLines < preview.targetLines.length;

  // Stream target lines smoothly on mount, tab change, or replay click
  useEffect(() => {
    setVisibleLines(0);
    const total = PREVIEW_EXAMPLES[activeIdx].targetLines.length;
    let current = 0;
    const interval = setInterval(() => {
      current += 1;
      setVisibleLines(current);
      if (current >= total) clearInterval(interval);
    }, 105);
    return () => clearInterval(interval);
  }, [activeIdx, replaySeed]);

  // Subtle auto-cycle preview tabs when user isn't hovering
  useEffect(() => {
    if (hoverPreview) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % PREVIEW_EXAMPLES.length);
    }, 7800);
    return () => clearInterval(timer);
  }, [hoverPreview]);

  // Subtle animated pipeline step traversal
  useEffect(() => {
    if (pipePaused) return;
    const timer = setInterval(() => {
      setActivePipe((prev) => (prev + 1) % PIPELINE.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [pipePaused]);

  const marqueeItems = [...LANGUAGES, ...LANGUAGES];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
      <Navbar />

      {/* Scroll Progress Telemetry Rail */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollScale, originX: 0 }}
        className="sticky top-12 z-40 h-[2px] w-full bg-[#FF7849] pointer-events-none"
      />

      <TelemetryBar />

      <main className="flex-1">
        {/* Hero with Animated Orthographic Circuit Grid Canvas */}
        <section className="relative overflow-hidden border-b border-[#E2E2E2] dark:border-[#242424]">
          <SignalCanvas />
          {/* Subtle vignette fade so foreground typography stays razor sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#FAFAFA]/40 to-[#FAFAFA] dark:via-[#111111]/45 dark:to-[#111111]"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-end mb-10">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="space-y-4"
            >
              <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[#666666] dark:text-[#8E8E8E]">
                <span className="text-[#FF7849]">$</span>
                <ScrambleText text="codeverse --mode=verify --langs=10" />
              </div>

              <h1 className="text-[30px] sm:text-[38px] lg:text-[46px] font-mono font-extrabold tracking-[-0.045em] leading-[1.08] text-[#111111] dark:text-[#F5F5F5]">
                Write once.
                <br />
                Understand everywhere<span className="text-[#FF7849]">.</span>
                <span
                  aria-hidden="true"
                  className="inline-block w-[11px] h-[0.78em] ml-2 align-[-0.05em] bg-[#FF7849] animate-cm-blink"
                />
              </h1>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
              className="space-y-5 lg:pb-1"
            >
              <p className="text-[13.5px] leading-relaxed text-[#555555] dark:text-[#929292]">
                Paste code in one language, get working code in another. Inspect the AST and IR, diff stdout across both runtimes, and download the file directly.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/translate"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] font-mono text-[12px] ide-btn-primary group"
                  >
                    Open Workspace
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                  <a
                    href="#features"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] font-mono text-[12px] font-medium ide-btn-secondary"
                  >
                    ./spec
                  </a>
                </motion.div>
                <span className="hidden sm:inline-flex items-center gap-1 ml-1 font-mono text-[10.5px] text-[#777777] dark:text-[#6E6E6E]">
                  <kbd className="px-1.5 py-0.5 rounded-[3px] border border-[#DCDCDC] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#181818] text-[#444444] dark:text-[#A8A8A8]">
                    Ctrl
                  </kbd>
                  <span>+</span>
                  <kbd className="px-1.5 py-0.5 rounded-[3px] border border-[#DCDCDC] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#181818] text-[#444444] dark:text-[#A8A8A8]">
                    ↵
                  </kbd>
                </span>
              </div>
            </motion.div>
          </div>

          {/* Animated Live IDE Workbench Preview */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: EASE }}
            onMouseEnter={() => setHoverPreview(true)}
            onMouseLeave={() => setHoverPreview(false)}
            className="relative rounded-[6px] border border-[#DCDCDC] dark:border-[#2B2B2B] bg-[#FFFFFF] dark:bg-[#101010] overflow-hidden"
          >
            {/* Tab Bar with Sliding Orange layoutId Indicator */}
            <div className="h-9 px-3 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#161616] flex items-center justify-between gap-3">
              <div className="flex items-center gap-0.5 overflow-x-auto h-full">
                {PREVIEW_EXAMPLES.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`relative h-full px-3 text-[12px] font-mono whitespace-nowrap transition-colors ${
                      idx === activeIdx
                        ? 'text-[#141414] dark:text-[#F5F5F5] bg-[#FFFFFF] dark:bg-[#1B1B1B]'
                        : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    {ex.label}
                    {idx === activeIdx && (
                      <motion.span
                        layoutId="preview-active-tab"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                      />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline font-mono text-[11px] text-[#666666] dark:text-[#929292]">
                  mode: <span className="text-[#FF7849]">{preview.mode}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setReplaySeed((s) => s + 1)}
                  title="Replay translation animation"
                  className="p-1 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#FF7849] transition-colors"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isStreaming ? 'animate-spin text-[#FF7849]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Thin Horizontal Scan Bar while streaming */}
            <div className="relative h-[2px] w-full bg-[#EBEBEB] dark:bg-[#1E1E1E] overflow-hidden">
              {isStreaming ? (
                <div className="absolute inset-y-0 w-1/3 bg-[#FF7849] animate-cm-scan" />
              ) : (
                <motion.div
                  key={`done-${activeIdx}-${replaySeed}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  style={{ originX: 0 }}
                  className="h-full w-full bg-[#5BB98C]"
                />
              )}
            </div>

            {/* Split Code Panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E2E2E2] dark:divide-[#303030]">
              {/* Source */}
              <div className="min-w-0">
                <div className="h-7 px-3 border-b border-[#EBEBEB] dark:border-[#232323] bg-[#FAFAFA] dark:bg-[#141414] flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#555555] dark:text-[#929292]">{preview.sourceFile}</span>
                  <span className="text-[#888888] dark:text-[#6E6E6E]">source</span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={preview.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 6 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="py-3 px-2 font-mono text-[12px] leading-[20px] overflow-x-auto bg-[#FFFFFF] dark:bg-[#101010] min-h-[290px]"
                  >
                    {preview.sourceLines.map((line, i) => (
                      <div key={i} className="flex hover:bg-[#F5F5F5] dark:hover:bg-[#181818] transition-colors rounded-[2px]">
                        <span className="w-8 pr-3 text-right select-none text-[#B5B5B5] dark:text-[#4D4D4D] shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-[#222222] dark:text-[#D8D8D8] whitespace-pre">
                          {highlightCodeLine(line)}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Target — live streaming morph */}
              <div className="min-w-0 relative overflow-hidden">
                <div className="h-7 px-3 border-b border-[#EBEBEB] dark:border-[#232323] bg-[#FAFAFA] dark:bg-[#141414] flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#141414] dark:text-[#F5F5F5]">{preview.targetFile}</span>
                  <span className={isStreaming ? 'text-[#FF7849]' : 'text-[#5BB98C]'}>
                    {isStreaming ? 'translating...' : 'ready'}
                  </span>
                </div>

                {/* Vertical Scan Beam while streaming */}
                {isStreaming && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 h-10 bg-gradient-to-b from-transparent via-[#FF7849]/10 to-transparent animate-cm-scan-y z-10"
                  />
                )}

                <div className="py-3 px-2 font-mono text-[12px] leading-[20px] overflow-x-auto bg-[#FFFFFF] dark:bg-[#101010] min-h-[290px]">
                  {preview.targetLines.slice(0, visibleLines).map((line, i) => (
                    <motion.div
                      key={`${preview.id}-${replaySeed}-${i}`}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.18, ease: EASE }}
                      className="flex hover:bg-[#F5F5F5] dark:hover:bg-[#181818] transition-colors rounded-[2px]"
                    >
                      <span className="w-8 pr-3 text-right select-none text-[#B5B5B5] dark:text-[#4D4D4D] shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-[#141414] dark:text-[#F0F0F0] whitespace-pre">
                        {highlightCodeLine(line)}
                        {i === visibleLines - 1 && isStreaming && (
                          <span className="inline-block w-[6px] h-[13px] ml-0.5 align-middle bg-[#FF7849] animate-cm-blink" />
                        )}
                      </span>
                    </motion.div>
                  ))}
                  {!isStreaming && (
                    <div className="flex mt-0.5">
                      <span className="w-8 pr-3 text-right select-none text-[#B5B5B5] dark:text-[#4D4D4D] shrink-0">
                        {preview.targetLines.length + 1}
                      </span>
                      <span className="inline-block w-[6px] h-[13px] mt-1 bg-[#FF7849] animate-cm-blink" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Console Strip */}
            <div className="px-3.5 py-2 border-t border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#161616] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <div className="flex items-center gap-2.5">
                <Terminal className={`w-3.5 h-3.5 ${isStreaming ? 'text-[#FF7849]' : 'text-[#5BB98C]'}`} />
                <span className="text-[#666666] dark:text-[#929292]">expected stdout:</span>
                <AnimatePresence mode="wait">
                  {isStreaming ? (
                    <motion.span
                      key="pending"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-[#FF7849]"
                    >
                      morphing AST...
                    </motion.span>
                  ) : (
                    <motion.span
                      key={`out-${preview.id}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-[#141414] dark:text-[#F5F5F5]"
                    >
                      {preview.stdout}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-4">
                <span className="hidden sm:inline text-[#666666] dark:text-[#6E6E6E]">{preview.analysis}</span>
                <Link to="/translate" className="text-[#FF7849] hover:underline whitespace-nowrap">
                  Run in editor →
                </Link>
              </div>
            </div>
          </motion.div>
          </div>
        </section>

        {/* System Specs Strip */}
        <section className="border-b border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#111111]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E2E2E2] dark:divide-[#262626] -mx-px">
              {[
                { key: 'LANG_TARGETS', val: '10', sub: 'extensible registry' },
                { key: 'TRANS_MODES', val: '03', sub: 'logic / native / opt' },
                { key: 'HOST_EXECS', val: '00', sub: 'strict sandbox isolation' },
                { key: 'EXPORT_ENC', val: 'UTF-8', sub: 'single / dual / zip' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.key}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.35, delay: i * 0.06, ease: EASE }}
                  className="py-5 px-5 flex flex-col gap-1"
                >
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#777777] dark:text-[#6E6E6E]">
                    {stat.key}
                  </span>
                  <span className="font-mono text-2xl font-semibold tracking-tight text-[#141414] dark:text-[#F5F5F5]">
                    {stat.val}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#FF7849]">{stat.sub}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Live AST -> IR -> Equivalence Inspector */}
        <ArchitectureSection />

        {/* Infinite Subtle Language Ticker Marquee */}
        <section className="border-y border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4]/60 dark:bg-[#141414] overflow-hidden">
          <div className="flex w-max animate-cm-marquee hover:[animation-play-state:paused]">
            {marqueeItems.map((lang, idx) => (
              <div
                key={`${lang.id}-${idx}`}
                className="flex items-center gap-2.5 px-6 py-3.5 border-r border-[#E2E2E2] dark:border-[#242424] shrink-0"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF7849]/75" />
                <span className="text-[12.5px] font-medium text-[#141414] dark:text-[#F5F5F5] whitespace-nowrap">
                  {lang.name}
                </span>
                <span className="font-mono text-[10.5px] text-[#777777] dark:text-[#6E6E6E] whitespace-nowrap">
                  {lang.defaultFileName}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities Spec Grid with Spotlight Cursor Tracking */}
        <section id="features" className="scroll-mt-14 max-w-6xl mx-auto px-6 py-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
          >
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] tracking-[0.04em] text-[#FF7849]">
                <ScrambleText text="capabilities" />
              </span>
              <h2 className="text-2xl font-semibold tracking-[-0.025em]">
                What it actually does
              </h2>
            </div>
            <p className="text-[13px] text-[#666666] dark:text-[#929292] max-w-sm">
              No black-box wrapper. Every parse, IR line, validation check, and run status shows up in the workspace.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-[#E2E2E2] dark:border-[#303030] rounded-[6px] overflow-hidden bg-[#FFFFFF] dark:bg-[#161616]">
            {CAPABILITIES.map((item, idx) => (
              <motion.div
                key={item.index}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: EASE }}
                className={`border-[#E2E2E2] dark:border-[#303030] ${
                  idx < 3 ? 'border-b' : ''
                } ${idx % 3 !== 2 ? 'lg:border-r' : ''} ${idx % 2 === 0 ? 'md:max-lg:border-r' : ''} ${
                  idx < 4 ? 'md:max-lg:border-b' : ''
                }`}
              >
                <SpotlightCard className="p-5 h-full group">
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] text-[#FF7849] inline-block transition-transform duration-200 group-hover:translate-x-0.5">
                      {item.index}
                    </span>
                    <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#141414] dark:text-[#F5F5F5]">
                      {item.title}
                    </h3>
                    <p className="text-[12.5px] leading-relaxed text-[#666666] dark:text-[#929292]">
                      {item.desc}
                    </p>
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Animated Pipeline Strip */}
        <section
          id="pipeline"
          onMouseEnter={() => setPipePaused(true)}
          onMouseLeave={() => setPipePaused(false)}
          className="scroll-mt-14 border-y border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4]/50 dark:bg-[#141414]"
        >
          <div className="max-w-6xl mx-auto px-6 py-14">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="mb-8 flex flex-wrap items-end justify-between gap-4"
            >
              <div className="space-y-1.5">
                <span className="font-mono text-[11px] tracking-[0.04em] text-[#FF7849]">
                  <ScrambleText text="pipeline" />
                </span>
                <h2 className="text-xl font-semibold tracking-[-0.02em]">
                  How a translation runs
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#777777] dark:text-[#6E6E6E]">
                stage {String(activePipe + 1).padStart(2, '0')} / 04
              </span>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E2E2E2] dark:bg-[#303030] border border-[#E2E2E2] dark:border-[#303030] rounded-[6px] overflow-hidden">
              {PIPELINE.map((p, idx) => {
                const isActive = idx === activePipe;
                return (
                  <button
                    key={p.step}
                    type="button"
                    onMouseEnter={() => setActivePipe(idx)}
                    onClick={() => setActivePipe(idx)}
                    className={`relative text-left p-4 transition-colors ${
                      isActive
                        ? 'bg-[#FFFFFF] dark:bg-[#1D1D1D]'
                        : 'bg-[#FFFFFF] dark:bg-[#161616] hover:bg-[#FAFAFA] dark:hover:bg-[#191919]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="pipeline-active-bar"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                      />
                    )}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className={isActive ? 'text-[#FF7849]' : 'text-[#777777] dark:text-[#6E6E6E]'}>
                          {p.step}
                        </span>
                        <motion.span
                          animate={{ x: isActive ? 3 : 0 }}
                          transition={{ duration: 0.2 }}
                          className={isActive ? 'text-[#FF7849]' : 'text-[#888888] dark:text-[#525252]'}
                        >
                          →
                        </motion.span>
                      </div>
                      <h3 className="text-[13px] font-semibold text-[#141414] dark:text-[#F5F5F5]">{p.name}</h3>
                      <p className="text-[12px] leading-relaxed text-[#666666] dark:text-[#929292]">{p.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Field Architecture Diagram */}
            <motion.figure
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="mt-6 rounded-[6px] border border-[#DCDCDC] dark:border-[#303030] bg-[#111111] overflow-hidden"
            >
              <img
                src="/how-it-works.jpg"
                alt="CodeVerse translation pipeline architecture: 01 Input and Detect, 02 AST and IR Engine, 03 AI Translate, and 04 Sandbox and Export"
                className="w-full h-auto block"
                loading="lazy"
              />
              <figcaption className="px-4 py-2 border-t border-[#262626] bg-[#141414] flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[#8E8E8E]">
                <span>fig 01 — end-to-end field execution pipeline</span>
                <span className="text-[#FF7849]">detect → parse → translate → verify & export</span>
              </figcaption>
            </motion.figure>
          </div>
        </section>

        {/* Smooth Animated FAQ */}
        <section id="faq" className="scroll-mt-14 max-w-3xl mx-auto px-6 py-16">
          <h2 className="text-xl font-semibold tracking-[-0.02em] mb-6">Frequently asked questions</h2>
          <div className="border-t border-[#E2E2E2] dark:border-[#303030]">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="border-b border-[#E2E2E2] dark:border-[#303030]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left text-[13.5px] font-medium text-[#141414] dark:text-[#F5F5F5] hover:text-[#FF7849] transition-colors"
                  >
                    <span>{item.q}</span>
                    <motion.span
                      animate={{ rotate: open ? 180 : 0 }}
                      transition={{ duration: 0.22, ease: EASE }}
                      className="shrink-0 text-[#666666] dark:text-[#929292]"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 text-[13px] leading-relaxed text-[#666666] dark:text-[#929292]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing Bar */}
        <section className="border-t border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4]/50 dark:bg-[#161616]">
          <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold tracking-[-0.02em]">Try it on real code.</h2>
              <p className="text-[12.5px] text-[#666666] dark:text-[#929292]">
                No login needed to run the editor, analyze code, or export files. Sign in only to keep history.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link to="/auth" className="px-3.5 py-2 rounded-[4px] text-[12.5px] font-medium ide-btn-secondary">
                Create Account
              </Link>
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/translate"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-[12.5px] ide-btn-primary group"
                >
                  Open Workspace
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
