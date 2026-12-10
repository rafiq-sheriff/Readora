import type { ExtractedPage } from './pdf-extractor.service.js';

export interface ChunkingOptions {
  chunkSize?: number;
  overlap?: number;
}

export interface TextChunk {
  chunkIndex: number;
  pageNumber: number;
  pageStart: number;
  pageEnd: number;
  content: string;
  characterCount: number;
}

function findBestSplitIndex(text: string, maxEnd: number): number {
  if (maxEnd >= text.length) return text.length;

  const minBreak = Math.floor(maxEnd * 0.6);

  // Prefer paragraph break
  const paraIdx = text.lastIndexOf('\n\n', maxEnd);
  if (paraIdx >= minBreak) return paraIdx + 2;

  // Next prefer sentence boundary
  for (let i = maxEnd; i >= minBreak; i -= 1) {
    const ch = text[i - 1];
    const next = text[i];
    if ((ch === '.' || ch === '!' || ch === '?') && (!next || /\s/.test(next))) {
      return i;
    }
  }

  // Next prefer newline or space
  const nlIdx = text.lastIndexOf('\n', maxEnd);
  if (nlIdx >= minBreak) return nlIdx + 1;

  const spaceIdx = text.lastIndexOf(' ', maxEnd);
  if (spaceIdx >= minBreak) return spaceIdx + 1;

  return maxEnd;
}

export function chunkExtractedPages(
  pages: ExtractedPage[],
  options: ChunkingOptions = {},
): TextChunk[] {
  const chunkSize = Math.max(200, options.chunkSize ?? 1000);
  const overlap = Math.min(Math.max(0, options.overlap ?? 150), Math.floor(chunkSize / 2));

  const chunks: TextChunk[] = [];
  const seenContent = new Set<string>();
  let chunkIndex = 0;

  for (const page of pages) {
    const text = page.extractedText.trim();
    if (!text) continue;

    let start = 0;
    while (start < text.length) {
      const targetEnd = Math.min(start + chunkSize, text.length);
      const end = targetEnd === text.length ? targetEnd : findBestSplitIndex(text, targetEnd);
      const slice = text.slice(start, end).trim();

      if (slice.length > 0 && !seenContent.has(`${page.pageNumber}:${slice}`)) {
        seenContent.add(`${page.pageNumber}:${slice}`);
        chunks.push({
          chunkIndex,
          pageNumber: page.pageNumber,
          pageStart: page.pageNumber,
          pageEnd: page.pageNumber,
          content: slice,
          characterCount: slice.length,
        });
        chunkIndex += 1;
      }

      if (end >= text.length) break;

      const nextStart = Math.max(start + 1, end - overlap);
      start = nextStart;
    }
  }

  return chunks;
}
