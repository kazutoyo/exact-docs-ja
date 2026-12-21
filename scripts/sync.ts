import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  hashText,
  parseUpstreamDoc,
  rewriteLinksInProse,
  yamlQuote,
  type ParsedDoc,
} from './lib/blocks.ts';
import { loadCache, saveCacheAtomic, writeFileAtomic } from './lib/cache.ts';
import {
  appendCostLog,
  computeCostJpy,
  estimateItemsCostJpy,
  loadCostHistory,
  PRICING_TABLE,
  selectWithinBudget,
  summarizeCostHistory,
  type CostLogRecord,
  type TokenUsage,
  type TranslatableItem,
} from './lib/cost.ts';
import { fetchTextWithRetry, parseLlmsTxt, type PageEntry } from './lib/llms.ts';
import {
  chunkItems,
  loadGlossary,
  translateBatchAnthropic,
  translateBatchGemini,
  translateBatchOpenAI,
} from './lib/providers.ts';

type Provider = 'dry-run' | 'export' | 'import' | 'gemini' | 'openai' | 'anthropic';

const ROOT = resolve(import.meta.dirname, '..');
const CACHE_PATH = join(ROOT, 'cache', 'ja.json');
const COST_LOG_PATH = join(ROOT, 'logs', 'cost-history.json');
const GLOSSARY_PATH = join(ROOT, 'glossary.json');
const UPSTREAM_DIR = join(ROOT, '.upstream');
const DOCS_OUT_DIR = join(ROOT, 'src', 'content', 'docs');
const SIDEBAR_OUT_PATH = join(ROOT, 'src', 'generated', 'sidebar.json');
const META_OUT_PATH = join(ROOT, 'src', 'generated', 'sync-meta.json');
const DEFAULT_PENDING_PATH = join(ROOT, 'work', 'pending-batch.json');
const DEFAULT_TRANSLATED_PATH = join(ROOT, 'work', 'translated-batch.json');
const LLMS_URL = 'https://exact.expo.dev/llms.txt';

const DEFAULT_MODELS: Record<string, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-5-mini',
  anthropic: 'claude-haiku-4-5',
  'dry-run': 'gemini-2.5-flash',
  export: 'gemini-2.5-flash',
  import: 'local-agent',
};

interface FetchedPage {
  entry: PageEntry;
  parsed: ParsedDoc;
  titleEn: string;
  descEn: string;
  modificationDate?: string;
}

