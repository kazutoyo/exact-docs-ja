export interface PageEntry {
  slug: string;
  sourceUrl: string;
  officialHtmlUrl: string;
  section: string;
  titleEn: string;
  descriptionEn: string;
  parentSlug?: string;
  order: number;
}

const USER_AGENT = 'exact-docs-ja-sync/1.0 (+https://github.com/expo/exact)';
const OFFICIAL_ORIGIN = 'https://exact.expo.dev';

export function urlToSlug(sourceUrl: string): string | null {
  if (!sourceUrl.startsWith(OFFICIAL_ORIGIN)) return null;
  const rel = sourceUrl.slice(OFFICIAL_ORIGIN.length);
  if (rel === '/index.md') return null;
  if (rel === '/docs.md') return 'docs';
  if (rel.startsWith('/docs/') && rel.endsWith('.md')) {
    return rel.slice(1, -3);
  }
  return null;
}

export function urlToOfficialHtml(sourceUrl: string): string {
  if (sourceUrl === `${OFFICIAL_ORIGIN}/docs.md`) return `${OFFICIAL_ORIGIN}/docs`;
  if (sourceUrl.endsWith('.md')) return sourceUrl.slice(0, -3);
  return sourceUrl;
}

export function parseLlmsTxt(raw: string): PageEntry[] {
  const entries: PageEntry[] = [];
  const seenSlugs = new Set<string>();
  let currentSection = 'Home';
  let currentParentSlug: string | undefined;
  let order = 0;

  for (const line of raw.split(/\r?\n/)) {
    const headingMatch = /^##\s+(.+?)\s*$/.exec(line);
    if (headingMatch) {
      currentSection = headingMatch[1];
      currentParentSlug = undefined;
      continue;
    }

    const itemMatch = /^(\s*)-\s+\[([^\]]+)\]\((https:\/\/exact\.expo\.dev\/[^)]+)\)(?::\s*(.*))?$/.exec(line);
    if (!itemMatch) continue;

    const [, indent, titleEn, sourceUrl, descRaw = ''] = itemMatch;
    const slug = urlToSlug(sourceUrl);
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const isChild = indent.length >= 2;
    const entry: PageEntry = {
      slug,
      sourceUrl,
      officialHtmlUrl: urlToOfficialHtml(sourceUrl),
      section: currentSection,
      titleEn: titleEn.trim(),
      descriptionEn: descRaw.trim(),
      parentSlug: isChild ? currentParentSlug : undefined,
      order: order++,
    };

    if (!isChild) {
      currentParentSlug = slug;
    }
    entries.push(entry);
  }

  return entries;
}

export async function fetchTextWithRetry(url: string, retries = 3): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/markdown, text/plain;q=0.9, */*;q=0.1',
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
      }
      return await res.text();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError;
}
