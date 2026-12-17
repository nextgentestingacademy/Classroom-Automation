import { createHash } from 'node:crypto';
import type { IDocumentAdapter, NormalizedDocument, DocumentHeading, DocumentTable } from '../types';

export class PdfDocumentAdapter implements IDocumentAdapter {
  async extract(buffer: Buffer, fileName: string): Promise<NormalizedDocument> {
    const sha256 = createHash('sha256').update(buffer).digest('hex');

    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    let rawText = '';
    let totalPages = 1;

    try {
      const textResult = await parser.getText();
      rawText = textResult.text || '';
      totalPages = textResult.total || 1;
    } finally {
      await parser.destroy().catch(() => null);
    }

    const lines: string[] = rawText
      .split(/\r?\n/)
      .map((line: string) => line.trim())
      .filter((line: string) => line.length > 0);

    const headings: DocumentHeading[] = [];
    const paragraphs: string[] = [];
    const tables: DocumentTable[] = [];

    // Heading heuristics for syllabus / curriculum documents
    const headingPatterns = [
      /^(unit|module|chapter|section|part)\s+[0-9ivx]+[:.-]?\s*(.*)$/i,
      /^[0-9]+(\.[0-9]+)*\s+[A-Z].*$/,
      /^[A-Z\s]{4,60}$/,
    ];

    let currentParagraph: string[] = [];

    for (const line of lines) {
      const isHeadingMatch = headingPatterns.some((pattern) => pattern.test(line));
      const isShortHeading = line.length <= 80 && isHeadingMatch;

      if (isShortHeading) {
        if (currentParagraph.length > 0) {
          paragraphs.push(currentParagraph.join(' '));
          currentParagraph = [];
        }

        let level = 2;
        if (/^(unit|module|chapter)\s+[0-9ivx]+/i.test(line)) {
          level = 1;
        } else if (/^[0-9]+\.[0-9]+\.[0-9]+/.test(line)) {
          level = 3;
        } else if (/^[0-9]+\.[0-9]+/.test(line)) {
          level = 2;
        } else if (/^[0-9]+\s+/.test(line)) {
          level = 1;
        }

        headings.push({ level, text: line });
      } else {
        currentParagraph.push(line);
      }
    }

    if (currentParagraph.length > 0) {
      paragraphs.push(currentParagraph.join(' '));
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
        mimeType: 'application/pdf',
        pageCount: totalPages,
        characterCount: rawText.length,
        wordCount: words.length,
        extractedAt: new Date().toISOString(),
        sha256,
      },
    };
  }
}
