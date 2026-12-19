import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowLeftRight,
  ClipboardPaste,
  Upload,
  Trash2,
  Copy,
  Download,
  Wand2,
  Bookmark,
  Loader2,
  AlertCircle,
  PanelRight,
  PanelBottom,
  X,
  Play,
  Terminal,
  GitBranch,
  BrainCircuit,
  ListChecks,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { MonacoCodeEditor, type MonacoEditorHandle, type EditorThemeId } from '../components/MonacoCodeEditor';
import { AnalysisPanel } from '../components/AnalysisPanel';
import { FlowchartViewer } from '../components/FlowchartViewer';
import { OutputComparisonPanel } from '../components/OutputComparisonPanel';
import { DownloadModal } from '../components/DownloadModal';
import { ToastContainer, type ToastMessage } from '../components/Toast';
import { LANGUAGES, LANGUAGE_MAP, getLanguageByExtension, getLanguageName } from '../data/languages';
import { downloadCodeFile, suggestFileName } from '../utils/download';
import { pickRandomJoke } from '../data/devJokes';
import { useTheme } from '../context/ThemeContext';
import { api, ApiError } from '../services/api';
import { getLocalTranslation, saveLocalTranslation } from '../utils/localHistory';
import type {
  CodeAnalysis,
  CompareResponse,
  DemoSample,
  DetectionResult,
  ExecutionResult,
  HealthStatus,
  LanguageId,
  TestCaseItem,
  TranslateResponse,
  TranslationMode,
} from '../types';

const DEFAULT_JAVA = `public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        System.out.println(a + b);
    }
}`;

type SideTab = 'analysis' | 'flowchart';
type ConsoleTab = 'compare' | 'pipeline';

