import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../../utils/app-error.js';

export interface ExtractedPage {
  pageNumber: number;
  extractedText: string;
  characterCount: number;
}

export interface PdfExtractionResult {
  totalPages: number;
  pages: ExtractedPage[];
  totalCharacters: number;
}

function normalizePageText(rawText: string): string {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export async function extractPdfPages(buffer: Buffer): Promise<PdfExtractionResult> {
  if (!buffer || buffer.length === 0) {
    throw AppError.badRequest('PDF buffer is empty', 'EMPTY_PDF_BUFFER');
  }

  let pdfDocument: pdfjsLib.PDFDocumentProxy | null = null;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      verbosity: 0,
      useSystemFonts: true,
    });

    pdfDocument = await loadingTask.promise;
    const totalPages = pdfDocument.numPages;

    if (totalPages === 0) {
      throw new AppError(422, 'EMPTY_PDF', 'PDF contains no pages');
    }

    const pages: ExtractedPage[] = [];
    let totalCharacters = 0;

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      const page = await pdfDocument.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        const lines: string[] = [];
        let currentLine = '';

        for (const item of textContent.items) {
          if (!('str' in item)) continue;
          const textItem = item as { str: string; hasEOL?: boolean };
          currentLine += textItem.str;
          if (textItem.hasEOL) {
            lines.push(currentLine.trim());
            currentLine = '';
          } else if (textItem.str && !textItem.str.endsWith(' ')) {
            currentLine += ' ';
          }
        }
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }

        const extractedText = normalizePageText(lines.join('\n'));
        const characterCount = extractedText.length;
        totalCharacters += characterCount;

        pages.push({
          pageNumber: pageNum,
          extractedText,
          characterCount,
        });
      } finally {
        page.cleanup();
      }
    }

    if (totalCharacters === 0) {
      throw new AppError(
        422,
        'NO_EXTRACTABLE_TEXT',
        'No extractable text found in this PDF. Scanned or image-only PDFs require OCR, which is not yet supported.',
      );
    }

    return {
      totalPages,
      pages,
      totalCharacters,
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw AppError.badRequest(
      'Unable to parse PDF document. The file may be corrupted or encrypted.',
      'PDF_EXTRACTION_FAILED',
    );
  } finally {
    if (pdfDocument) {
      await pdfDocument.cleanup().catch(() => undefined);
    }
  }
}
