export type LanguageId =
  | 'java'
  | 'python'
  | 'c'
  | 'cpp'
  | 'javascript'
  | 'typescript'
  | 'csharp'
  | 'php'
  | 'go'
  | 'rust';

export interface LanguageDefinition {
  id: LanguageId;
  name: string;
  shortName: string;
  extension: string;
  monacoId: string;
  color: string;
  commentSingle: string;
  defaultFileName: string;
  dockerImage: string;
  pistonLanguage: string;
  judge0Id: number;
  buildCommand?: string;
  runCommand: string;
  isCompiled: boolean;
  idioms: string;
}

/**
 * Extensible registry of supported programming languages.
 * Adding a new language only requires adding an entry here and
 * corresponding detector signatures / Docker runner metadata.
 */
export const LANGUAGES: Record<LanguageId, LanguageDefinition> = {
  java: {
    id: 'java',
    name: 'Java',
    shortName: 'Java',
    extension: '.java',
    monacoId: 'java',
    color: '#F89820',
    commentSingle: '//',
    defaultFileName: 'Main.java',
    dockerImage: 'eclipse-temurin:21-jdk-alpine',
    pistonLanguage: 'java',
    judge0Id: 91,
    buildCommand: 'javac Main.java',
    runCommand: 'java -Xmx96m Main',
    isCompiled: true,
    idioms: 'Use clear OOP structure with public class Main and main method, standard java.util collections, and try-with-resources for I/O.',
  },
  python: {
    id: 'python',
    name: 'Python',
    shortName: 'Py',
    extension: '.py',
    monacoId: 'python',
    color: '#3776AB',
    commentSingle: '#',
    defaultFileName: 'main.py',
    dockerImage: 'python:3.12-alpine',
    pistonLanguage: 'python',
    judge0Id: 100,
    runCommand: 'python3 main.py',
    isCompiled: false,
    idioms: 'Use PEP 8 naming (snake_case), list comprehensions where clear, f-strings, type hints when helpful, and idiomatic iteration.',
  },
  c: {
    id: 'c',
    name: 'C',
    shortName: 'C',
    extension: '.c',
    monacoId: 'c',
    color: '#A8B9CC',
    commentSingle: '//',
    defaultFileName: 'main.c',
    dockerImage: 'gcc:13-bookworm',
    pistonLanguage: 'c',
    judge0Id: 103,
    buildCommand: 'gcc -O2 -std=c17 main.c -o /tmp/app -lm',
    runCommand: '/tmp/app',
    isCompiled: true,
    idioms: 'Use standard C17 headers (stdio.h, stdlib.h, string.h, stdbool.h), explicit memory management, bounds-safe input parsing, and return 0 from main.',
  },
  cpp: {
    id: 'cpp',
    name: 'C++',
    shortName: 'C++',
    extension: '.cpp',
    monacoId: 'cpp',
    color: '#00599C',
    commentSingle: '//',
    defaultFileName: 'main.cpp',
    dockerImage: 'gcc:13-bookworm',
    pistonLanguage: 'cpp',
    judge0Id: 105,
    buildCommand: 'g++ -O2 -std=c++20 main.cpp -o /tmp/app',
    runCommand: '/tmp/app',
    isCompiled: true,
    idioms: 'Use modern C++20 with STL containers (std::vector, std::string, std::unordered_map), range-based for loops, auto, and std::cout/std::cin.',
  },
  javascript: {
    id: 'javascript',
    name: 'JavaScript',
    shortName: 'JS',
    extension: '.js',
    monacoId: 'javascript',
    color: '#F7DF1E',
    commentSingle: '//',
    defaultFileName: 'main.js',
    dockerImage: 'node:20-alpine',
    pistonLanguage: 'javascript',
    judge0Id: 102,
    runCommand: 'node main.js',
    isCompiled: false,
    idioms: 'Use modern ES2022 syntax (const/let, arrow functions, template literals, array methods), and fs.readFileSync(0, "utf8") when reading stdin in Node.',
  },
  typescript: {
    id: 'typescript',
    name: 'TypeScript',
    shortName: 'TS',
    extension: '.ts',
    monacoId: 'typescript',
    color: '#3178C6',
    commentSingle: '//',
    defaultFileName: 'main.ts',
    dockerImage: 'node:22-alpine',
    pistonLanguage: 'typescript',
    judge0Id: 101,
    runCommand: 'node --experimental-strip-types main.ts',
    isCompiled: true,
    idioms: 'Use strict TypeScript types, interfaces/type aliases, explicit function signatures, and clean ES2022 constructs.',
  },
  csharp: {
    id: 'csharp',
    name: 'C#',
    shortName: 'C#',
    extension: '.cs',
    monacoId: 'csharp',
    color: '#512BD4',
    commentSingle: '//',
    defaultFileName: 'Program.cs',
    dockerImage: 'mcr.microsoft.com/dotnet/sdk:8.0-alpine',
    pistonLanguage: 'csharp',
    judge0Id: 51,
    buildCommand: 'dotnet build -c Release -o /tmp/out',
    runCommand: 'dotnet /tmp/out/app.dll',
    isCompiled: true,
    idioms: 'Use PascalCase methods, System.Collections.Generic, LINQ where readable, string interpolation, and clean class Program with static void Main.',
  },
  php: {
    id: 'php',
    name: 'PHP',
    shortName: 'PHP',
    extension: '.php',
    monacoId: 'php',
    color: '#777BB4',
    commentSingle: '//',
    defaultFileName: 'main.php',
    dockerImage: 'php:8.3-cli-alpine',
    pistonLanguage: 'php',
    judge0Id: 98,
    runCommand: 'php main.php',
    isCompiled: false,
    idioms: 'Start with <?php and declare(strict_types=1); where appropriate, use typed parameters/returns, standard array helpers, and PHP_EOL for output.',
  },
  go: {
    id: 'go',
    name: 'Go',
    shortName: 'Go',
    extension: '.go',
    monacoId: 'go',
    color: '#00ADD8',
    commentSingle: '//',
    defaultFileName: 'main.go',
    dockerImage: 'golang:1.22-alpine',
    pistonLanguage: 'go',
    judge0Id: 107,
    buildCommand: 'go build -o /tmp/app main.go',
    runCommand: '/tmp/app',
    isCompiled: true,
    idioms: 'Use package main, fmt/bufio for I/O, slices and maps, explicit error handling, short variable declarations (:=), and gofmt formatting.',
  },
  rust: {
    id: 'rust',
    name: 'Rust',
    shortName: 'Rust',
    extension: '.rs',
    monacoId: 'rust',
    color: '#DEA584',
    commentSingle: '//',
    defaultFileName: 'main.rs',
    dockerImage: 'rust:1.78-alpine',
    pistonLanguage: 'rust',
    judge0Id: 108,
    buildCommand: 'rustc -O main.rs -o /tmp/app',
    runCommand: '/tmp/app',
    isCompiled: true,
    idioms: 'Use fn main(), snake_case, immutable bindings by default, iterators, Option/Result, std::io for stdin, and println! macro.',
  },
};

export const LANGUAGE_LIST: LanguageDefinition[] = Object.values(LANGUAGES);
export const LANGUAGE_IDS: LanguageId[] = Object.keys(LANGUAGES) as LanguageId[];

export function isValidLanguageId(value: string): value is LanguageId {
  return value in LANGUAGES;
}
