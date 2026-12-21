import { readFileSync } from 'node:fs';
import type { TokenUsage, TranslatableItem } from './cost.ts';

export interface Glossary {
  doNotTranslate: string[];
  preferredTerms: Record<string, string>;
  styleRules: string[];
}

export interface TranslationBatchResult {
  translations: Record<string, string>;
  usage: TokenUsage;
}

export function loadGlossary(path: string): Glossary {
  return JSON.parse(readFileSync(path, 'utf8')) as Glossary;
}

export function buildSystemPrompt(glossary: Glossary): string {
  const terms = Object.entries(glossary.preferredTerms)
    .map(([en, ja]) => `- ${en} => ${ja}`)
    .join('\n');

  return [
    'You are a technical documentation translator translating Exact (expo/exact) documentation from English to Japanese.',
    '',
    'Rules:',
    ...glossary.styleRules.map((r) => `- ${r}`),
    `- Do NOT translate these proper nouns or identifiers: ${glossary.doNotTranslate.join(', ')}`,
    '',
    'Preferred terminology:',
    terms,
    '',
    'Output format:',
    'Return ONLY a valid JSON object mapping each numeric string key ("0", "1", ...) to its Japanese translation string:',
    '{ "translations": { "0": "<japanese markdown>", "1": "<japanese markdown>" } }',
    'Preserve every key exactly. Do not add explanations outside JSON.',
  ].join('\n');
}

export function chunkItems(items: readonly TranslatableItem[], maxChars = 6000): TranslatableItem[][] {
  const batches: TranslatableItem[][] = [];
  let cur: TranslatableItem[] = [];
  let curChars = 0;

  for (const item of items) {
    if (cur.length > 0 && curChars + item.text.length > maxChars) {
      batches.push(cur);
      cur = [item];
      curChars = item.text.length;
    } else {
      cur.push(item);
      curChars += item.text.length;
    }
  }
  if (cur.length > 0) batches.push(cur);
  return batches;
}

export function buildUserPayload(items: readonly TranslatableItem[]): string {
  // Use short numeric indices on the wire instead of 64-char SHA-256 hashes to save ~25-35% tokens.
  const payload: Record<string, string> = {};
  for (let idx = 0; idx < items.length; idx++) {
    payload[String(idx)] = items[idx].text;
  }
  return JSON.stringify({ items: payload }, null, 2);
}

export function parseJsonTranslations(
  rawText: string,
  expectedHashes: readonly string[],
): Record<string, string> {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const parsed = JSON.parse(cleaned) as { translations?: Record<string, unknown> } & Record<string, unknown>;
  const map = parsed.translations && typeof parsed.translations === 'object' ? parsed.translations : parsed;

  const out: Record<string, string> = {};
  for (let idx = 0; idx < expectedHashes.length; idx++) {
    const hash = expectedHashes[idx];
    const val = map[String(idx)] ?? map[hash];
    if (typeof val === 'string' && val.trim().length > 0) {
      out[hash] = val.trim();
    }
  }
  return out;
}

export async function translateBatchGemini(
  items: readonly TranslatableItem[],
  model: string,
  glossary: Glossary,
): Promise<TranslationBatchResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is required for --provider gemini');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: buildSystemPrompt(glossary) }] },
    contents: [{ role: 'user', parts: [{ text: buildUserPayload(items) }] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Gemini API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: {
      promptTokenCount?: number;
      cachedContentTokenCount?: number;
      candidatesTokenCount?: number;
      thoughtsTokenCount?: number;
    };
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const translations = parseJsonTranslations(
    rawText,
    items.map((i) => i.hash),
  );
  const u = data.usageMetadata ?? {};
  return {
    translations,
    usage: {
      inputTokens: u.promptTokenCount ?? 0,
      cachedInputTokens: u.cachedContentTokenCount ?? 0,
      outputTokens: u.candidatesTokenCount ?? 0,
      thoughtTokens: u.thoughtsTokenCount ?? 0,
    },
  };
}

export async function translateBatchOpenAI(
  items: readonly TranslatableItem[],
  model: string,
  glossary: Glossary,
): Promise<TranslationBatchResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is required for --provider openai');

  const body: Record<string, unknown> = {
    model,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: buildSystemPrompt(glossary) },
      { role: 'user', content: buildUserPayload(items) },
    ],
  };
  if (model.startsWith('gpt-5')) {
    body.reasoning_effort = 'minimal';
  } else {
    body.temperature = 0.1;
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      prompt_tokens_details?: { cached_tokens?: number };
      completion_tokens_details?: { reasoning_tokens?: number };
    };
  };

  const rawText = data.choices?.[0]?.message?.content ?? '';
  const translations = parseJsonTranslations(
    rawText,
    items.map((i) => i.hash),
  );
  const u = data.usage ?? {};
  return {
    translations,
    usage: {
      inputTokens: u.prompt_tokens ?? 0,
      cachedInputTokens: u.prompt_tokens_details?.cached_tokens ?? 0,
      outputTokens: u.completion_tokens ?? 0,
      thoughtTokens: 0, // OpenAI completion_tokens already includes reasoning_tokens
    },
  };
}

export async function translateBatchAnthropic(
  items: readonly TranslatableItem[],
  model: string,
  glossary: Glossary,
): Promise<TranslationBatchResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is required for --provider anthropic');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 8192,
      temperature: 0.1,
      system: buildSystemPrompt(glossary),
      messages: [{ role: 'user', content: buildUserPayload(items) }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
    usage?: {
      input_tokens?: number;
      cache_read_input_tokens?: number;
      output_tokens?: number;
    };
  };

  const rawText = data.content?.find((c) => c.type === 'text')?.text ?? '';
  const translations = parseJsonTranslations(
    rawText,
    items.map((i) => i.hash),
  );
  const u = data.usage ?? {};
  return {
    translations,
    usage: {
      inputTokens: u.input_tokens ?? 0,
      cachedInputTokens: u.cache_read_input_tokens ?? 0,
      outputTokens: u.output_tokens ?? 0,
      thoughtTokens: 0,
    },
  };
}
