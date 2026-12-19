import JSZip from 'jszip';
import { LANGUAGE_MAP } from '../data/languages';
import type { LanguageId } from '../types';

const SUGGESTED_BASE_NAMES: Record<LanguageId, string> = {
  java: 'Main',
  python: 'main',
  c: 'program',
  cpp: 'program',
  javascript: 'main',
  typescript: 'main',
  csharp: 'Program',
  php: 'main',
  go: 'main',
  rust: 'main',
};

/**
 * Suggests a sensible filename from the language and optionally the code
 * (e.g., extracting `public class Foo` for Java).
 */
export function suggestFileName(language: LanguageId, code?: string): string {
  const def = LANGUAGE_MAP[language];
  const ext = def?.extension || '.txt';

  if (language === 'java' && code) {
    const match = code.match(/\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
    if (match?.[1]) {
      return `${match[1]}${ext}`;
    }
  }

  if (language === 'csharp' && code) {
    const match = code.match(/\bclass\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
    if (match?.[1]) {
      return `${match[1]}${ext}`;
    }
  }

  const base = SUGGESTED_BASE_NAMES[language] || 'main';
  return `${base}${ext}`;
}

/**
 * Sanitizes a user-edited filename for Windows, macOS, Linux, and mobile browsers,
 * guaranteeing the correct extension for the specified language.
 */
export function finalizeFileName(rawName: string, language: LanguageId): string {
  const ext = LANGUAGE_MAP[language]?.extension || '.txt';
  let cleaned = rawName
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\.+$/, '');

  if (!cleaned) {
    return `${SUGGESTED_BASE_NAMES[language] || 'main'}${ext}`;
  }

  // Strip any mismatched extension from known languages or trailing dot-extension
  if (!cleaned.toLowerCase().endsWith(ext.toLowerCase())) {
    const withoutOtherExt = cleaned.replace(/\.[A-Za-z0-9]{1,8}$/, '');
    cleaned = `${withoutOtherExt || SUGGESTED_BASE_NAMES[language] || 'main'}${ext}`;
  }

  return cleaned;
}

/**
 * Triggers a native browser Blob download that works reliably on desktop and mobile browsers.
 * Delays URL revocation so iOS Safari / Android Chrome can read the blob before cleanup.
 */
function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Downloads raw source code as UTF-8 encoded text preserving exact formatting and line endings.
 */
export function downloadCodeFile(code: string, rawFileName: string, language: LanguageId): string {
  const filename = finalizeFileName(rawFileName, language);
  const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * Downloads both source and translated files packaged inside a single UTF-8 ZIP archive.
 */
export async function downloadFilesAsZip(params: {
  sourceCode: string;
  sourceFileName: string;
  sourceLanguage: LanguageId;
  targetCode: string;
  targetFileName: string;
  targetLanguage: LanguageId;
  zipName?: string;
}): Promise<{ zipFileName: string; sourceFile: string; targetFile: string }> {
  const sourceFile = finalizeFileName(params.sourceFileName, params.sourceLanguage);
  let targetFile = finalizeFileName(params.targetFileName, params.targetLanguage);

  // Avoid name collision when source and target share the same language and name
  if (sourceFile.toLowerCase() === targetFile.toLowerCase()) {
    const ext = LANGUAGE_MAP[params.targetLanguage]?.extension || '.txt';
    const base = targetFile.slice(0, -ext.length);
    targetFile = `${base}_translated${ext}`;
  }

  const zip = new JSZip();
  zip.file(sourceFile, params.sourceCode);
  zip.file(targetFile, params.targetCode);

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const safeZipBase = (params.zipName || `codeverse-${params.sourceLanguage}-to-${params.targetLanguage}`)
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\.zip$/i, '');
  const zipFileName = `${safeZipBase || 'codeverse-export'}.zip`;

  triggerBlobDownload(blob, zipFileName);
  return { zipFileName, sourceFile, targetFile };
}

/**
 * Downloads both source and translated files separately (with a short gap for browser download managers).
 */
export function downloadBothSeparately(params: {
  sourceCode: string;
  sourceFileName: string;
  sourceLanguage: LanguageId;
  targetCode: string;
  targetFileName: string;
  targetLanguage: LanguageId;
}): { sourceFile: string; targetFile: string } {
  const sourceFile = downloadCodeFile(params.sourceCode, params.sourceFileName, params.sourceLanguage);
  const targetRaw =
    finalizeFileName(params.sourceFileName, params.sourceLanguage).toLowerCase() ===
    finalizeFileName(params.targetFileName, params.targetLanguage).toLowerCase()
      ? `${finalizeFileName(params.targetFileName, params.targetLanguage).replace(/\.[^.]+$/, '')}_translated`
      : params.targetFileName;
  const targetFile = finalizeFileName(targetRaw, params.targetLanguage);

  setTimeout(() => {
    downloadCodeFile(params.targetCode, targetFile, params.targetLanguage);
  }, 300);

  return { sourceFile, targetFile };
}

export function getByteSizeLabel(text: string): string {
  const bytes = new Blob([text]).size;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
