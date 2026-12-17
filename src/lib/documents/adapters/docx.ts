import { createHash } from 'node:crypto';
import mammoth from 'mammoth';
import type { IDocumentAdapter, NormalizedDocument, DocumentHeading, DocumentTable } from '../types';

export class DocxDocumentAdapter implements IDocumentAdapter {
  async extract(buffer: Buffer, fileName: string): Promise<NormalizedDocument> {
    const rawTextResult = await mammoth.extractRawText({ buffer });
    const rawText = rawTextResult.value || '';
    const sha256 = createHash('sha256').update(buffer).digest('hex');

    const htmlResult = await mammoth.convertToHtml({ buffer });
    const html = htmlResult.value || '';

    const headings: DocumentHeading[] = [];
    const paragraphs: string[] = [];
    const tables: DocumentTable[] = [];

    // Extract headings from HTML (h1 to h6)
    const headingRegex = /<h([1-6])\b[^>]*>(.*?)<\/h\1>/gi;
    let headingMatch: RegExpExecArray | null;
    while ((headingMatch = headingRegex.exec(html)) !== null) {
      const level = parseInt(headingMatch[1], 10);
      const text = headingMatch[2].replace(/<[^>]+>/g, '').trim();
      if (text) {
        headings.push({ level, text });
      }
    }

    // Extract paragraphs from HTML (<p>)
    const pRegex = /<p\b[^>]*>(.*?)<\/p>/gi;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = pRegex.exec(html)) !== null) {
      const text = pMatch[1].replace(/<[^>]+>/g, '').trim();
      if (text) {
        paragraphs.push(text);
      }
    }

    // Extract tables from HTML (<table>...</table>)
    const tableRegex = /<table\b[^>]*>(.*?)<\/table>/gis;
    let tableMatch: RegExpExecArray | null;
    while ((tableMatch = tableRegex.exec(html)) !== null) {
      const tableContent = tableMatch[1];
      const rows: string[][] = [];
      let headers: string[] = [];

      const trRegex = /<tr\b[^>]*>(.*?)<\/tr>/gis;
      let trMatch: RegExpExecArray | null;
      let isFirstRow = true;

      while ((trMatch = trRegex.exec(tableContent)) !== null) {
        const rowContent = trMatch[1];
        const cellRegex = /<t[hd]\b[^>]*>(.*?)<\/t[hd]>/gis;
        const rowCells: string[] = [];
        let cellMatch: RegExpExecArray | null;

        while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
          rowCells.push(cellMatch[1].replace(/<[^>]+>/g, '').trim());
        }

        if (rowCells.length > 0) {
          if (isFirstRow) {
            headers = rowCells;
            isFirstRow = false;
          } else {
            rows.push(rowCells);
          }
        }
      }

      if (headers.length > 0 || rows.length > 0) {
        tables.push({ headers, rows });
      }
    }

    const words = rawText.trim().split(/\s+/).filter(Boolean);

    return {
      rawText,
      headings,
      paragraphs,
      tables,
      metadata: {
        fileName,
        fileSizeBytes: buffer.length,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        characterCount: rawText.length,
        wordCount: words.length,
        extractedAt: new Date().toISOString(),
        sha256,
      },
    };
  }
}
