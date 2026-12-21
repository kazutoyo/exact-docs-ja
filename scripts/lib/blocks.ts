import { createHash } from 'node:crypto';

export type Segment =
  | { kind: 'passthrough'; text: string }
  | { kind: 'translatable'; hash: string; text: string };

export interface ParsedDoc {
  frontmatter: Record<string, string>;
  segments: Segment[];
}

export function hashText(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

export function parseFrontmatter(raw: string): { frontmatter: Record<string, string>; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) {
    return { frontmatter: {}, body: normalized };
  }

  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).replace(/\\"/g, '"');
    }
    frontmatter[kv[1]] = value;
  }

  return { frontmatter, body: match[2] };
}

export function stripBoilerplate(body: string): string {
  let out = body.replace(/\r\n/g, '\n').trimStart();

  // Strip the official llms.txt index callout at top of .md pages.
  out = out.replace(/^>\s*##\s*Documentation index[\s\S]*?(?:\n\n|$)/i, '').trimStart();

  // Strip the leading H1 because Starlight renders H1 from frontmatter title.
  out = out.replace(/^#\s+[^\n]+\n+/, '').trimStart();

  // Strip <AgentInstructions>...</AgentInstructions> blocks.
  out = out.replace(/<AgentInstructions>[\s\S]*?<\/AgentInstructions>\s*/g, '').trimStart();

  return out;
}

function normalizeFenceOpen(line: string): string {
  // Official docs use ```prompt <Title> for copyable prompts; map to Expressive Code title syntax.
  const promptMatch = /^(\s*`{3,})prompt(?:\s+(.+))?$/.exec(line);
  if (promptMatch) {
    const [, ticks, rawTitle] = promptMatch;
    const title = rawTitle?.trim().replace(/"/g, "'");
    return title ? `${ticks}text title="${title}"` : `${ticks}text`;
  }
  return line;
}

function isNonTranslatableBlock(block: string): boolean {
  const trimmed = block.trim();
  if (!trimmed) return true;
  if (/^[-*_]{3,}$/.test(trimmed)) return true;
  if (/^<!--[\s\S]*-->$/.test(trimmed)) return true;
  if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) return true;
  return false;
}

const MAX_BLOCK_CHARS = 2800;

function splitOversizedBlock(block: string): string[] {
  if (block.length <= MAX_BLOCK_CHARS) return [block];
  const lines = block.split('\n');
  // Keep Markdown tables intact as much as possible, or chunk by line count if huge.
  const chunks: string[] = [];
  let current: string[] = [];
  let len = 0;

  for (const line of lines) {
    if (len > 0 && len + line.length + 1 > MAX_BLOCK_CHARS) {
      chunks.push(current.join('\n'));
      current = [line];
      len = line.length;
    } else {
      current.push(line);
      len += line.length + 1;
    }
  }
  if (current.length > 0) chunks.push(current.join('\n'));
  return chunks;
}

export function segmentMarkdown(body: string): Segment[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const segments: Segment[] = [];
  let proseLines: string[] = [];
  let codeLines: string[] = [];
  let fenceMarker: string | null = null;

  const flushProse = () => {
    if (proseLines.length === 0) return;
    const rawBlock = proseLines.join('\n').trim();
    proseLines = [];
    if (!rawBlock) return;
    if (isNonTranslatableBlock(rawBlock)) {
      segments.push({ kind: 'passthrough', text: rawBlock });
      return;
    }
    for (const chunk of splitOversizedBlock(rawBlock)) {
      segments.push({
        kind: 'translatable',
        hash: hashText(chunk),
        text: chunk,
      });
    }
  };

  for (const line of lines) {
    if (fenceMarker === null) {
      const openMatch = /^(\s*)(`{3,}|~{3,})/.exec(line);
      if (openMatch) {
        flushProse();
        fenceMarker = openMatch[2][0].repeat(openMatch[2].length);
        codeLines = [normalizeFenceOpen(line)];
        continue;
      }
      if (line.trim() === '') {
        flushProse();
      } else {
        proseLines.push(line);
      }
    } else {
      codeLines.push(line);
      const closeRe = new RegExp(`^\\s*${fenceMarker[0]}{${fenceMarker.length},}\\s*$`);
      if (closeRe.test(line)) {
        segments.push({ kind: 'passthrough', text: codeLines.join('\n') });
        codeLines = [];
        fenceMarker = null;
      }
    }
  }

  if (codeLines.length > 0) {
    segments.push({ kind: 'passthrough', text: codeLines.join('\n') });
  }
  flushProse();

  return segments;
}

export function parseUpstreamDoc(raw: string): ParsedDoc {
  const { frontmatter, body } = parseFrontmatter(raw);
  const cleaned = stripBoilerplate(body);
  const segments = segmentMarkdown(cleaned);
  return { frontmatter, segments };
}

export function rewriteLinksInProse(text: string, basePath: string): string {
  const base = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
  let out = text;

  // Rewrite https://exact.expo.dev/docs.md(#anchor) -> <base>/docs/(#anchor)
  out = out.replace(
    /https:\/\/exact\.expo\.dev\/docs\.md(#[A-Za-z0-9_-]+)?/g,
    (_m, hash = '') => `${base}/docs/${hash}`,
  );

  // Rewrite https://exact.expo.dev/docs/a/b.md(#anchor) -> <base>/docs/a/b/(#anchor)
  out = out.replace(
    /https:\/\/exact\.expo\.dev\/docs\/([A-Za-z0-9/_-]+)\.md(#[A-Za-z0-9_-]+)?/g,
    (_m, slug: string, hash = '') => `${base}/docs/${slug}/${hash}`,
  );

  // Rewrite https://exact.expo.dev/index.md -> <base>/
  out = out.replace(/https:\/\/exact\.expo\.dev\/index\.md/g, `${base}/`);

  // Rewrite local official assets to absolute official URL so images load cleanly.
  out = out.replace(
    /\]\(\/assets\/images\/([^)]+)\)/g,
    '](https://exact.expo.dev/assets/images/$1)',
  );

  return out;
}

export function yamlQuote(value: string): string {
  return JSON.stringify(value.replace(/\r?\n/g, ' ').trim());
}
