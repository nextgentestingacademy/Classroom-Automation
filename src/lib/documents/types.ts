/**
 * Document Ingestion & Extraction Types
 * Specification: /docs/phase1_implementation_plan.md
 */

export interface DocumentHeading {
  level: number;
  text: string;
}

export interface DocumentTable {
  headers: string[];
  rows: string[][];
  caption?: string;
}

export interface SpreadsheetSheet {
  name: string;
  rowCount: number;
  columnCount: number;
  headers: string[];
  rows: (string | number | boolean | null)[][];
}

export interface DocumentMetadata {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  pageCount?: number;
  sheetCount?: number;
  characterCount: number;
  wordCount: number;
  extractedAt: string;
  sha256?: string;
}

export interface NormalizedDocument {
  rawText: string;
  headings: DocumentHeading[];
  paragraphs: string[];
  tables: DocumentTable[];
  sheets?: SpreadsheetSheet[];
  metadata: DocumentMetadata;
}

export interface DocumentExtractorResult {
  success: boolean;
  document?: NormalizedDocument;
  error?: string;
}

export interface IDocumentAdapter {
  extract(buffer: Buffer, fileName: string): Promise<NormalizedDocument>;
}
