import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import Editor, { type OnMount, type BeforeMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';

export interface MonacoEditorHandle {
  format: () => void;
  focus: () => void;
  revealLine: (line: number) => void;
}

export type EditorThemeId = 'codeverse-dark' | 'vs-dark' | 'hc-black' | 'codeverse-light';

interface MonacoCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  theme: EditorThemeId;
  readOnly?: boolean;
  onShortcutTranslate?: () => void;
  height?: string;
}

let themesRegistered = false;

const registerCustomThemes: BeforeMount = (monaco) => {
  if (themesRegistered) return;
  themesRegistered = true;

  monaco.editor.defineTheme('codeverse-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'E6E6E6', background: '101010' },
      { token: 'comment', foreground: '686868', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'FF8C61' },
      { token: 'storage', foreground: 'FF8C61' },
      { token: 'type', foreground: 'D8A35D' },
      { token: 'type.identifier', foreground: 'D8A35D' },
      { token: 'string', foreground: '8CC084' },
      { token: 'string.escape', foreground: 'D8A35D' },
      { token: 'number', foreground: 'D8A35D' },
      { token: 'constant', foreground: 'D8A35D' },
      { token: 'variable', foreground: 'E6E6E6' },
      { token: 'identifier', foreground: 'E6E6E6' },
      { token: 'function', foreground: 'F5F5F5' },
      { token: 'delimiter', foreground: '929292' },
      { token: 'operator', foreground: 'B8B8B8' },
      { token: 'tag', foreground: 'FF8C61' },
      { token: 'attribute.name', foreground: 'D8A35D' },
    ],
    colors: {
      'editor.background': '#101010',
      'editor.foreground': '#E6E6E6',
      'editor.lineHighlightBackground': '#181818',
      'editor.lineHighlightBorder': '#181818',
      'editor.selectionBackground': '#FF784933',
      'editor.inactiveSelectionBackground': '#30303080',
      'editorCursor.foreground': '#FF7849',
      'editorLineNumber.foreground': '#4D4D4D',
      'editorLineNumber.activeForeground': '#929292',
      'editorIndentGuide.background1': '#1F1F1F',
      'editorIndentGuide.activeBackground1': '#363636',
      'editorGutter.background': '#101010',
      'editorWidget.background': '#161616',
      'editorWidget.border': '#303030',
      'editorBracketMatch.background': '#FF784922',
      'editorBracketMatch.border': '#FF784966',
      'scrollbarSlider.background': '#30303066',
      'scrollbarSlider.hoverBackground': '#45454588',
      'scrollbarSlider.activeBackground': '#555555AA',
    },
  });

  monaco.editor.defineTheme('codeverse-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: '1A1A1A', background: 'FFFFFF' },
      { token: 'comment', foreground: '8C8C8C', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'C84B1E' },
      { token: 'storage', foreground: 'C84B1E' },
      { token: 'type', foreground: '8F5F1A' },
      { token: 'string', foreground: '2F7A4D' },
      { token: 'number', foreground: '8F5F1A' },
      { token: 'operator', foreground: '555555' },
      { token: 'delimiter', foreground: '666666' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#1A1A1A',
      'editor.lineHighlightBackground': '#F6F6F6',
      'editor.selectionBackground': '#FF78492E',
      'editorCursor.foreground': '#E85D2A',
      'editorLineNumber.foreground': '#B5B5B5',
      'editorLineNumber.activeForeground': '#555555',
      'editorGutter.background': '#FFFFFF',
      'editorIndentGuide.background1': '#EFEFEF',
    },
  });
};

export const MonacoCodeEditor = forwardRef<MonacoEditorHandle, MonacoCodeEditorProps>(
  ({ value, onChange, language, theme, readOnly = false, onShortcutTranslate, height = '100%' }, ref) => {
    const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);

    const handleMount: OnMount = (editor, monaco) => {
      editorRef.current = editor;

      if (onShortcutTranslate) {
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          onShortcutTranslate();
        });
      }
    };

    useImperativeHandle(ref, () => ({
      format: () => {
        const ed = editorRef.current;
        if (!ed) return;
        const action = ed.getAction('editor.action.formatDocument');
        if (action) {
          action.run().catch(() => {});
        }
      },
      focus: () => editorRef.current?.focus(),
      revealLine: (line: number) => {
        const ed = editorRef.current;
        if (!ed) return;
        ed.revealLineInCenter(line);
        ed.setPosition({ lineNumber: line, column: 1 });
        ed.focus();
      },
    }));

    return (
      <div className="w-full h-full overflow-hidden">
        <Editor
          height={height}
          language={language}
          value={value}
          theme={theme}
          beforeMount={registerCustomThemes}
          onChange={(val) => onChange(val ?? '')}
          onMount={handleMount}
          loading={
            <div className="h-full w-full flex items-center justify-center bg-white dark:bg-[#101010] text-xs text-[#929292] font-mono">
              Initializing editor...
            </div>
          }
          options={{
            readOnly,
            fontSize: 13,
            lineHeight: 21,
            fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
            fontLigatures: false,
            lineNumbers: 'on',
            lineNumbersMinChars: 3,
            glyphMargin: false,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            autoIndent: 'full',
            folding: true,
            tabSize: 4,
            wordWrap: 'off',
            padding: { top: 12, bottom: 12 },
            smoothScrolling: true,
            cursorBlinking: 'solid',
            cursorStyle: 'line',
            renderLineHighlight: 'line',
            bracketPairColorization: { enabled: false },
            guides: { indentation: true, bracketPairs: false },
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            scrollbar: {
              verticalScrollbarSize: 7,
              horizontalScrollbarSize: 7,
            },
          }}
        />
      </div>
    );
  }
);

MonacoCodeEditor.displayName = 'MonacoCodeEditor';