async function runPool<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) return;
      results[idx] = await fn(items[idx]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

function upstreamFileForSlug(slug: string): string {
  return join(UPSTREAM_DIR, 'pages', `${slug}.md`);
}

async function loadLlmsText(offline: boolean): Promise<string> {
  const localPath = join(UPSTREAM_DIR, 'llms.txt');
  if (offline && existsSync(localPath)) {
    return readFileSync(localPath, 'utf8');
  }
  const text = await fetchTextWithRetry(LLMS_URL);
  writeFileAtomic(localPath, text);
  return text;
}

async function fetchPages(entries: readonly PageEntry[], offline: boolean): Promise<FetchedPage[]> {
  return runPool(entries, 6, async (entry) => {
    const cacheFile = upstreamFileForSlug(entry.slug);
    let raw: string;
    if (offline && existsSync(cacheFile)) {
      raw = readFileSync(cacheFile, 'utf8');
    } else {
      raw = await fetchTextWithRetry(entry.sourceUrl);
      writeFileAtomic(cacheFile, raw);
    }
    const parsed = parseUpstreamDoc(raw);
    const titleEn = parsed.frontmatter.title || entry.titleEn;
    const descEn = parsed.frontmatter.description || entry.descriptionEn;
    return {
      entry,
      parsed,
      titleEn,
      descEn,
      modificationDate: parsed.frontmatter.modificationDate,
    };
  });
}

function collectTranslatableItems(pages: readonly FetchedPage[]): {
  allItems: TranslatableItem[];
  uniqueItems: TranslatableItem[];
} {
  const allItems: TranslatableItem[] = [];
  const seen = new Set<string>();
  const uniqueItems: TranslatableItem[] = [];
  const seenSections = new Set<string>();

  const push = (item: TranslatableItem) => {
    allItems.push(item);
    if (!seen.has(item.hash)) {
      seen.add(item.hash);
      uniqueItems.push(item);
    }
  };

  for (const page of pages) {
    if (!seenSections.has(page.entry.section)) {
      seenSections.add(page.entry.section);
      push({
        hash: hashText(page.entry.section),
        text: page.entry.section,
        pageSlug: page.entry.slug,
        kind: 'section',
      });
    }
    push({
      hash: hashText(page.titleEn),
      text: page.titleEn,
      pageSlug: page.entry.slug,
      kind: 'title',
    });
    if (page.descEn) {
      push({
        hash: hashText(page.descEn),
        text: page.descEn,
        pageSlug: page.entry.slug,
        kind: 'description',
      });
    }
    for (const seg of page.parsed.segments) {
      if (seg.kind === 'translatable') {
        push({
          hash: seg.hash,
          text: seg.text,
          pageSlug: page.entry.slug,
          kind: 'body',
        });
      }
    }
  }

  return { allItems, uniqueItems };
}

function buildSidebar(
  pages: readonly FetchedPage[],
  translate: (text: string) => string,
): unknown[] {
  const sectionOrder: string[] = [];
  const bySection = new Map<string, FetchedPage[]>();

  for (const page of pages) {
    if (!bySection.has(page.entry.section)) {
      sectionOrder.push(page.entry.section);
      bySection.set(page.entry.section, []);
    }
    bySection.get(page.entry.section)!.push(page);
  }

  const childMap = new Map<string, FetchedPage[]>();
  for (const page of pages) {
    if (page.entry.parentSlug) {
      const list = childMap.get(page.entry.parentSlug) ?? [];
      list.push(page);
      childMap.set(page.entry.parentSlug, list);
    }
  }

  const sidebar: unknown[] = [];
  for (const section of sectionOrder) {
    const sectionPages = bySection.get(section)!;
    const topLevel = sectionPages.filter((p) => !p.entry.parentSlug);
    const items: unknown[] = [];

    for (const page of topLevel) {
      const children = childMap.get(page.entry.slug) ?? [];
      if (children.length > 0) {
        items.push({
          label: translate(page.titleEn),
          collapsed: true,
          items: [
            { label: `${translate(page.titleEn)}（概要）`, slug: page.entry.slug },
            ...children.map((child) => ({
              label: translate(child.titleEn),
              slug: child.entry.slug,
            })),
          ],
        });
      } else {
        items.push({
          label: translate(page.titleEn),
          slug: page.entry.slug,
        });
      }
    }

    sidebar.push({
      label: translate(section),
      items,
    });
  }

  return sidebar;
}

function removeStaleDocs(expectedRelPaths: ReadonlySet<string>): void {
  const docsSubdir = join(DOCS_OUT_DIR, 'docs');
  if (!existsSync(docsSubdir)) return;

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        if (readdirSync(full).length === 0) rmSync(full, { recursive: true, force: true });
      } else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) {
        const rel = full.slice(DOCS_OUT_DIR.length + 1);
        if (!expectedRelPaths.has(rel)) {
          rmSync(full, { force: true });
        }
      }
    }
  };
  walk(docsSubdir);
}

