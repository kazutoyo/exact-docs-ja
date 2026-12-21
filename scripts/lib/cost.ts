import { existsSync, readFileSync } from 'node:fs';
import { writeFileAtomic } from './cache.ts';

export interface ModelPricing {
  provider: 'gemini' | 'openai' | 'anthropic';
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
  note?: string;
}

export const PRICING_TABLE: Record<string, ModelPricing> = {
  'gemini-2.5-flash-lite': {
    provider: 'gemini',
    inputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.4,
  },
  'gemini-2.5-flash': {
    provider: 'gemini',
    inputPer1M: 0.3,
    cachedInputPer1M: 0.03,
    outputPer1M: 2.5,
    note: 'thinkingBudget=0 必須',
  },
  'gpt-5-nano': {
    provider: 'openai',
    inputPer1M: 0.05,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.4,
    note: 'reasoning_effort=minimal',
  },
  'gpt-5.4-nano': {
    provider: 'openai',
    inputPer1M: 0.2,
    cachedInputPer1M: 0.02,
    outputPer1M: 1.25,
  },
  'gpt-5-mini': {
    provider: 'openai',
    inputPer1M: 0.25,
    cachedInputPer1M: 0.03,
    outputPer1M: 2.0,
    note: 'reasoning_effort=minimal',
  },
  'claude-haiku-4-5': {
    provider: 'anthropic',
    inputPer1M: 1.0,
    cachedInputPer1M: 0.1,
    outputPer1M: 5.0,
  },
  'claude-sonnet-4-5': {
    provider: 'anthropic',
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3,
    outputPer1M: 15.0,
  },
};

export interface TokenUsage {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  thoughtTokens: number;
}

export interface TranslatableItem {
  hash: string;
  text: string;
  pageSlug: string;
  kind: 'body' | 'title' | 'description' | 'section';
}

export interface CostLogRecord {
  timestamp: string;
  provider: string;
  model: string;
  usdJpy: number;
  pagesSynced: number;
  totalBlocks: number;
  cacheHits: number;
  translatedBlocks: number;
  deferredBlocks: number;
  usage: TokenUsage;
  actualJpy: number;
  equivalentApiJpy?: number;
}

export function estimateItemTokens(text: string): { inputTokens: number; outputTokens: number } {
  const enTokens = text.length / 3.8;
  return {
    inputTokens: Math.ceil(enTokens * 1.2),
    outputTokens: Math.ceil(enTokens * 1.6),
  };
}

export function computeCostJpy(usage: TokenUsage, model: string, usdJpy: number): number {
  const pricing = PRICING_TABLE[model];
  if (!pricing) {
    throw new Error(`Unknown model pricing: ${model}. Supported: ${Object.keys(PRICING_TABLE).join(', ')}`);
  }
  const uncachedInput = Math.max(0, usage.inputTokens - usage.cachedInputTokens);
  const billedOutput = usage.outputTokens + usage.thoughtTokens;
  const usd =
    (uncachedInput * pricing.inputPer1M +
      usage.cachedInputTokens * pricing.cachedInputPer1M +
      billedOutput * pricing.outputPer1M) /
    1_000_000;
  return usd * usdJpy;
}

export function estimateItemsCostJpy(
  items: readonly TranslatableItem[],
  model: string,
  usdJpy: number,
): { inputTokens: number; outputTokens: number; estimatedJpy: number } {
  let inputTokens = 0;
  let outputTokens = 0;
  for (const item of items) {
    const est = estimateItemTokens(item.text);
    inputTokens += est.inputTokens;
    outputTokens += est.outputTokens;
  }
  const estimatedJpy = computeCostJpy(
    { inputTokens, cachedInputTokens: 0, outputTokens, thoughtTokens: 0 },
    model,
    usdJpy,
  );
  return { inputTokens, outputTokens, estimatedJpy };
}

export function selectWithinBudget(
  items: readonly TranslatableItem[],
  budgetJpy: number,
  model: string,
  usdJpy: number,
): { selected: TranslatableItem[]; deferred: TranslatableItem[]; estimatedJpy: number } {
  if (!Number.isFinite(budgetJpy) || budgetJpy <= 0) {
    const est = estimateItemsCostJpy(items, model, usdJpy);
    return { selected: [...items], deferred: [], estimatedJpy: est.estimatedJpy };
  }

  const selected: TranslatableItem[] = [];
  const deferred: TranslatableItem[] = [];
  let runningJpy = 0;

  for (const item of items) {
    const itemCost = estimateItemsCostJpy([item], model, usdJpy).estimatedJpy;
    if (selected.length === 0 && itemCost <= budgetJpy * 1.5) {
      selected.push(item);
      runningJpy += itemCost;
      continue;
    }
    if (runningJpy + itemCost <= budgetJpy) {
      selected.push(item);
      runningJpy += itemCost;
    } else {
      deferred.push(item);
    }
  }

  return { selected, deferred, estimatedJpy: runningJpy };
}

export function loadCostHistory(logPath: string): CostLogRecord[] {
  if (!existsSync(logPath)) return [];
  return JSON.parse(readFileSync(logPath, 'utf8')) as CostLogRecord[];
}

export function appendCostLog(logPath: string, record: CostLogRecord): CostLogRecord[] {
  const history = loadCostHistory(logPath);
  history.push(record);
  writeFileAtomic(logPath, `${JSON.stringify(history, null, 2)}\n`);
  return history;
}

export function summarizeCostHistory(history: readonly CostLogRecord[]): string {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const last30 = history.filter((r) => now - Date.parse(r.timestamp) <= 30 * dayMs);
  const total30Jpy = last30.reduce((sum, r) => sum + r.actualJpy, 0);
  const totalAllJpy = history.reduce((sum, r) => sum + r.actualJpy, 0);
  const savedAllJpy = history.reduce((sum, r) => sum + (r.equivalentApiJpy ?? 0), 0);

  const lines = [
    '## 翻訳コスト累計レポート',
    '',
    `- 記録回数: ${history.length} 回`,
    `- 直近30日 API 実費: ${total30Jpy.toFixed(2)} 円（日平均 ${(total30Jpy / 30).toFixed(2)} 円）`,
    `- 累計 API 実費: ${totalAllJpy.toFixed(2)} 円`,
  ];
  if (savedAllJpy > 0) {
    lines.push(`- ローカル翻訳による API 節約相当額: 約 ${savedAllJpy.toFixed(2)} 円`);
  }

  if (history.length > 0) {
    lines.push('', '| 日時 | Provider / Model | 新規訳 | 繰越 | 実費 (円) | 入力tok | 出力tok |');
    lines.push('| :--- | :--- | ---: | ---: | ---: | ---: | ---: |');
    for (const r of history.slice(-10)) {
      lines.push(
        `| ${r.timestamp.slice(0, 16).replace('T', ' ')} | ${r.provider} / ${r.model} | ${r.translatedBlocks} | ${r.deferredBlocks} | ${r.actualJpy.toFixed(2)} | ${r.usage.inputTokens.toLocaleString()} | ${r.usage.outputTokens.toLocaleString()} |`,
      );
    }
  }
  return lines.join('\n');
}
