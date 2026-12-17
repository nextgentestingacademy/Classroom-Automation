import { createHash } from 'node:crypto';
import * as XLSX from 'xlsx';
import type { IDocumentAdapter, NormalizedDocument, DocumentHeading, DocumentTable, SpreadsheetSheet } from '../types';

export class XlsxDocumentAdapter implements IDocumentAdapter {
  async extract(buffer: Buffer, fileName: string): Promise<NormalizedDocument> {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sha256 = createHash('sha256').update(buffer).digest('hex');

    const headings: DocumentHeading[] = [];
    const paragraphs: string[] = [];
    const tables: DocumentTable[] = [];
    const sheets: SpreadsheetSheet[] = [];
    const textSections: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      headings.push({ level: 1, text: `Sheet: ${sheetName}` });
      textSections.push(`=== Sheet: ${sheetName} ===`);

      const worksheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as (string | number | boolean | null)[][];

      if (!rawRows || rawRows.length === 0) {
        continue;
      }

      // Filter out completely empty rows
      const nonEmptyRows = rawRows.filter((row) =>
        Array.isArray(row) && row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '')
      );

      if (nonEmptyRows.length === 0) {
        continue;
      }

      const headerRow = nonEmptyRows[0];
      const headers = headerRow.map((cell) => (cell !== null && cell !== undefined ? String(cell).trim() : ''));
      const dataRows = nonEmptyRows.slice(1);

      const tableRows: string[][] = dataRows.map((row) =>
        row.map((cell) => (cell !== null && cell !== undefined ? String(cell).trim() : ''))
      );

      tables.push({
        caption: sheetName,
        headers,
        rows: tableRows,
      });

      sheets.push({
        name: sheetName,
        rowCount: nonEmptyRows.length,
        columnCount: headers.length,
        headers,
        rows: nonEmptyRows,
      });

      // Also create textual representation for NLP / AI retrieval
      const rowStrings = nonEmptyRows.map((row) =>
        row
          .map((c) => (c !== null && c !== undefined ? String(c).trim() : ''))
          .filter(Boolean)
          .join(' | ')
      );
      paragraphs.push(`Sheet "${sheetName}" contains ${nonEmptyRows.length} rows.`);
      textSections.push(rowStrings.join('\n'));
    }

    const rawText = textSections.join('\n\n');
    const words = rawText.trim().split(/\s+/).filter(Boolean);

    return {
      rawText,
      headings,
      paragraphs,
      tables,
      sheets,
      metadata: {
        fileName,
        fileSizeBytes: buffer.length,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sheetCount: workbook.SheetNames.length,
        characterCount: rawText.length,
        wordCount: words.length,
        extractedAt: new Date().toISOString(),
        sha256,
      },
    };
  }
}