function emitStarlightSite(
  pages: readonly FetchedPage[],
  cacheEntries: Readonly<Record<string, { ja: string }>>,
  basePath: string,
  syncedAt: string,
): { totalBlocks: number; translatedBlocks: number } {
  const tr = (text: string): string => {
    const hit = cacheEntries[hashText(text)];
    return hit ? hit.ja : text;
  };

  const parentSlugs = new Set<string>();
  for (const page of pages) {
    if (page.entry.parentSlug) parentSlugs.add(page.entry.parentSlug);
  }

  const expectedRelPaths = new Set<string>();
  const pageMeta: Record<
    string,
    { officialUrl: string; translatedBlocks: number; totalBlocks: number; modificationDate?: string }
  > = {};

  let siteTotalBlocks = 0;
  let siteTranslatedBlocks = 0;

  for (const page of pages) {
    const titleJa = tr(page.titleEn);
    const descJa = page.descEn ? tr(page.descEn) : '';

    let pageTotal = 0;
    let pageTranslated = 0;
    const bodyParts: string[] = [];

    for (const seg of page.parsed.segments) {
      if (seg.kind === 'passthrough') {
        bodyParts.push(seg.text);
        continue;
      }
      pageTotal++;
      const hit = cacheEntries[seg.hash];
      const rawText = hit ? hit.ja : seg.text;
      if (hit) pageTranslated++;
      bodyParts.push(rewriteLinksInProse(rawText, basePath));
    }

    siteTotalBlocks += pageTotal;
    siteTranslatedBlocks += pageTranslated;

    const isIndex = page.entry.slug === 'docs' || parentSlugs.has(page.entry.slug);
    const relPath = isIndex ? join(page.entry.slug, 'index.md') : `${page.entry.slug}.md`;
    expectedRelPaths.add(relPath);

    const outPath = join(DOCS_OUT_DIR, relPath);
    const frontmatterLines = [
      '---',
      `title: ${yamlQuote(titleJa)}`,
      ...(descJa ? [`description: ${yamlQuote(descJa)}`] : []),
      '---',
      '',
    ];
    writeFileAtomic(outPath, `${frontmatterLines.join('\n')}${bodyParts.join('\n\n')}\n`);

    pageMeta[page.entry.slug] = {
      officialUrl: page.entry.officialHtmlUrl,
      translatedBlocks: pageTranslated,
      totalBlocks: pageTotal,
      modificationDate: page.modificationDate,
    };
  }

  removeStaleDocs(expectedRelPaths);

  const pct = siteTotalBlocks > 0 ? ((siteTranslatedBlocks / siteTotalBlocks) * 100).toFixed(1) : '0.0';
  const basePrefix = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
  const landingMdx = `---
title: Exact ドキュメント（非公式日本語訳）
description: Exact（expo/exact）公式ドキュメントの非公式日本語訳サイトです。毎日公式の更新差分を自動で追従します。
template: splash
hero:
  tagline: Web・iOS・Android・macOS・Linux・Windows 向けネイティブアプリを構築する Exact の非公式日本語ドキュメントです。
  actions:
    - text: はじめる（Get started）
      link: ${basePrefix}/docs/start/
      icon: right-arrow
    - text: 公式ドキュメント（英語）
      link: https://exact.expo.dev/docs
      icon: external
      variant: minimal
---

import { Card, CardGrid, LinkCard } from '@astrojs/starlight/components';

<CardGrid stagger>
  <LinkCard
    title="最初の Exact アプリを実行"
    description="exact コマンドのインストールと Hello アプリの起動手順。"
    href="${basePrefix}/docs/start/"
  />
  <LinkCard
    title="Contract 言語ガイド"
    description="Exact アプリを記述する Contract 言語の基礎からルーティング・データ管理まで。"
    href="${basePrefix}/docs/learn/contract-for-humans/"
  />
  <LinkCard
    title="CLI リファレンス"
    description="exact コマンド一覧、引数、終了コード、JSON 出力仕様。"
    href="${basePrefix}/docs/reference/cli/"
  />
  <Card title="翻訳ステータス" icon="information">
    同期対象: **${pages.length} ページ** / 翻訳率: **${pct}%**（${siteTranslatedBlocks.toLocaleString()} / ${siteTotalBlocks.toLocaleString()} ブロック）<br />
    最終同期: ${syncedAt.slice(0, 10)}（MIT License / 原文: [expo/exact](https://github.com/expo/exact)）
  </Card>
</CardGrid>
`;
  writeFileAtomic(join(DOCS_OUT_DIR, 'index.mdx'), landingMdx);

  const sidebar = buildSidebar(pages, tr);
  writeFileAtomic(SIDEBAR_OUT_PATH, `${JSON.stringify(sidebar, null, 2)}\n`);
  writeFileAtomic(
    META_OUT_PATH,
    `${JSON.stringify({ syncedAt, totalPages: pages.length, pages: pageMeta }, null, 2)}\n`,
  );

  return { totalBlocks: siteTotalBlocks, translatedBlocks: siteTranslatedBlocks };
}

function writeStepSummary(markdown: string): void {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  appendFileSync(summaryPath, `${markdown}\n`, 'utf8');
}

