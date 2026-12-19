import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Copy, FileArchive, Files, FileCode2, Check, Loader2 } from 'lucide-react';
import { LANGUAGE_MAP } from '../data/languages';
import {
  downloadBothSeparately,
  downloadCodeFile,
  downloadFilesAsZip,
  finalizeFileName,
  getByteSizeLabel,
  suggestFileName,
} from '../utils/download';
import type { LanguageId } from '../types';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
  sourceCode: string;
  sourceLanguage: LanguageId;
  targetCode: string;
  targetLanguage: LanguageId;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  open,
  onClose,
  sourceCode,
  sourceLanguage,
  targetCode,
  targetLanguage,
  onNotify,
}) => {
  const [targetName, setTargetName] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    if (open) {
      setTargetName(suggestFileName(targetLanguage, targetCode));
      setSourceName(suggestFileName(sourceLanguage, sourceCode));
      setCopied(false);
    }
  }, [open, sourceLanguage, targetLanguage, sourceCode, targetCode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const hasSource = sourceCode.trim().length > 0;
  const hasTarget = targetCode.trim().length > 0;

  const finalTarget = finalizeFileName(targetName, targetLanguage);
  const finalSource = finalizeFileName(sourceName, sourceLanguage);

  const targetLines = targetCode ? targetCode.split(/\r?\n/).length : 0;
  const sourceLines = sourceCode ? sourceCode.split(/\r?\n/).length : 0;

  const handleDownloadTarget = () => {
    if (!hasTarget) {
      onNotify('error', 'No translated code in the editor to download.');
      return;
    }
    const saved = downloadCodeFile(targetCode, targetName, targetLanguage);
    onNotify('success', `Downloaded ${saved} (${getByteSizeLabel(targetCode)})`);
  };

  const handleDownloadSource = () => {
    if (!hasSource) {
      onNotify('error', 'No source code in the editor to download.');
      return;
    }
    const saved = downloadCodeFile(sourceCode, sourceName, sourceLanguage);
    onNotify('success', `Downloaded ${saved} (${getByteSizeLabel(sourceCode)})`);
  };

  const handleDownloadBoth = () => {
    if (!hasSource || !hasTarget) {
      onNotify('error', 'Both source and translated code are required.');
      return;
    }
    const res = downloadBothSeparately({
      sourceCode,
      sourceFileName: sourceName,
      sourceLanguage,
      targetCode,
      targetFileName: targetName,
      targetLanguage,
    });
    onNotify('success', `Downloading ${res.sourceFile} and ${res.targetFile}`);
  };

  const handleDownloadZip = async () => {
    if (!hasSource || !hasTarget) {
      onNotify('error', 'Both source and translated code are required to create a ZIP.');
      return;
    }
    setZipping(true);
    try {
      const base = finalTarget.replace(/\.[^.]+$/, '');
      const res = await downloadFilesAsZip({
        sourceCode,
        sourceFileName: sourceName,
        sourceLanguage,
        targetCode,
        targetFileName: targetName,
        targetLanguage,
        zipName: `codeverse-${base}`,
      });
      onNotify('success', `Downloaded ${res.zipFileName} (${res.sourceFile}, ${res.targetFile})`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to create ZIP archive.');
    } finally {
      setZipping(false);
    }
  };

  const handleCopyTarget = async () => {
    if (!hasTarget) return;
    try {
      await navigator.clipboard.writeText(targetCode);
      setCopied(true);
      onNotify('success', 'Copied latest translated code.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard access denied.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[460px] rounded-[6px] border border-[#DCDCDC] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] text-[#141414] dark:text-[#F5F5F5] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Header */}
        <div className="h-11 px-4 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#141414] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-[#FF7849]" />
            <h2 id="download-modal-title" className="text-[13px] font-semibold">
              Export Source Files
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1 rounded-[3px] text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Translated File Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="target-filename" className="font-mono uppercase tracking-wider text-[#FF7849]">
                Translated ({LANGUAGE_MAP[targetLanguage]?.name})
              </label>
              <span className="font-mono text-[#777777] dark:text-[#6E6E6E]">
                {hasTarget ? `${targetLines} lines · ${getByteSizeLabel(targetCode)}` : 'empty'}
              </span>
            </div>
            <div className="flex items-center rounded-[4px] border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#101010] focus-within:border-[#FF7849] overflow-hidden">
              <input
                id="target-filename"
                type="text"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder={suggestFileName(targetLanguage)}
                className="flex-1 px-3 py-2 bg-transparent font-mono text-[12.5px] text-[#141414] dark:text-[#F5F5F5] outline-none min-w-0"
              />
              <span className="px-2.5 py-2 border-l border-[#E2E2E2] dark:border-[#262626] bg-[#F4F4F4] dark:bg-[#1B1B1B] font-mono text-[11px] text-[#666666] dark:text-[#929292] shrink-0">
                {LANGUAGE_MAP[targetLanguage]?.extension}
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E]">
              Saves as: <span className="text-[#141414] dark:text-[#CFCFCF]">{finalTarget}</span> (UTF-8)
            </p>
          </div>

          {/* Source File Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="source-filename" className="font-mono uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                Source ({LANGUAGE_MAP[sourceLanguage]?.name})
              </label>
              <span className="font-mono text-[#777777] dark:text-[#6E6E6E]">
                {hasSource ? `${sourceLines} lines · ${getByteSizeLabel(sourceCode)}` : 'empty'}
              </span>
            </div>
            <div className="flex items-center rounded-[4px] border border-[#DCDCDC] dark:border-[#303030] bg-white dark:bg-[#101010] focus-within:border-[#FF7849] overflow-hidden">
              <input
                id="source-filename"
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder={suggestFileName(sourceLanguage)}
                className="flex-1 px-3 py-2 bg-transparent font-mono text-[12.5px] text-[#141414] dark:text-[#F5F5F5] outline-none min-w-0"
              />
              <span className="px-2.5 py-2 border-l border-[#E2E2E2] dark:border-[#262626] bg-[#F4F4F4] dark:bg-[#1B1B1B] font-mono text-[11px] text-[#666666] dark:text-[#929292] shrink-0">
                {LANGUAGE_MAP[sourceLanguage]?.extension}
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E]">
              Saves as: <span className="text-[#141414] dark:text-[#CFCFCF]">{finalSource}</span> (UTF-8)
            </p>
          </div>

          {/* Primary Download Button */}
          <button
            type="button"
            onClick={handleDownloadTarget}
            disabled={!hasTarget}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[4px] text-[12.5px] ide-btn-primary disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            Download {finalTarget}
          </button>

          {/* Secondary Export Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadSource}
              disabled={!hasSource}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-[12px] font-medium ide-btn-secondary disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5 text-[#929292]" />
              Download Source
            </button>

            <button
              type="button"
              onClick={handleCopyTarget}
              disabled={!hasTarget}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-[12px] font-medium ide-btn-secondary disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#5BB98C]" /> : <Copy className="w-3.5 h-3.5 text-[#929292]" />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>

            <button
              type="button"
              onClick={handleDownloadBoth}
              disabled={!hasSource || !hasTarget}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-[12px] font-medium ide-btn-secondary disabled:opacity-40"
            >
              <Files className="w-3.5 h-3.5 text-[#929292]" />
              Download Both
            </button>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={!hasSource || !hasTarget || zipping}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-[12px] font-medium ide-btn-secondary disabled:opacity-40"
            >
              {zipping ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF7849]" />
              ) : (
                <FileArchive className="w-3.5 h-3.5 text-[#FF7849]" />
              )}
              Download as ZIP
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <div className="px-4 py-2.5 border-t border-[#EBEBEB] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#141414] font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E]">
          Exports live editor contents directly via Blob/URL · formatting preserved
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
