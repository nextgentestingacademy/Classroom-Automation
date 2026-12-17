import path from 'node:path';
import type { IDocumentAdapter, NormalizedDocument, DocumentExtractorResult } from './types';

export class DocumentExtractor {
  private adapters: Map<string, IDocumentAdapter> = new Map();

  registerAdapter(extensionWithDot: string, adapter: IDocumentAdapter): void {
    this.adapters.set(extensionWithDot.toLowerCase(), adapter);
  }

  private async getAdapter(ext: string): Promise<IDocumentAdapter | null> {
    const existing = this.adapters.get(ext);
    if (existing) return existing;

    if (ext === '.pdf') {
      const { PdfDocumentAdapter } = await import('./adapters/pdf');
      const adapter = new PdfDocumentAdapter();
      this.adapters.set('.pdf', adapter);
      return adapter;
    }
    if (ext === '.docx') {
      const { DocxDocumentAdapter } = await import('./adapters/docx');
      const adapter = new DocxDocumentAdapter();
      this.adapters.set('.docx', adapter);
      return adapter;
    }
    if (ext === '.xlsx' || ext === '.xls') {
      const { XlsxDocumentAdapter } = await import('./adapters/xlsx');
      const adapter = new XlsxDocumentAdapter();
      this.adapters.set('.xlsx', adapter);
      this.adapters.set('.xls', adapter);
      return adapter;
    }
    return null;
  }

  async extract(buffer: Buffer, fileName: string): Promise<DocumentExtractorResult> {
    try {
      if (!buffer || buffer.length === 0) {
        return {
          success: false,
          error: 'Document buffer is empty.',
        };
      }

      const ext = path.extname(fileName).toLowerCase();
      const adapter = await this.getAdapter(ext);

      if (!adapter) {
        return {
          success: false,
          error: `Unsupported file format "${ext}". Supported formats are: .pdf, .docx, .xlsx`,
        };
      }

      const document = await adapter.extract(buffer, fileName);
      return {
        success: true,
        document,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown extraction failure';
      return {
        success: false,
        error: `Failed to extract document contents: ${message}`,
      };
    }
  }
}

export const documentExtractor = new DocumentExtractor();