export const TranslatorPage: React.FC = () => {
  const { theme } = useTheme();
  const [searchParams] = useSearchParams();

  const sourceEditorRef = useRef<MonacoEditorHandle>(null);
  const targetEditorRef = useRef<MonacoEditorHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceCode, setSourceCode] = useState(DEFAULT_JAVA);
  const [translatedCode, setTranslatedCode] = useState('');
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [detectedLang, setDetectedLang] = useState<DetectionResult | null>(null);
  const [targetLang, setTargetLang] = useState<LanguageId>('python');
  const [mode, setMode] = useState<TranslationMode>('native');
  const [demoMode, setDemoMode] = useState(false);
  const [editorTheme, setEditorTheme] = useState<EditorThemeId>(
    theme === 'dark' ? 'codeverse-dark' : 'codeverse-light'
  );

  // IDE Layout State
  const [isDesktop, setIsDesktop] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [sideOpen, setSideOpen] = useState(true);
  const [sideTab, setSideTab] = useState<SideTab>('analysis');
  const [sideWidth, setSideWidth] = useState(360);

  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('compare');
  const [consoleHeight, setConsoleHeight] = useState(215);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [samples, setSamples] = useState<DemoSample[]>([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [loadingQuip, setLoadingQuip] = useState('');
  const [statusJoke, setStatusJoke] = useState(() => pickRandomJoke());
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);

  const [analysis, setAnalysis] = useState<CodeAnalysis | null>(null);
  const [translation, setTranslation] = useState<TranslateResponse | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ code?: string; message: string } | null>(null);

  const [testCases, setTestCases] = useState<TestCaseItem[]>([
    { id: 'default-tc', label: 'Default', stdin: '' },
  ]);
  const [compareResult, setCompareResult] = useState<CompareResponse | null>(null);
  const [sourceRunOnly, setSourceRunOnly] = useState<ExecutionResult | null>(null);
  const [targetRunOnly, setTargetRunOnly] = useState<ExecutionResult | null>(null);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  // Sync editor theme when toggling app dark/light
  useEffect(() => {
    setEditorTheme((prev) => {
      if (prev === 'hc-black' || prev === 'vs-dark') return theme === 'dark' ? prev : 'codeverse-light';
      return theme === 'dark' ? 'codeverse-dark' : 'codeverse-light';
    });
  }, [theme]);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        if (h && h.ai && h.execution && h.storage) {
          setHealth(h);
        } else {
          setHealth(null);
        }
      })
      .catch(() => setHealth(null));
    api
      .getSamples()
      .then((res) => {
        if (Array.isArray(res?.samples)) setSamples(res.samples);
      })
      .catch(() => setSamples([]));
  }, []);

  // Reopen saved project from local browser history via ?id=
  useEffect(() => {
    const id = searchParams.get('id');
    if (!id) return;
    const t = getLocalTranslation(id);
    if (!t) {
      pushToast('error', 'Saved translation not found in local history.');
      return;
    }
    setSourceCode(t.sourceCode);
    setTranslatedCode(t.translatedCode);
    setSourceLang(t.sourceLanguage);
    setTargetLang(t.targetLanguage);
    setMode(t.mode);
    setDemoMode(t.isDemo);
    pushToast('info', `Loaded "${t.title}"`);
  }, [searchParams, pushToast]);

  // Debounced auto-detection
  useEffect(() => {
    if (sourceLang !== 'auto' || !sourceCode.trim()) {
      setDetectedLang(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .detect(sourceCode)
        .then((res) => {
          if (res && res.language && typeof res.confidence === 'number') {
            setDetectedLang(res);
          } else {
            setDetectedLang(null);
          }
        })
        .catch(() => setDetectedLang(null));
    }, 400);
    return () => clearTimeout(timer);
  }, [sourceCode, sourceLang]);

  // Drag resize handlers for right side panel
  const startSideResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sideWidth;
    const onMove = (mv: MouseEvent) => {
      const next = Math.min(540, Math.max(280, startW + (startX - mv.clientX)));
      setSideWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Drag resize handlers for bottom console
  const startConsoleResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = consoleHeight;
    const onMove = (mv: MouseEvent) => {
      const next = Math.min(440, Math.max(140, startH + (startY - mv.clientY)));
      setConsoleHeight(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const effectiveSourceLang: LanguageId =
    sourceLang === 'auto' ? detectedLang?.language || 'java' : (sourceLang as LanguageId);

  const handleAnalyze = async () => {
    if (!sourceCode.trim()) {
      pushToast('error', 'Enter source code first.');
      return;
    }
    setAnalyzing(true);
    setErrorBanner(null);
    try {
      const res = await api.analyze(sourceCode, sourceLang);
      setAnalysis(res.analysis);
      if (res.detection) setDetectedLang(res.detection);
      setSideOpen(true);
      setSideTab('analysis');
      pushToast('success', `Analyzed · ${res.analysis.parserUsed}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleTranslate = async (forceDemo?: boolean) => {
    if (!sourceCode.trim()) {
      pushToast('error', 'Source code cannot be empty.');
      return;
    }
    const useDemo = forceDemo ?? demoMode;
    setLoadingQuip(pickRandomJoke());
    setTranslating(true);
    setErrorBanner(null);
    setCompareResult(null);
    setSourceRunOnly(null);
    setTargetRunOnly(null);

    try {
      const res = await api.translate({
        sourceCode,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        mode,
        demoMode: useDemo,
        saveToHistory: false,
      });
      setTranslatedCode(res.translatedCode);
      setAnalysis(res.analysis);
      setTranslation(res);
      if (res.detection) setDetectedLang(res.detection);
      // Save locally in browser history automatically — no account needed
      saveLocalTranslation({
        title: `${getLanguageName(res.sourceLanguage)} → ${getLanguageName(res.targetLanguage)} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        sourceLanguage: res.sourceLanguage,
        targetLanguage: res.targetLanguage,
        sourceCode,
        translatedCode: res.translatedCode,
        mode,
        provider: res.provider,
        isDemo: res.isDemo,
        verificationStatus: res.verificationStatus,
        explanation: res.explanation,
      });
      if (res.suggestedTests.length > 0) {
        setTestCases(
          res.suggestedTests.map((t, i) => ({
            id: `tc-${i}-${Date.now()}`,
            label: t.label,
            stdin: t.stdin || '',
            expectedOutput: t.expectedOutput,
          }))
        );
      }
      setSideOpen(true);
      setSideTab('analysis');
      pushToast(
        'success',
        res.isDemo
          ? 'Loaded Demo Mode reference translation.'
          : `Translated to ${getLanguageName(res.targetLanguage)} via ${res.provider}.`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorBanner({ code: err.code, message: err.message });
        const payload = err.data as { analysis?: CodeAnalysis } | undefined;
        if (payload?.analysis) {
          setAnalysis(payload.analysis);
          setSideOpen(true);
        }
      } else {
        setErrorBanner({ message: err instanceof Error ? err.message : 'Translation failed.' });
      }
    } finally {
      setTranslating(false);
    }
  };

  const handleRunCompare = async () => {
    if (!sourceCode.trim() || !translatedCode.trim()) {
      pushToast('error', 'Both source and translated code are required.');
      return;
    }
    setRunning(true);
    setSourceRunOnly(null);
    setTargetRunOnly(null);
    setConsoleOpen(true);
    setConsoleTab('compare');
    try {
      const res = await api.compare({
        sourceCode,
        sourceLanguage: effectiveSourceLang,
        targetCode: translatedCode,
        targetLanguage: targetLang,
        testCases: testCases.map(({ label, stdin, expectedOutput }) => ({ label, stdin, expectedOutput })),
      });
      setCompareResult(res);
      if (translation) {
        setTranslation({ ...translation, verificationStatus: res.verificationStatus });
      }
      if (res.verificationStatus === 'verified') {
        pushToast('success', 'Verified — equivalent output across test cases.');
      } else if (res.sandboxUnavailable) {
        pushToast('info', 'Sandbox unavailable — see console notice.');
      } else if (res.verificationStatus === 'different') {
        pushToast('error', 'Behavioral mismatch detected.');
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleRunSingle = async (side: 'source' | 'target') => {
    const code = side === 'source' ? sourceCode : translatedCode;
    const lang = side === 'source' ? effectiveSourceLang : targetLang;
    if (!code.trim()) {
      pushToast('error', `No ${side} code to execute.`);
      return;
    }
    setRunning(true);
    setCompareResult(null);
    setConsoleOpen(true);
    setConsoleTab('compare');
    try {
      const res = await api.execute({ code, language: lang, stdin: testCases[0]?.stdin || '' });
      if (side === 'source') setSourceRunOnly(res);
      else setTargetRunOnly(res);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveProject = async () => {
    if (!sourceCode.trim() || !translatedCode.trim()) {
      pushToast('error', 'Translate code before saving.');
      return;
    }
    setSaving(true);
    try {
      const title = `${getLanguageName(effectiveSourceLang)} → ${getLanguageName(targetLang)} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
      saveLocalTranslation({
        title,
        sourceLanguage: effectiveSourceLang,
        targetLanguage: targetLang,
        sourceCode,
        translatedCode,
        mode,
        provider: translation?.provider || 'manual',
        isDemo: translation?.isDemo || demoMode,
        verificationStatus: compareResult?.verificationStatus || 'unverified',
        explanation: translation?.explanation || '',
        tags: [effectiveSourceLang, targetLang, mode],
        sourceOutput: compareResult?.results[0]?.sourceRun.stdout,
        targetOutput: compareResult?.results[0]?.targetRun.stdout,
      });
      pushToast('success', 'Saved to local history.');
    } catch {
      pushToast('error', 'Could not save to browser storage.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasteSource = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setSourceCode(text);
        pushToast('success', 'Pasted from clipboard.');
      }
    } catch {
      pushToast('error', 'Clipboard blocked. Use Ctrl+V inside editor.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setSourceCode(text);
    const byExt = getLanguageByExtension(file.name);
    if (byExt) setSourceLang(byExt);
    pushToast('success', `Loaded ${file.name}`);
    e.target.value = '';
  };

  const handleCopyTarget = async () => {
    if (!translatedCode.trim()) return;
    await navigator.clipboard.writeText(translatedCode);
    pushToast('success', 'Copied to clipboard.');
  };

  const handleDownloadSource = () => {
    if (!sourceCode.trim()) {
      pushToast('error', 'No source code to download.');
      return;
    }
    const suggested = suggestFileName(effectiveSourceLang, sourceCode);
    const saved = downloadCodeFile(sourceCode, suggested, effectiveSourceLang);
    pushToast('success', `Downloaded ${saved}`);
  };

  const handleOpenDownloadModal = () => {
    if (!translatedCode.trim() && !sourceCode.trim()) {
      pushToast('error', 'No code available to download.');
      return;
    }
    setDownloadModalOpen(true);
  };

  const handleSwap = () => {
    if (!translatedCode.trim()) return;
    const oldTarget = targetLang;
    const oldSource = effectiveSourceLang;
    setSourceLang(oldTarget);
    setTargetLang(oldSource);
    setSourceCode(translatedCode);
    setTranslatedCode(sourceCode);
    setCompareResult(null);
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = samples.find((s) => s.id === sampleId);
    if (!sample) return;
    setSourceLang(sample.defaultSource);
    setTargetLang(sample.defaultTarget);
    setSourceCode(sample.implementations[sample.defaultSource]);
    setTranslatedCode('');
    setTranslation(null);
    setAnalysis(null);
    setCompareResult(null);
    setErrorBanner(null);
    setTestCases(
      sample.testCases.map((tc, i) => ({
        id: `sample-${i}`,
        label: tc.label,
        stdin: tc.stdin,
        expectedOutput: tc.expectedOutput,
      }))
    );
    if (!health?.ai?.configured) setDemoMode(true);
    pushToast('info', `Loaded sample: ${sample.title}`);
  };

  const verificationBadge = compareResult
    ? compareResult.verificationStatus
    : translation?.verificationStatus || null;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5] lg:overflow-hidden">
      <Navbar />

      {/* Compact 40px IDE Action Toolbar */}
      <div className="min-h-[40px] border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#161616] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Mode Control with Sliding Indicator */}
          <div className="inline-flex rounded-[4px] border border-[#DCDCDC] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#111111] overflow-hidden">
            {(
              [
                { id: 'logic', label: 'Logic' },
                { id: 'native', label: 'Native' },
                { id: 'optimized', label: 'Optimized' },
              ] as const
            ).map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`relative px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  idx > 0 ? 'border-l border-[#DCDCDC] dark:border-[#303030]' : ''
                } ${
                  mode === m.id
                    ? 'text-[#141414] dark:text-[#F5F5F5]'
                    : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {mode === m.id && (
                  <motion.span
                    layoutId="workspace-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 bg-[#EAEAEA] dark:bg-[#242424]"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            ))}
          </div>

          {samples.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleLoadSample(e.target.value);
                e.target.value = '';
              }}
              aria-label="Load sample program"
              className="h-[26px] bg-white dark:bg-[#111111] border border-[#DCDCDC] dark:border-[#303030] rounded-[4px] px-2 text-[11px] text-[#333333] dark:text-[#CFCFCF] outline-none focus:border-[#FF7849]"
            >
              <option value="">Samples...</option>
              {samples.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({getLanguageName(s.defaultSource)} → {getLanguageName(s.defaultTarget)})
                </option>
              ))}
            </select>
          )}

          <label className="inline-flex items-center gap-1.5 h-[26px] px-2 rounded-[4px] border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#111111] text-[11px] text-[#333333] dark:text-[#CFCFCF] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => setDemoMode(e.target.checked)}
              className="accent-[#FF7849]"
            />
            <span>Demo Mode</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={editorTheme}
            onChange={(e) => setEditorTheme(e.target.value as EditorThemeId)}
            aria-label="Editor theme"
            className="h-[26px] bg-white dark:bg-[#111111] border border-[#DCDCDC] dark:border-[#303030] rounded-[4px] px-2 text-[11px] text-[#333333] dark:text-[#CFCFCF] outline-none"
          >
            <option value="codeverse-dark">Obsidian Dark</option>
            <option value="vs-dark">VS Dark</option>
            <option value="hc-black">High Contrast</option>
            <option value="codeverse-light">Light</option>
          </select>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="h-[26px] inline-flex items-center gap-1.5 px-2.5 rounded-[4px] text-[11px] font-medium ide-btn-secondary disabled:opacity-50"
          >
            {analyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <BrainCircuit className="w-3 h-3 text-[#FF7849]" />}
            Analyze
          </button>

          <button
            type="button"
            onClick={handleSaveProject}
            disabled={saving}
            className="h-[26px] inline-flex items-center gap-1.5 px-2.5 rounded-[4px] text-[11px] font-medium ide-btn-secondary disabled:opacity-50"
          >
            <Bookmark className="w-3 h-3" />
            Save
          </button>

          <div className="h-4 w-px bg-[#DCDCDC] dark:bg-[#303030] mx-0.5 hidden lg:block" />

          <button
            type="button"
            onClick={() => setConsoleOpen((v) => !v)}
            title="Toggle console"
            className={`h-[26px] w-[26px] rounded-[4px] flex items-center justify-center border transition-colors ${
              consoleOpen
                ? 'border-[#FF7849]/50 bg-[#FF7849]/10 text-[#FF7849]'
                : 'border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#111111] text-[#666666] dark:text-[#929292]'
            }`}
          >
            <PanelBottom className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSideOpen((v) => !v)}
            title="Toggle AI explanation panel"
            className={`h-[26px] w-[26px] rounded-[4px] flex items-center justify-center border transition-colors ${
              sideOpen
                ? 'border-[#FF7849]/50 bg-[#FF7849]/10 text-[#FF7849]'
                : 'border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#111111] text-[#666666] dark:text-[#929292]'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorBanner && (
        <div className="border-b border-[#E06C75]/35 bg-[#E06C75]/[0.08] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] shrink-0">
          <div className="flex items-center gap-2 text-[#8B2B33] dark:text-[#EC8F96]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">
              {errorBanner.code === 'AI_NOT_CONFIGURED' ? 'AI provider not configured:' : 'Error:'}
            </span>
            <span>{errorBanner.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {errorBanner.code === 'AI_NOT_CONFIGURED' && (
              <button
                type="button"
                onClick={() => {
                  setDemoMode(true);
                  handleTranslate(true);
                }}
                className="px-2.5 py-1 rounded-[4px] border border-[#D8A35D]/50 bg-[#D8A35D]/15 text-[#8A6121] dark:text-[#D8A35D] text-[11px] font-medium hover:bg-[#D8A35D]/25"
              >
                Use Demo Mode
              </button>
            )}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-[#929292] hover:text-[#F5F5F5]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main IDE Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Main Area: Dual Editors + Bottom Console */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Dual Editors Row */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_44px_1fr] min-h-[420px] lg:min-h-0">
            {/* SOURCE EDITOR */}
            <div className="flex flex-col min-w-0 min-h-[300px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-[#E2E2E2] dark:border-[#303030] ide-editor-bg">
              <div className="h-[34px] px-2.5 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#161616] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#888888] dark:text-[#6E6E6E]">
                    src
                  </span>
                  <select
                    value={sourceLang}
                    onChange={(e) => setSourceLang(e.target.value)}
                    className="h-6 bg-white dark:bg-[#1B1B1B] border border-[#DCDCDC] dark:border-[#303030] rounded-[3px] px-1.5 text-[11.5px] font-medium text-[#141414] dark:text-[#F5F5F5] outline-none focus:border-[#FF7849]"
                  >
                    <option value="auto">Auto Detect</option>
                    {LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  {sourceLang === 'auto' && detectedLang && detectedLang.confidence > 0 && (
                    <span
                      className="hidden sm:inline font-mono text-[10px] text-[#FF7849] truncate"
                      title={`Signals: ${detectedLang.signals.join(', ')}`}
                    >
                      {getLanguageName(detectedLang.language)} · {Math.round(detectedLang.confidence * 100)}%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".java,.py,.c,.cpp,.cc,.js,.mjs,.ts,.tsx,.cs,.php,.go,.rs,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={handlePasteSource}
                    title="Paste code"
                    className="p-1.5 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#242424]"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload file"
                    className="p-1.5 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#242424]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSource}
                    disabled={!sourceCode.trim()}
                    title="Download source file"
                    className="p-1.5 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#242424] disabled:opacity-35"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSourceCode('');
                      setAnalysis(null);
                    }}
                    title="Clear source"
                    className="p-1.5 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#E06C75] hover:bg-[#E06C75]/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                <MonacoCodeEditor
                  ref={sourceEditorRef}
                  value={sourceCode}
                  onChange={setSourceCode}
                  language={LANGUAGE_MAP[effectiveSourceLang]?.monacoId || 'plaintext'}
                  theme={editorTheme}
                  onShortcutTranslate={() => handleTranslate()}
                />
              </div>
            </div>

            {/* CENTRAL TRANSLATE ACTION RAIL */}
            <div className="bg-[#F4F4F4] dark:bg-[#161616] border-b lg:border-b-0 flex lg:flex-col items-center justify-center gap-2 py-2 lg:py-0 px-3 lg:px-0 shrink-0">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => handleTranslate()}
                disabled={translating}
                title="Translate Code (Ctrl+Enter)"
                className="inline-flex lg:flex-col items-center justify-center gap-1.5 h-8 lg:h-auto w-auto lg:w-8 px-4 lg:px-0 lg:py-3 rounded-[4px] ide-btn-primary disabled:opacity-60"
              >
                {translating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
                <span className="lg:hidden text-[12px] font-medium">
                  {translating ? 'Translating...' : 'Translate'}
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ rotate: 180 }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.25 }}
                onClick={handleSwap}
                disabled={!translatedCode.trim()}
                title="Swap source & target"
                className="w-8 h-8 rounded-[4px] flex items-center justify-center ide-btn-secondary text-[#666666] dark:text-[#929292] disabled:opacity-35"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </motion.button>
            </div>

            {/* TARGET EDITOR */}
            <div className="flex flex-col min-w-0 min-h-[300px] lg:min-h-0 lg:border-l border-[#E2E2E2] dark:border-[#303030] ide-editor-bg">
              <div className="h-[34px] px-2.5 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#161616] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF7849]">
                    out
                  </span>
                  <select
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value as LanguageId)}
                    className="h-6 bg-white dark:bg-[#1B1B1B] border border-[#DCDCDC] dark:border-[#303030] rounded-[3px] px-1.5 text-[11.5px] font-medium text-[#141414] dark:text-[#F5F5F5] outline-none focus:border-[#FF7849]"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  {verificationBadge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-[3px] font-mono text-[9.5px] uppercase border ${
                        verificationBadge === 'verified'
                          ? 'border-[#5BB98C]/40 text-[#5BB98C]'
                          : verificationBadge === 'different'
                            ? 'border-[#E06C75]/40 text-[#E06C75]'
                            : 'border-[#DCDCDC] dark:border-[#303030] text-[#777777] dark:text-[#929292]'
                      }`}
                    >
                      {verificationBadge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => targetEditorRef.current?.format()}
                    disabled={!translatedCode.trim()}
                    title="Format code"
                    className="p-1.5 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#242424] disabled:opacity-35"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyTarget}
                    disabled={!translatedCode.trim()}
                    title="Copy translated code"
                    className="h-6 px-2 rounded-[3px] inline-flex items-center gap-1 text-[11px] font-medium border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#1B1B1B] text-[#333333] dark:text-[#E6E6E6] hover:border-[#999999] dark:hover:border-[#555555] disabled:opacity-35 transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    <span className="hidden sm:inline">Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenDownloadModal}
                    disabled={!translatedCode.trim()}
                    title="Download translated file (edit filename, source, or ZIP)"
                    className={`h-6 px-2.5 rounded-[3px] inline-flex items-center gap-1 text-[11px] font-medium transition-colors disabled:opacity-35 ${
                      translatedCode.trim()
                        ? 'ide-btn-primary'
                        : 'border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#1B1B1B] text-[#666666] dark:text-[#929292]'
                    }`}
                  >
                    <Download className="w-3 h-3" />
                    <span>Download File</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 relative">
                {translating && (
                  <>
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] z-20 overflow-hidden bg-[#262626]">
                      <div className="h-full w-1/3 bg-[#FF7849] animate-cm-scan" />
                    </div>
                    {loadingQuip && (
                      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 px-2.5 py-1.5 rounded-[4px] border border-[#303030] bg-[#161616]/95 font-mono text-[10.5px] text-[#929292] truncate">
                        <span className="text-[#FF7849] mr-1.5">//</span>
                        {loadingQuip}
                      </div>
                    )}
                  </>
                )}
                <MonacoCodeEditor
                  ref={targetEditorRef}
                  value={translatedCode}
                  onChange={setTranslatedCode}
                  language={LANGUAGE_MAP[targetLang]?.monacoId || 'plaintext'}
                  theme={editorTheme}
                />
              </div>
            </div>
          </div>

          {/* Bottom Execution Console */}
          {consoleOpen && (
            <>
              <div
                onMouseDown={startConsoleResize}
                className="hidden lg:block h-[3px] bg-[#E2E2E2] dark:bg-[#262626] hover:bg-[#FF7849] cursor-row-resize transition-colors shrink-0"
                title="Drag to resize console"
              />
              <div
                style={
                  isDesktop
                    ? { height: consoleHeight, minHeight: consoleHeight, maxHeight: consoleHeight }
                    : undefined
                }
                className="border-t border-[#E2E2E2] dark:border-[#303030] lg:border-t-0 bg-[#FFFFFF] dark:bg-[#161616] flex flex-col flex-none min-h-[200px] min-w-0 overflow-hidden"
              >
                <div className="h-[32px] px-2 border-b border-[#E2E2E2] dark:border-[#2A2A2A] bg-[#F4F4F4] dark:bg-[#141414] flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-0.5 h-full">
                    <button
                      type="button"
                      onClick={() => setConsoleTab('compare')}
                      className={`relative h-full px-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                        consoleTab === 'compare'
                          ? 'text-[#141414] dark:text-[#F5F5F5]'
                          : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                      }`}
                    >
                      <Terminal className="w-3 h-3" />
                      Console & Output
                      {consoleTab === 'compare' && (
                        <motion.span
                          layoutId="console-active-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsoleTab('pipeline')}
                      className={`relative h-full px-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                        consoleTab === 'pipeline'
                          ? 'text-[#141414] dark:text-[#F5F5F5]'
                          : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                      }`}
                    >
                      <ListChecks className="w-3 h-3" />
                      Pipeline Log
                      {consoleTab === 'pipeline' && (
                        <motion.span
                          layoutId="console-active-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                        />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRunCompare}
                      disabled={running}
                      className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-mono text-[10.5px] text-[#FF7849] hover:bg-[#FF7849]/10"
                    >
                      <Play className="w-2.5 h-2.5" />
                      run both
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsoleOpen(false)}
                      title="Collapse console"
                      className="p-1 text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0">
                  {consoleTab === 'compare' ? (
                    <OutputComparisonPanel
                      testCases={testCases}
                      onChangeTestCases={setTestCases}
                      onRunCompare={handleRunCompare}
                      onRunSourceOnly={() => handleRunSingle('source')}
                      onRunTargetOnly={() => handleRunSingle('target')}
                      running={running}
                      compareResult={compareResult}
                      sourceRunOnly={sourceRunOnly}
                      targetRunOnly={targetRunOnly}
                      health={health}
                    />
                  ) : (
                    <div className="p-3.5 space-y-1.5 font-mono text-[11px]">
                      {!translation ? (
                        <p className="text-[#777777] dark:text-[#6E6E6E]">
                          Translate a program to inspect pipeline trace.
                        </p>
                      ) : (
                        translation.pipelineSteps.map((step, i) => (
                          <div key={i} className="flex items-center gap-2.5 py-1 border-b border-[#EBEBEB] dark:border-[#232323] last:border-b-0">
                            <span className="text-[#5BB98C] w-5 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                            <span className="text-[#222222] dark:text-[#E6E6E6]">{step}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Collapsible Right AI Explanation & Flowchart Side Panel */}
        {sideOpen && (
          <>
            <div
              onMouseDown={startSideResize}
              className="hidden lg:block w-[3px] bg-[#E2E2E2] dark:bg-[#262626] hover:bg-[#FF7849] cursor-col-resize transition-colors shrink-0"
              title="Drag to resize panel"
            />
            <aside
              style={
                isDesktop
                  ? { width: sideWidth, minWidth: sideWidth, maxWidth: sideWidth, flexBasis: sideWidth }
                  : undefined
              }
              className="w-full lg:flex-none border-t lg:border-t-0 border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] flex flex-col min-w-0 min-h-[280px] lg:min-h-0 overflow-hidden"
            >
              <div className="h-[34px] px-2 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#141414] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-0.5 h-full">
                  <button
                    type="button"
                    onClick={() => setSideTab('analysis')}
                    className={`relative h-full px-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                      sideTab === 'analysis'
                        ? 'text-[#141414] dark:text-[#F5F5F5]'
                        : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    <BrainCircuit className="w-3 h-3" />
                    AI Analysis
                    {sideTab === 'analysis' && (
                      <motion.span
                        layoutId="side-active-tab"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSideTab('flowchart')}
                    className={`relative h-full px-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                      sideTab === 'flowchart'
                        ? 'text-[#141414] dark:text-[#F5F5F5]'
                        : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    <GitBranch className="w-3 h-3" />
                    Flowchart
                    {sideTab === 'flowchart' && (
                      <motion.span
                        layoutId="side-active-tab"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF7849]"
                      />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSideOpen(false)}
                  title="Collapse side panel"
                  className="p-1 text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0">
                {sideTab === 'analysis' ? (
                  <AnalysisPanel
                    analysis={analysis}
                    translation={translation}
                    validation={translation?.validation || null}
                    onJumpToLine={(line) => sourceEditorRef.current?.revealLine(line)}
                  />
                ) : (
                  <FlowchartViewer
                    analysis={analysis}
                    onSelectLine={(line) => sourceEditorRef.current?.revealLine(line)}
                  />
                )}
              </div>
            </aside>
          </>
        )}
      </div>

      {/* 24px IDE Status Bar */}
      <footer className="h-6 border-t border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#111111] px-3 flex items-center justify-between gap-4 font-mono text-[10px] text-[#666666] dark:text-[#8A8A8A] shrink-0 overflow-hidden">
        <div className="flex items-center gap-3 shrink-0">
          <span>
            <span className="text-[#141414] dark:text-[#F5F5F5]">
              {LANGUAGE_MAP[effectiveSourceLang]?.defaultFileName}
            </span>{' '}
            →{' '}
            <span className="text-[#FF7849]">
              {LANGUAGE_MAP[targetLang]?.defaultFileName}
            </span>
          </span>
          <span className="hidden sm:inline">mode: {mode}</span>
          {translation?.isDemo && <span className="text-[#D8A35D]">DEMO REF</span>}
        </div>

        <button
          type="button"
          onClick={() => setStatusJoke((prev) => pickRandomJoke(prev))}
          title="Click for another dev joke"
          className="hidden xl:flex items-center gap-1.5 min-w-0 max-w-[520px] truncate text-[#777777] dark:text-[#787878] hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors"
        >
          <span className="text-[#FF7849] shrink-0">//</span>
          <span className="truncate">{statusJoke}</span>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          {health && (
            <span className="hidden md:inline-flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${health.execution?.available ? 'bg-[#5BB98C]' : 'bg-[#D8A35D]'}`} />
              sandbox: {health.execution?.backend ?? 'unavailable'}
            </span>
          )}
          {!health && (
            <span className="inline-flex items-center gap-1 text-[#D8A35D]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D8A35D]" />
              api: offline
            </span>
          )}
          <span className="hidden lg:inline">Ctrl+Enter translate</span>
        </div>
      </footer>

      <DownloadModal
        open={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
        sourceCode={sourceCode}
        sourceLanguage={effectiveSourceLang}
        targetCode={translatedCode}
        targetLanguage={targetLang}
        onNotify={pushToast}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
};
