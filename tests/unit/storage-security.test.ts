import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import {
  validateMagicBytes,
  sanitizeFileName,
  validateCurriculumFile,
  validateZipArchive,
  generateStoragePath,
  MAX_FILE_SIZE_BYTES,
} from '@/lib/storage/curriculum';

describe('Curriculum Storage Security & Validation (src/lib/storage/curriculum.ts)', () => {
  describe('validateMagicBytes', () => {
    it('validates authentic PDF magic bytes (%PDF-)', () => {
      const validPdfBuffer = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
      expect(validateMagicBytes(validPdfBuffer, '.pdf')).toBe(true);
    });

    it('rejects spoofed PDF files (e.g. text or html renamed to .pdf)', () => {
      const spoofedPdfBuffer = Buffer.from('<html><body>Fake PDF</body></html>');
      expect(validateMagicBytes(spoofedPdfBuffer, '.pdf')).toBe(false);
    });

    it('validates authentic DOCX magic bytes (PK\\x03\\x04)', () => {
      const validDocxBuffer = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);
      expect(validateMagicBytes(validDocxBuffer, '.docx')).toBe(true);
    });

    it('validates authentic XLSX magic bytes (PK\\x03\\x04)', () => {
      const validXlsxBuffer = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);
      expect(validateMagicBytes(validXlsxBuffer, '.xlsx')).toBe(true);
    });

    it('rejects spoofed DOCX files (e.g. PNG image renamed to .docx)', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(validateMagicBytes(pngBuffer, '.docx')).toBe(false);
    });

    it('rejects buffers smaller than 4 bytes', () => {
      const tinyBuffer = Buffer.from([0x25, 0x50]);
      expect(validateMagicBytes(tinyBuffer, '.pdf')).toBe(false);
    });
  });

  describe('sanitizeFileName', () => {
    it('strips directory traversal attempts with forward and backward slashes', () => {
      const malicious1 = '../../../../etc/passwd';
      expect(sanitizeFileName(malicious1)).not.toContain('..');
      expect(sanitizeFileName(malicious1)).not.toContain('/');

      const malicious2 = '..\\..\\windows\\system32\\cmd.exe';
      expect(sanitizeFileName(malicious2)).not.toContain('..');
      expect(sanitizeFileName(malicious2)).not.toContain('\\');
    });

    it('sanitizes spaces and special punctuation into underscores', () => {
      const dirty = 'My Course Syllabus (Version 1.0) [Final]!.pdf';
      const clean = sanitizeFileName(dirty);
      expect(clean).toBe('My_Course_Syllabus__Version_1.0___Final__.pdf');
      expect(clean).not.toContain(' ');
      expect(clean).not.toContain('(');
      expect(clean).not.toContain('!');
    });

    it('truncates excessively long file names to 150 characters', () => {
      const longName = 'a'.repeat(200) + '.pdf';
      const clean = sanitizeFileName(longName);
      expect(clean.length).toBeLessThanOrEqual(150);
    });
  });

  describe('validateCurriculumFile', () => {
    it('rejects empty file buffers', () => {
      const result = validateCurriculumFile(Buffer.alloc(0), 'curriculum.pdf');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('file is empty');
    });

    it('rejects files exceeding the 15MB limit', () => {
      // 15MB + 1 byte
      const oversizedBuffer = Buffer.alloc(MAX_FILE_SIZE_BYTES + 1);
      const result = validateCurriculumFile(oversizedBuffer, 'huge_syllabus.pdf');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds the 15MB limit');
    });

    it('rejects unapproved file extensions (e.g. .mp4, .exe, .sh)', () => {
      const buffer = Buffer.from([0x25, 0x50, 0x44, 0x46]);
      const result = validateCurriculumFile(buffer, 'exploit.sh');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported file type');
    });

    it('accepts valid PDF with correct magic bytes and returns MIME type', () => {
      const pdfBuffer = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
      const result = validateCurriculumFile(pdfBuffer, 'cs101_syllabus.pdf');
      expect(result.valid).toBe(true);
      expect(result.mimeType).toBe('application/pdf');
      expect(result.extension).toBe('.pdf');
    });

    it('validates authentic XLSX workbook generated with SheetJS', () => {
      // Generate genuine XLSX using SheetJS
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet([['Session', 'Topic'], ['1', 'Intro to Networks']]);
      XLSX.utils.book_append_sheet(wb, ws, 'Curriculum');
      const xlsxBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = validateCurriculumFile(xlsxBuffer, 'network_curriculum.xlsx');
      expect(result.valid).toBe(true);
      expect(result.mimeType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      expect(result.extension).toBe('.xlsx');
    });
  });

  describe('validateZipArchive (DOCX & XLSX Deep Inspection)', () => {
    function createMockZip(entries: { name: string; content?: string }[]): Buffer {
      const localHeaders: Buffer[] = [];
      const cdHeaders: Buffer[] = [];
      let offset = 0;

      for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name, 'utf8');
        const contentBuf = Buffer.from(entry.content || 'test content', 'utf8');

        // Local header: 30 bytes + name + content
        const lh = Buffer.alloc(30);
        lh.writeUInt32LE(0x04034b50, 0);
        lh.writeUInt16LE(20, 4); // version needed
        lh.writeUInt16LE(0, 6); // flags
        lh.writeUInt16LE(0, 8); // compression: none
        lh.writeUInt16LE(0, 10); // time
        lh.writeUInt16LE(0, 12); // date
        lh.writeUInt32LE(0, 14); // crc32
        lh.writeUInt32LE(contentBuf.length, 18); // compressed size
        lh.writeUInt32LE(contentBuf.length, 22); // uncompressed size
        lh.writeUInt16LE(nameBuf.length, 26);
        lh.writeUInt16LE(0, 28); // extra len

        localHeaders.push(Buffer.concat([lh, nameBuf, contentBuf]));

        // Central directory entry: 46 bytes + name
        const cde = Buffer.alloc(46);
        cde.writeUInt32LE(0x02014b50, 0);
        cde.writeUInt16LE(20, 4); // version made by
        cde.writeUInt16LE(20, 6); // version needed
        cde.writeUInt16LE(0, 8); // flags
        cde.writeUInt16LE(0, 10); // compression
        cde.writeUInt16LE(0, 12); // time
        cde.writeUInt16LE(0, 14); // date
        cde.writeUInt32LE(0, 16); // crc32
        cde.writeUInt32LE(contentBuf.length, 20); // compressed
        cde.writeUInt32LE(contentBuf.length, 24); // uncompressed
        cde.writeUInt16LE(nameBuf.length, 28);
        cde.writeUInt16LE(0, 30); // extra len
        cde.writeUInt16LE(0, 32); // comment len
        cde.writeUInt16LE(0, 34); // disk start
        cde.writeUInt16LE(0, 36); // internal attr
        cde.writeUInt32LE(0, 38); // external attr
        cde.writeUInt32LE(offset, 42); // local header offset

        cdHeaders.push(Buffer.concat([cde, nameBuf]));
        offset += lh.length + nameBuf.length + contentBuf.length;
      }

      const cdBuffer = Buffer.concat(cdHeaders);

      // EOCD: 22 bytes
      const eocd = Buffer.alloc(22);
      eocd.writeUInt32LE(0x06054b50, 0);
      eocd.writeUInt16LE(0, 4); // disk num
      eocd.writeUInt16LE(0, 6); // cd disk num
      eocd.writeUInt16LE(entries.length, 8); // total entries on disk
      eocd.writeUInt16LE(entries.length, 10); // total entries
      eocd.writeUInt32LE(cdBuffer.length, 12); // cd size
      eocd.writeUInt32LE(offset, 16); // cd offset
      eocd.writeUInt16LE(0, 20); // comment len

      return Buffer.concat([...localHeaders, cdBuffer, eocd]);
    }

    it('validates well-formed DOCX OpenXML package structure', () => {
      const validDocxZip = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: '_rels/.rels', content: '<Relationships></Relationships>' },
        { name: 'word/document.xml', content: '<w:document></w:document>' },
      ]);

      const result = validateZipArchive(validDocxZip, '.docx');
      expect(result.valid).toBe(true);
      expect(result.entryNames).toContain('[Content_Types].xml');
      expect(result.entryNames).toContain('word/document.xml');
    });

    it('rejects ZIP missing [Content_Types].xml as non-Office container', () => {
      const nonOfficeZip = createMockZip([
        { name: 'document.txt', content: 'hello world' },
      ]);

      const result = validateZipArchive(nonOfficeZip, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Missing [Content_Types].xml');
    });

    it('rejects DOCX missing word/ document parts', () => {
      const incompleteDocx = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: 'random/data.xml', content: '<data></data>' },
      ]);

      const result = validateZipArchive(incompleteDocx, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Missing word/ document parts');
    });

    it('rejects XLSX missing xl/ workbook parts', () => {
      const incompleteXlsx = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: 'word/document.xml', content: '<w:document></w:document>' },
      ]);

      const result = validateZipArchive(incompleteXlsx, '.xlsx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Missing xl/ workbook parts');
    });

    it('strictly blocks VBA macro binary (vbaProject.bin)', () => {
      const macroZip = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: 'word/document.xml', content: '<w:document></w:document>' },
        { name: 'word/vbaProject.bin', content: 'MALICIOUS_MACRO_BYTECODE' },
      ]);

      const result = validateZipArchive(macroZip, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Macro-enabled documents containing executable VBA scripts are strictly prohibited');

      // Also verify top-level validation blocks it
      const fileValidation = validateCurriculumFile(macroZip, 'macro_infected.docx');
      expect(fileValidation.valid).toBe(false);
      expect(fileValidation.error).toContain('Macro-enabled documents');
    });

    it('strictly blocks Zip Slip directory traversal sequences (../)', () => {
      const zipSlip = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: 'word/../../../../evil.sh', content: 'echo hacked' },
      ]);

      const result = validateZipArchive(zipSlip, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Zip Slip attempt');
    });

    it('strictly blocks embedded executable files (.exe, .dll, .bat, .cmd, .sh)', () => {
      const exeZip = createMockZip([
        { name: '[Content_Types].xml', content: '<Types></Types>' },
        { name: 'word/payload.exe', content: 'MZ...' },
      ]);

      const result = validateZipArchive(exeZip, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('contains executable or script file "word/payload.exe"');
    });

    it('rejects corrupted archives without valid EOCD marker', () => {
      const corrupted = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00]);
      const result = validateZipArchive(corrupted, '.docx');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Corrupted or invalid ZIP/Office container structure');
    });
  });

  describe('generateStoragePath', () => {
    it('constructs isolated paths segmented by institute and subject IDs', () => {
      const instId = '11111111-1111-1111-1111-111111111111';
      const subjId = '22222222-2222-2222-2222-222222222222';
      const docId = '33333333-3333-3333-3333-333333333333';
      const rawName = '../../Course Syllabus (2026).pdf';

      const path = generateStoragePath(instId, subjId, docId, rawName);
      expect(path).toBe(
        `curriculum/${instId}/${subjId}/${docId}-Course_Syllabus__2026_.pdf`
      );
      expect(path).not.toContain('..');
    });
  });
});
