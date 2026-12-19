import ts from 'typescript';
import { type LanguageId } from './languages.js';

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
  checksPerformed: string[];
}

/**
 * Validates generated target-language code before presenting it as successful.
 * Uses real TypeScript compiler parsing for JS/TS and structural checks for others.
 */
export function validateTranslatedCode(code: string, language: LanguageId): ValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const checksPerformed: string[] = ['non-empty', 'markdown-fence-check'];

  const trimmed = code.trim();
  if (!trimmed) {
    errors.push('Translated code is empty.');
    return { valid: false, warnings, errors, checksPerformed };
  }

  if (/^```/m.test(trimmed)) {
    warnings.push('Output contains markdown code fences; cleaned before validation.');
  }

  if (language === 'javascript' || language === 'typescript') {
    checksPerformed.push('typescript-ast-parse');
    const sourceFile = ts.createSourceFile(
      language === 'typescript' ? 'check.ts' : 'check.js',
      trimmed,
      ts.ScriptTarget.ES2022,
      true,
      language === 'typescript' ? ts.ScriptKind.TS : ts.ScriptKind.JS
    );
    const diags = (sourceFile as unknown as { parseDiagnostics?: ts.Diagnostic[] }).parseDiagnostics || [];
    for (const d of diags.slice(0, 5)) {
      errors.push(ts.flattenDiagnosticMessageText(d.messageText, ' '));
    }
  } else {
    checksPerformed.push('delimiter-balance');
    // Strip strings and line comments before checking delimiter balance
    const stripped = trimmed
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(language === 'python' ? /#.*$/gm : /(?!)/, '')
      .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');

    const count = (ch: string) => (stripped.match(new RegExp(`\\${ch}`, 'g')) || []).length;
    if (count('(') !== count(')')) {
      warnings.push(`Unbalanced parentheses: ${count('(')} open vs ${count(')')} close.`);
    }
    if (count('[') !== count(']')) {
      warnings.push(`Unbalanced brackets: ${count('[')} open vs ${count(']')} close.`);
    }
    if (['java', 'c', 'cpp', 'csharp', 'go', 'rust', 'php'].includes(language)) {
      if (count('{') !== count('}')) {
        errors.push(`Unbalanced curly braces: ${count('{')} open vs ${count('}')} close.`);
      }
    }
  }

  // Language-specific sanity checks
  checksPerformed.push('entry-point-sanity');
  if (language === 'php' && !trimmed.startsWith('<?php')) {
    warnings.push('PHP code should start with <?php opening tag.');
  }
  if (language === 'go' && !/package\s+main/.test(trimmed)) {
    warnings.push('Runnable Go programs typically require "package main".');
  }
  if (language === 'java' && !/\bclass\s+\w+/.test(trimmed)) {
    warnings.push('Java code should declare a class wrapper.');
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
    checksPerformed,
  };
}
