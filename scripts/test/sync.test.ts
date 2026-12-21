import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  hashText,
  parseUpstreamDoc,
  rewriteLinksInProse,
  segmentMarkdown,
} from '../lib/blocks.ts';
import { loadCache, saveCacheAtomic } from '../lib/cache.ts';
import { computeCostJpy, selectWithinBudget, type TranslatableItem } from '../lib/cost.ts';
import { parseLlmsTxt } from '../lib/llms.ts';
import { buildUserPayload, parseJsonTranslations } from '../lib/providers.ts';

test('parseLlmsTxt preserves section grouping and nested split children', () => {
  const sample = `
# Exact Docs

## Home
- [Exact Documentation](https://exact.expo.dev/docs.md): Docs home.
- [Exact](https://exact.expo.dev/index.md): Marketing landing.

## Learn
- [Contract: a guide for humans](https://exact.expo.dev/docs/learn/contract-for-humans.md): Intro.
    - [Your first component](https://exact.expo.dev/docs/learn/contract-for-humans/your-first-component.md): Counter.
`;
  const pages = parseLlmsTxt(sample);
  assert.equal(pages.length, 3);
  assert.equal(pages[0].slug, 'docs');
  assert.equal(pages[1].slug, 'docs/learn/contract-for-humans');
  assert.equal(pages[1].parentSlug, undefined);
  assert.equal(pages[2].slug, 'docs/learn/contract-for-humans/your-first-component');
  assert.equal(pages[2].parentSlug, 'docs/learn/contract-for-humans');
});

test('parseUpstreamDoc strips boilerplate and keeps fenced code blocks untouched', () => {
  const raw = `---
title: "Run your first Exact app"
description: "Install the exact command."
modificationDate: "2026-12-19"
---

> ## Documentation index
> Fetch the complete documentation index at: https://exact.expo.dev/llms.txt

# Run your first Exact app

<AgentInstructions>
Internal agent note.
</AgentInstructions>

Install Exact with git.

\`\`\`sh
git clone https://github.com/expo/exact.git
\`\`\`

\`\`\`prompt Setup prompt
Read https://exact.expo.dev/docs/start.md
\`\`\`
`;
  const parsed = parseUpstreamDoc(raw);
  assert.equal(parsed.frontmatter.title, 'Run your first Exact app');
  const translatable = parsed.segments.filter((s) => s.kind === 'translatable');
  const passthrough = parsed.segments.filter((s) => s.kind === 'passthrough');

  assert.equal(translatable.length, 1);
  assert.equal(translatable[0].text, 'Install Exact with git.');
  assert.equal(passthrough.length, 2);
  assert.match(passthrough[0].text, /git clone/);
  assert.match(passthrough[1].text, /```text title="Setup prompt"/);
});

test('block hashing stays stable when an unrelated paragraph changes', () => {
  const docA = segmentMarkdown('Paragraph one.\n\nParagraph two.');
  const docB = segmentMarkdown('Paragraph one edited.\n\nParagraph two.');

  assert.equal(docA[0].kind, 'translatable');
  assert.equal(docB[0].kind, 'translatable');
  assert.notEqual(
    docA[0].kind === 'translatable' && docA[0].hash,
    docB[0].kind === 'translatable' && docB[0].hash,
  );
  assert.equal(
    docA[1].kind === 'translatable' && docA[1].hash,
    docB[1].kind === 'translatable' && docB[1].hash,
  );
});

test('rewriteLinksInProse rewrites official .md links and image assets with basePath', () => {
  const input =
    'See [Migrate](https://exact.expo.dev/docs/migrate.md#top), [Docs](https://exact.expo.dev/docs.md), and ![shot](/assets/images/demo.png).';
  const out = rewriteLinksInProse(input, '/exact-docs-ja');
  assert.equal(
    out,
    'See [Migrate](/exact-docs-ja/docs/migrate/#top), [Docs](/exact-docs-ja/docs/), and ![shot](https://exact.expo.dev/assets/images/demo.png).',
  );
});

test('selectWithinBudget caps spike days at daily JPY budget and defers overflow', () => {
  const items: TranslatableItem[] = Array.from({ length: 50 }, (_, idx) => {
    const text = `Block ${idx}: ${'word '.repeat(600)}`; // ~3000 chars each
    return { hash: hashText(text), text, pageSlug: `docs/p${idx}`, kind: 'body' };
  });

  const { selected, deferred, estimatedJpy } = selectWithinBudget(items, 10, 'gemini-2.5-flash', 161.5);
  assert.ok(selected.length > 0);
  assert.ok(deferred.length > 0);
  assert.ok(estimatedJpy <= 10.01, `Expected estimatedJpy <= 10, got ${estimatedJpy}`);
});

test('computeCostJpy includes thoughtTokens at output rate and cachedInputTokens at cached rate', () => {
  const jpy = computeCostJpy(
    {
      inputTokens: 1_000_000,
      cachedInputTokens: 500_000,
      outputTokens: 500_000,
      thoughtTokens: 500_000,
    },
    'gemini-2.5-flash',
    160,
  );
  // (0.5M * 0.30 + 0.5M * 0.03 + 1.0M * 2.50) * 160 = (0.15 + 0.015 + 2.50) * 160 = 426.4 JPY
  assert.ok(Math.abs(jpy - 426.4) < 0.001, `Expected 426.4, got ${jpy}`);
});

test('saveCacheAtomic writes and reloads idempotently', () => {
  const dir = mkdtempSync(join(tmpdir(), 'exact-docs-ja-test-'));
  try {
    const cacheFile = join(dir, 'ja.json');
    const cache = loadCache(cacheFile);
    cache.entries.abc = { ja: 'テスト', model: 'test', updatedAt: '2026-12-20T00:00:00Z' };
    saveCacheAtomic(cacheFile, cache);
    const reloaded = loadCache(cacheFile);
    assert.deepEqual(reloaded.entries.abc, cache.entries.abc);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('providers wire payload uses short numeric keys and maps back to SHA-256 hashes', () => {
  const items: TranslatableItem[] = [
    { hash: 'a'.repeat(64), text: 'Hello', pageSlug: 'docs', kind: 'body' },
    { hash: 'b'.repeat(64), text: 'World', pageSlug: 'docs', kind: 'body' },
  ];
  const payload = JSON.parse(buildUserPayload(items)) as { items: Record<string, string> };
  assert.deepEqual(payload.items, { '0': 'Hello', '1': 'World' });

  const mapped = parseJsonTranslations(
    '{"translations":{"0":"こんにちは","1":"世界"}}',
    items.map((i) => i.hash),
  );
  assert.deepEqual(mapped, { ['a'.repeat(64)]: 'こんにちは', ['b'.repeat(64)]: '世界' });
});
