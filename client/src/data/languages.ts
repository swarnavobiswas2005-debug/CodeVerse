import type { LanguageDefinition, LanguageId } from '../types';

export const LANGUAGES: LanguageDefinition[] = [
  { id: 'java', name: 'Java', shortName: 'Java', extension: '.java', monacoId: 'java', color: '#F89820', defaultFileName: 'Main.java', isCompiled: true },
  { id: 'python', name: 'Python', shortName: 'Py', extension: '.py', monacoId: 'python', color: '#3776AB', defaultFileName: 'main.py', isCompiled: false },
  { id: 'c', name: 'C', shortName: 'C', extension: '.c', monacoId: 'c', color: '#A8B9CC', defaultFileName: 'main.c', isCompiled: true },
  { id: 'cpp', name: 'C++', shortName: 'C++', extension: '.cpp', monacoId: 'cpp', color: '#00599C', defaultFileName: 'main.cpp', isCompiled: true },
  { id: 'javascript', name: 'JavaScript', shortName: 'JS', extension: '.js', monacoId: 'javascript', color: '#F7DF1E', defaultFileName: 'main.js', isCompiled: false },
  { id: 'typescript', name: 'TypeScript', shortName: 'TS', extension: '.ts', monacoId: 'typescript', color: '#3178C6', defaultFileName: 'main.ts', isCompiled: true },
  { id: 'csharp', name: 'C#', shortName: 'C#', extension: '.cs', monacoId: 'csharp', color: '#929292', defaultFileName: 'Program.cs', isCompiled: true },
  { id: 'php', name: 'PHP', shortName: 'PHP', extension: '.php', monacoId: 'php', color: '#8892BF', defaultFileName: 'main.php', isCompiled: false },
  { id: 'go', name: 'Go', shortName: 'Go', extension: '.go', monacoId: 'go', color: '#00ADD8', defaultFileName: 'main.go', isCompiled: true },
  { id: 'rust', name: 'Rust', shortName: 'Rs', extension: '.rs', monacoId: 'rust', color: '#DEA584', defaultFileName: 'main.rs', isCompiled: true },
];

export const LANGUAGE_MAP: Record<LanguageId, LanguageDefinition> = Object.fromEntries(
  LANGUAGES.map((l) => [l.id, l])
) as Record<LanguageId, LanguageDefinition>;

export function getLanguageByExtension(filename: string): LanguageId | null {
  const lower = filename.toLowerCase();
  const found = LANGUAGES.find((l) => lower.endsWith(l.extension));
  return found ? found.id : null;
}

export function getLanguageName(id: string): string {
  if (id === 'auto') return 'Auto Detect';
  return LANGUAGE_MAP[id as LanguageId]?.name ?? id.toUpperCase();
}
