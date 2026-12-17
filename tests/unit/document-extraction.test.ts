import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { XlsxDocumentAdapter } from '@/lib/documents/adapters/xlsx';
import { DocxDocumentAdapter } from '@/lib/documents/adapters/docx';
import { DocumentExtractor, documentExtractor } from '@/lib/documents/extractor';

describe('Document Extraction Foundation (src/lib/documents/)', () => {
  describe('XlsxDocumentAdapter', () => {
    it('extracts structured sheets, tables, and metadata from an Excel workbook', async () => {
      // Generate in-memory XLSX workbook
      const wb = XLSX.utils.book_new();
      const wsData = [
        ['Session Number', 'Topic Title', 'Hours', 'Prerequisites'],
        [1, 'Introduction to Computer Systems', 2, 'None'],
        [2, 'Process Management & Scheduling', 2, 'Session 1'],
        [3, 'Memory Management & Virtual Memory', 2, 'Session 2'],
      ];
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, 'Operating_Systems');

      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

      const adapter = new XlsxDocumentAdapter();
      const result = await adapter.extract(buffer, 'curriculum.xlsx');

      expect(result).toBeDefined();
      expect(result.metadata.fileName).toBe('curriculum.xlsx');
      expect(result.metadata.sheetCount).toBe(1);
      expect(result.metadata.mimeType).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      expect(result.metadata.sha256).toBeDefined();

      // Check extracted sheets
      expect(result.sheets).toBeDefined();
      expect(result.sheets?.length).toBe(1);
      const sheet = result.sheets![0];
      expect(sheet.name).toBe('Operating_Systems');
      expect(sheet.rowCount).toBe(4);
      expect(sheet.columnCount).toBe(4);
      expect(sheet.headers).toEqual(['Session Number', 'Topic Title', 'Hours', 'Prerequisites']);

      // Check extracted tables
      expect(result.tables.length).toBe(1);
      expect(result.tables[0].caption).toBe('Operating_Systems');
      expect(result.tables[0].rows.length).toBe(3);

      // Check headings
      expect(result.headings.length).toBeGreaterThanOrEqual(1);
      expect(result.headings[0].text).toBe('Sheet: Operating_Systems');

      // Check raw text contains topics
      expect(result.rawText).toContain('Introduction to Computer Systems');
      expect(result.rawText).toContain('Memory Management');
    });
  });

  describe('DocxDocumentAdapter', () => {
    it('adapter is defined and implements IDocumentAdapter contract', () => {
      const adapter = new DocxDocumentAdapter();
      expect(adapter.extract).toBeTypeOf('function');
    });
  });

  describe('DocumentExtractor', () => {
    it('rejects empty buffers', async () => {
      const extractor = new DocumentExtractor();
      const result = await extractor.extract(Buffer.alloc(0), 'empty.xlsx');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Document buffer is empty');
    });

    it('rejects unsupported file formats (e.g. .exe, .zip, .txt)', async () => {
      const extractor = new DocumentExtractor();
      const dummyBuffer = Buffer.from('console.log("hello");');
      const result = await extractor.extract(dummyBuffer, 'script.exe');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported file format ".exe"');
    });

    it('successfully extracts an XLSX file via the unified extractor', async () => {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet([
        ['Unit', 'Subject'],
        ['Unit 1', 'Relational Algebra'],
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Syllabus');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

      const result = await documentExtractor.extract(buffer, 'syllabus.xlsx');
      expect(result.success).toBe(true);
      expect(result.document).toBeDefined();
      expect(result.document?.metadata.fileName).toBe('syllabus.xlsx');
      expect(result.document?.rawText).toContain('Relational Algebra');
    });
  });
});
