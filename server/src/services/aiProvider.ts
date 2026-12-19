import { config, resolveActiveAIProvider, type ActiveAIProvider } from '../config.js';
import { LANGUAGES, type LanguageId } from './languages.js';
import type { CodeAnalysis } from './analyzer.js';

export type TranslationMode = 'logic' | 'native' | 'optimized';

export interface AITranslationInput {
  sourceCode: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode: TranslationMode;
  staticAnalysis: CodeAnalysis;
}

export interface AITranslationOutput {
  translatedCode: string;
  explanation: string;
  keyChanges: string[];
  complexityNotes: string;
  behaviorNotes: string;
  suggestedTests: Array<{ label: string; stdin: string; expectedOutput?: string }>;
  provider: ActiveAIProvider;
  model: string;
}

export class AIProviderError extends Error {
  code: 'AI_NOT_CONFIGURED' | 'AI_PROVIDER_ERROR' | 'AI_PARSE_ERROR';
  statusCode: number;

  constructor(
    message: string,
    code: 'AI_NOT_CONFIGURED' | 'AI_PROVIDER_ERROR' | 'AI_PARSE_ERROR',
    statusCode = 502
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

const MODE_INSTRUCTIONS: Record<TranslationMode, string> = {
  logic:
    'MODE: LOGIC PRESERVATION. Preserve the original algorithm, control flow, data structures, edge-case handling, and exact output formatting as closely as possible in the target language.',
  native:
    'MODE: NATIVE TRANSLATION. Convert the code into clean, idiomatic target-language code following established community conventions, standard library helpers, and naming styles while preserving identical behavior and output.',
  optimized:
    'MODE: OPTIMIZED TRANSLATION. Produce cleaner, faster, or more memory-efficient code using better data structures or algorithms where beneficial, while strictly preserving identical observable behavior and output.',
};

function buildPrompts(input: AITranslationInput): { system: string; user: string } {
  const src = LANGUAGES[input.sourceLanguage];
  const tgt = LANGUAGES[input.targetLanguage];

  const system = `You are CodeVerse, an expert compiler engineer and polyglot software architect.
Your job is to translate programs across programming languages while strictly preserving runtime behavior, edge cases, and stdout formatting.

You MUST respond with ONLY a valid JSON object matching this exact schema (no markdown fences, no extra prose):
{
  "translatedCode": "string (complete runnable code in target language, no markdown fences)",
  "explanation": "string (concise technical explanation of how the source logic maps to target)",
  "keyChanges": ["string (3-5 concrete translation decisions)"],
  "complexityNotes": "string (time and space complexity comparison)",
  "behaviorNotes": "string (any subtle language differences handled, e.g. integer division, overflow, I/O)",
  "suggestedTests": [
    { "label": "string", "stdin": "string", "expectedOutput": "string (optional)" }
  ]
}

Rules:
- Produce complete, self-contained, executable code (include necessary imports, main entry point for compiled languages, <?php tag for PHP, package main for Go).
- Never omit error-free edge cases or silently change stdout formatting.
- Follow the requested target-language conventions: ${tgt.idioms}`;

  const user = `Translate the following ${src.name} program to ${tgt.name}.
${MODE_INSTRUCTIONS[input.mode]}

Static Pre-Analysis Summary:
- Purpose: ${input.staticAnalysis.purpose}
- Functions: ${input.staticAnalysis.functions.map((f) => f.name).join(', ') || 'none'}
- Loops: ${input.staticAnalysis.controlFlow.loops.length}, Conditionals: ${input.staticAnalysis.controlFlow.conditionals.length}
- Dependencies: ${input.staticAnalysis.dependencies.join(', ') || 'none'}
- Intermediate Representation:
${input.staticAnalysis.intermediateRepresentation.slice(0, 15).map((l) => `  ${l}`).join('\n') || '  (sequential statements)'}

SOURCE CODE (${src.name}):
\`\`\`${src.id}
${input.sourceCode}
\`\`\`

Respond with ONLY the raw JSON object.`;

  return { system, user };
}

function stripMarkdownFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json|[\w+-]+)?\s*\n([\s\S]*?)\n```$/);
  return match ? match[1].trim() : trimmed;
}

function parseAIJson(rawText: string, provider: ActiveAIProvider, model: string): AITranslationOutput {
  const cleaned = stripMarkdownFences(rawText);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    // Try extracting the first JSON object
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        throw new AIProviderError(
          `The ${provider} model returned a malformed JSON payload. Please retry.`,
          'AI_PARSE_ERROR',
          502
        );
      }
    } else {
      throw new AIProviderError(
        `The ${provider} model did not return structured JSON. Please retry.`,
        'AI_PARSE_ERROR',
        502
      );
    }
  }

  const rawCode = typeof parsed.translatedCode === 'string' ? stripMarkdownFences(parsed.translatedCode) : '';
  if (!rawCode.trim()) {
    throw new AIProviderError('AI provider returned empty translatedCode.', 'AI_PARSE_ERROR', 502);
  }

  return {
    translatedCode: rawCode,
    explanation: typeof parsed.explanation === 'string' ? parsed.explanation : 'Translated preserving core logic.',
    keyChanges: Array.isArray(parsed.keyChanges)
      ? parsed.keyChanges.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : [],
    complexityNotes: typeof parsed.complexityNotes === 'string' ? parsed.complexityNotes : '',
    behaviorNotes: typeof parsed.behaviorNotes === 'string' ? parsed.behaviorNotes : '',
    suggestedTests: Array.isArray(parsed.suggestedTests)
      ? parsed.suggestedTests
          .filter((x): x is { label: string; stdin: string; expectedOutput?: string } => typeof x === 'object' && x !== null && 'label' in x)
          .slice(0, 4)
      : [],
    provider,
    model,
  };
}

async function callGemini(system: string, user: string, model: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.ai.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AIProviderError(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`, 'AI_PROVIDER_ERROR', 502);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  system: string,
  user: string
): Promise<string> {
  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.15,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AIProviderError(`LLM API error (${res.status}): ${errText.slice(0, 240)}`, 'AI_PROVIDER_ERROR', 502);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content || '';
}

async function callAnthropic(system: string, user: string, model: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.ai.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      temperature: 0.15,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AIProviderError(`Anthropic API error (${res.status}): ${errText.slice(0, 240)}`, 'AI_PROVIDER_ERROR', 502);
  }
  const data = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  return data.content?.find((c) => c.type === 'text')?.text || '';
}

export async function translateWithAI(input: AITranslationInput): Promise<AITranslationOutput> {
  const { provider, model } = resolveActiveAIProvider();

  if (provider === 'none') {
    throw new AIProviderError(
      'No AI API key is configured on the server. Add GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, or LLM_BASE_URL to your .env file, or explicitly enable Demo Mode to explore sample translations.',
      'AI_NOT_CONFIGURED',
      503
    );
  }

  const { system, user } = buildPrompts(input);
  let rawText = '';

  if (provider === 'gemini') {
    rawText = await callGemini(system, user, model);
  } else if (provider === 'openai') {
    rawText = await callOpenAICompatible('https://api.openai.com/v1', config.ai.openaiApiKey, model, system, user);
  } else if (provider === 'anthropic') {
    rawText = await callAnthropic(system, user, model);
  } else if (provider === 'openai-compatible') {
    rawText = await callOpenAICompatible(config.ai.customBaseUrl, config.ai.customApiKey, model, system, user);
  }

  return parseAIJson(rawText, provider, model);
}
