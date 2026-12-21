import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface CacheEntry {
  ja: string;
  model: string;
  updatedAt: string;
}

export interface TranslationCache {
  version: 1;
  entries: Record<string, CacheEntry>;
}

export function loadCache(filePath: string): TranslationCache {
  if (!existsSync(filePath)) {
    return { version: 1, entries: {} };
  }
  const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<TranslationCache>;
  return {
    version: 1,
    entries: parsed.entries ?? {},
  };
}

export function writeFileAtomic(filePath: string, content: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}`;
  writeFileSync(tmpPath, content, 'utf8');
  renameSync(tmpPath, filePath);
}

export function saveCacheAtomic(filePath: string, cache: TranslationCache): void {
  const sortedEntries: Record<string, CacheEntry> = {};
  for (const key of Object.keys(cache.entries).sort()) {
    sortedEntries[key] = cache.entries[key];
  }
  const payload: TranslationCache = { version: 1, entries: sortedEntries };
  writeFileAtomic(filePath, `${JSON.stringify(payload, null, 2)}\n`);
}