async function main() {
  const { values } = parseArgs({
    options: {
      provider: { type: 'string', default: 'dry-run' },
      model: { type: 'string' },
      'budget-jpy': { type: 'string' },
      'no-budget': { type: 'boolean', default: false },
      'usd-jpy': { type: 'string' },
      'limit-pages': { type: 'string' },
      offline: { type: 'boolean', default: false },
      'cost-report': { type: 'boolean', default: false },
      'batch-file': { type: 'string' },
    },
  });

  if (values['cost-report']) {
    const history = loadCostHistory(COST_LOG_PATH);
    console.log(summarizeCostHistory(history));
    return;
  }

  const provider = values.provider as Provider;
  if (!['dry-run', 'export', 'import', 'gemini', 'openai', 'anthropic'].includes(provider)) {
    throw new Error(`Unsupported --provider: ${provider}`);
  }

  const model = values.model ?? DEFAULT_MODELS[provider];
  const usdJpy = Number(values['usd-jpy'] ?? process.env.USD_JPY ?? '161.5');
  const budgetJpy = values['no-budget']
    ? 0
    : Number(values['budget-jpy'] ?? process.env.DAILY_BUDGET_JPY ?? '10');
  const limitPages = values['limit-pages'] ? Number(values['limit-pages']) : undefined;
  const basePath = process.env.BASE_PATH || '/';
  const syncedAt = new Date().toISOString();

  const cache = loadCache(CACHE_PATH);

  // Import mode merges a locally translated batch before emitting the site.
  let importedCount = 0;
  let importedChars = 0;
  if (provider === 'import') {
    const inPath = resolve(values['batch-file'] ?? DEFAULT_TRANSLATED_PATH);
    if (!existsSync(inPath)) {
      throw new Error(`Translated batch file not found: ${inPath}`);
    }
    const raw = JSON.parse(readFileSync(inPath, 'utf8')) as {
      translations?: Record<string, string>;
      items?: Array<{ hash: string; ja?: string; text?: string }>;
    };
    const map: Record<string, string> = raw.translations ?? {};
    if (Array.isArray(raw.items)) {
      for (const item of raw.items) {
        if (item.hash && typeof item.ja === 'string' && item.ja.trim()) {
          map[item.hash] = item.ja.trim();
        }
      }
    }
    for (const [hash, ja] of Object.entries(map)) {
      if (typeof ja === 'string' && ja.trim()) {
        cache.entries[hash] = { ja: ja.trim(), model, updatedAt: syncedAt };
        importedCount++;
        importedChars += ja.length;
      }
    }
    saveCacheAtomic(CACHE_PATH, cache);
    console.log(`Imported ${importedCount} translated blocks from ${inPath}`);
  }

  const llmsRaw = await loadLlmsText(values.offline);
  let entries = parseLlmsTxt(llmsRaw);
  if (limitPages && limitPages > 0) {
    entries = entries.slice(0, limitPages);
  }
  console.log(`Syncing ${entries.length} pages from exact.expo.dev (${values.offline ? 'offline cache' : 'live'})...`);
  const pages = await fetchPages(entries, values.offline);

  const { uniqueItems } = collectTranslatableItems(pages);
  const missingItems = uniqueItems.filter((item) => !cache.entries[item.hash]);
  const cacheHits = uniqueItems.length - missingItems.length;

  console.log(
    `Unique translatable blocks: ${uniqueItems.length} (cached: ${cacheHits}, missing: ${missingItems.length})`,
  );

  const pricingModelForEstimate = PRICING_TABLE[model] ? model : 'gemini-2.5-flash';
  const { selected, deferred, estimatedJpy } = selectWithinBudget(
    missingItems,
    budgetJpy,
    pricingModelForEstimate,
    usdJpy,
  );

  if (provider === 'dry-run') {
    console.log('\n--- Cost estimate for uncached blocks (1 USD = ' + usdJpy + ' JPY) ---');
    const missingChars = missingItems.reduce((sum, i) => sum + i.text.length, 0);
    console.log(`Uncached prose chars: ${missingChars.toLocaleString()} (${missingItems.length} unique blocks)`);
    for (const m of Object.keys(PRICING_TABLE)) {
      const est = estimateItemsCostJpy(missingItems, m, usdJpy);
      console.log(
        `  ${m.padEnd(24)} ~${est.estimatedJpy.toFixed(2).padStart(7)} JPY (in ~${est.inputTokens.toLocaleString()}, out ~${est.outputTokens.toLocaleString()})`,
      );
    }
    if (budgetJpy > 0 && deferred.length > 0) {
      console.log(
        `\nBudget guard (${budgetJpy} JPY using ${pricingModelForEstimate}): would translate ${selected.length} blocks (~${estimatedJpy.toFixed(2)} JPY) today and defer ${deferred.length} blocks to tomorrow.`,
      );
    }
  } else if (provider === 'export') {
    const outPath = resolve(values['batch-file'] ?? DEFAULT_PENDING_PATH);
    const glossary = loadGlossary(GLOSSARY_PATH);
    const est = estimateItemsCostJpy(selected, pricingModelForEstimate, usdJpy);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileAtomic(
      outPath,
      `${JSON.stringify(
        {
          generatedAt: syncedAt,
          totalMissing: missingItems.length,
          selectedCount: selected.length,
          deferredCount: deferred.length,
          equivalentApiModel: pricingModelForEstimate,
          equivalentApiJpy: Number(est.estimatedJpy.toFixed(2)),
          glossary,
          outputFormat: 'Write { "translations": { "<hash>": "<japanese markdown>" } } to work/translated-batch.json',
          items: selected.map((i) => ({
            hash: i.hash,
            pageSlug: i.pageSlug,
            kind: i.kind,
            en: i.text,
          })),
        },
        null,
        2,
      )}\n`,
    );
    console.log(
      `Exported ${selected.length} blocks to ${outPath} (deferred: ${deferred.length}, equivalent API cost: ~${est.estimatedJpy.toFixed(2)} JPY on ${pricingModelForEstimate}).`,
    );
  } else if (provider === 'import') {
    const estSaved = importedCount > 0 ? computeCostJpy(
      {
        inputTokens: Math.ceil((importedChars * 1.4) / 3.8),
        cachedInputTokens: 0,
        outputTokens: Math.ceil(importedChars * 1.0),
        thoughtTokens: 0,
      },
      'gemini-2.5-flash',
      usdJpy,
    ) : 0;
    if (importedCount > 0) {
      appendCostLog(COST_LOG_PATH, {
        timestamp: syncedAt,
        provider: 'local-agent',
        model,
        usdJpy,
        pagesSynced: pages.length,
        totalBlocks: uniqueItems.length,
        cacheHits,
        translatedBlocks: importedCount,
        deferredBlocks: missingItems.length,
        usage: { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, thoughtTokens: 0 },
        actualJpy: 0,
        equivalentApiJpy: Number(estSaved.toFixed(2)),
      });
    }
  } else {
    // API providers: gemini / openai / anthropic
    const glossary = loadGlossary(GLOSSARY_PATH);
    const batches = chunkItems(selected, 6000);
    const totalUsage: TokenUsage = {
      inputTokens: 0,
      cachedInputTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
    };
    let translatedBlocks = 0;

    console.log(
      `Translating ${selected.length} blocks in ${batches.length} batches via ${provider}/${model} (budget: ${budgetJpy > 0 ? `${budgetJpy} JPY` : 'unlimited'}, deferred: ${deferred.length})...`,
    );

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const runBatch = async () => {
        if (provider === 'gemini') return translateBatchGemini(batch, model, glossary);
        if (provider === 'openai') return translateBatchOpenAI(batch, model, glossary);
        return translateBatchAnthropic(batch, model, glossary);
      };

      let result;
      try {
        result = await runBatch();
      } catch (err) {
        console.warn(`Batch ${i + 1} failed once, retrying: ${(err as Error).message}`);
        result = await runBatch();
      }

      totalUsage.inputTokens += result.usage.inputTokens;
      totalUsage.cachedInputTokens += result.usage.cachedInputTokens;
      totalUsage.outputTokens += result.usage.outputTokens;
      totalUsage.thoughtTokens += result.usage.thoughtTokens;

      for (const [hash, ja] of Object.entries(result.translations)) {
        cache.entries[hash] = { ja, model, updatedAt: syncedAt };
        translatedBlocks++;
      }

      // Persist after every batch so crashes or budget stops remain idempotent.
      saveCacheAtomic(CACHE_PATH, cache);

      const runningActualJpy = computeCostJpy(totalUsage, model, usdJpy);
      console.log(
        `  Batch ${i + 1}/${batches.length}: +${Object.keys(result.translations).length} blocks | actual cost so far: ${runningActualJpy.toFixed(2)} JPY`,
      );
      if (budgetJpy > 0 && runningActualJpy >= budgetJpy) {
        console.log(`Daily actual budget cap (${budgetJpy} JPY) reached; deferring remaining batches.`);
        break;
      }
    }

    const actualJpy = computeCostJpy(totalUsage, model, usdJpy);
    const record: CostLogRecord = {
      timestamp: syncedAt,
      provider,
      model,
      usdJpy,
      pagesSynced: pages.length,
      totalBlocks: uniqueItems.length,
      cacheHits,
      translatedBlocks,
      deferredBlocks: Math.max(0, missingItems.length - translatedBlocks),
      usage: totalUsage,
      actualJpy: Number(actualJpy.toFixed(4)),
    };
    const history = appendCostLog(COST_LOG_PATH, record);
    const summary = summarizeCostHistory(history);
    console.log(`\n${summary}`);
    writeStepSummary(summary);
  }

  const emitted = emitStarlightSite(pages, cache.entries, basePath, syncedAt);
  console.log(
    `Emitted ${pages.length} Starlight pages (${emitted.translatedBlocks}/${emitted.totalBlocks} body blocks translated).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
