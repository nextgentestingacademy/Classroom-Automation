import path from 'node:path';

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_ZIP_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MB (Zip Bomb protection)
export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx'] as const;
export const CURRICULUM_STORAGE_BUCKET = 'curriculum-documents';

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  extension?: string;
  mimeType?: string;
}

export function sanitizeFileName(fileName: string): string {
  // Extract basename to eliminate directory traversal sequences
  const base = path.basename(fileName);
  // Replace all non-alphanumeric, dot, dash, or underscore characters
  const clean = base.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  // Strip consecutive dots or dashes
  return clean.replace(/\.{2,}/g, '.').slice(0, 150);
}

export function validateMagicBytes(buffer: Buffer, extension: string): boolean {
  if (buffer.length < 4) return false;

  const ext = extension.toLowerCase();
  if (ext === '.pdf') {
    // %PDF- (0x25, 0x50, 0x44, 0x46)
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }

  if (ext === '.docx' || ext === '.xlsx') {
    // PK\x03\x04 (0x50, 0x4B, 0x03, 0x04)
    return (
      buffer[0] === 0x50 &&
      buffer[1] === 0x4B &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }

  return false;
}

export function getMimeTypeForExtension(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.pdf':
      return 'application/pdf';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    default:
      return 'application/octet-stream';
  }
}

export interface ZipValidationResult {
  valid: boolean;
  error?: string;
  entryNames: string[];
}

/**
 * Deep inspection of ZIP archives (DOCX and XLSX OpenXML packages).
 * Enforces:
 * - Real Office OpenXML inner structure ([Content_Types].xml and word/ or xl/)
 * - Rejection of VBA macro binaries (vbaProject.bin)
 * - Rejection of Zip Slip directory traversal sequences (..)
 * - Rejection of embedded executables (.exe, .dll, .bat, .cmd, .sh, .ps1, etc.)
 * - Rejection of Zip Bombs (uncompressed size cap and excessive ratio)
 */
export function validateZipArchive(buffer: Buffer, ext: string): ZipValidationResult {
  // Find End of Central Directory (EOCD) record
  let eocdPos = -1;
  const searchLimit = Math.max(0, buffer.length - 65557);

  for (let i = buffer.length - 22; i >= searchLimit; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }

  if (eocdPos === -1) {
    return {
      valid: false,
      error: 'Corrupted or invalid ZIP/Office container structure.',
      entryNames: [],
    };
  }

  const totalEntries = buffer.readUInt16LE(eocdPos + 10);
  let cdOffset = buffer.readUInt32LE(eocdPos + 16);

  if (cdOffset >= buffer.length) {
    return {
      valid: false,
      error: 'Invalid Central Directory pointer in archive.',
      entryNames: [],
    };
  }

  const entryNames: string[] = [];
  let totalUncompressedSize = 0;
  const dangerousExts = ['.exe', '.dll', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.scr', '.jar', '.msi'];

  for (let i = 0; i < totalEntries; i++) {
    if (cdOffset + 46 > buffer.length) {
      return { valid: false, error: 'Premature end of archive central directory.', entryNames };
    }

    if (buffer.readUInt32LE(cdOffset) !== 0x02014b50) {
      break;
    }

    const compressedSize = buffer.readUInt32LE(cdOffset + 20);
    const uncompressedSize = buffer.readUInt32LE(cdOffset + 24);
    const fnLen = buffer.readUInt16LE(cdOffset + 28);
    const exLen = buffer.readUInt16LE(cdOffset + 30);
    const cmLen = buffer.readUInt16LE(cdOffset + 32);

    if (cdOffset + 46 + fnLen > buffer.length) {
      return { valid: false, error: 'Malformed entry filename in archive.', entryNames };
    }

    const filename = buffer.toString('utf8', cdOffset + 46, cdOffset + 46 + fnLen);
    entryNames.push(filename);

    // 1. Zip Slip Protection
    if (filename.includes('..') || filename.startsWith('/') || filename.startsWith('\\')) {
      return {
        valid: false,
        error: 'Security violation: Archive contains illegal directory traversal sequences (Zip Slip attempt).',
        entryNames,
      };
    }

    // 2. Macro & Executable Protection
    const lowerName = filename.toLowerCase();
    if (
      lowerName.includes('vbaproject.bin') ||
      lowerName.includes('vbadirection') ||
      lowerName.endsWith('.bin') && lowerName.includes('vba')
    ) {
      return {
        valid: false,
        error: 'Security violation: Macro-enabled documents containing executable VBA scripts are strictly prohibited.',
        entryNames,
      };
    }

    if (dangerousExts.some((dExt) => lowerName.endsWith(dExt))) {
      return {
        valid: false,
        error: `Security violation: Archive contains executable or script file "${filename}".`,
        entryNames,
      };
    }

    // 3. Zip Bomb Protection
    totalUncompressedSize += uncompressedSize;
    if (totalUncompressedSize > MAX_ZIP_UNCOMPRESSED_BYTES) {
      return {
        valid: false,
        error: `Security violation: Archive uncompressed size exceeds safe limit of ${MAX_ZIP_UNCOMPRESSED_BYTES / (1024 * 1024)} MB (Zip Bomb protection).`,
        entryNames,
      };
    }

    if (compressedSize > 0 && uncompressedSize / compressedSize > 100 && uncompressedSize > 10 * 1024 * 1024) {
      return {
        valid: false,
        error: 'Security violation: Archive compression ratio exceeds safe limit (Zip Bomb protection).',
        entryNames,
      };
    }

    cdOffset += 46 + fnLen + exLen + cmLen;
  }

  // 4. OpenXML Package Format Verification
  const hasContentTypes = entryNames.some((n) => n === '[Content_Types].xml');
  if (!hasContentTypes) {
    return {
      valid: false,
      error: 'Invalid Office document: Missing [Content_Types].xml package definition.',
      entryNames,
    };
  }

  if (ext === '.docx') {
    const hasWordPart = entryNames.some((n) => n.startsWith('word/'));
    if (!hasWordPart) {
      return {
        valid: false,
        error: 'Invalid Word document: Missing word/ document parts.',
        entryNames,
      };
    }
  }

  if (ext === '.xlsx') {
    const hasXlPart = entryNames.some((n) => n.startsWith('xl/'));
    if (!hasXlPart) {
      return {
        valid: false,
        error: 'Invalid Excel spreadsheet: Missing xl/ workbook parts.',
        entryNames,
      };
    }
  }

  return { valid: true, entryNames };
}

export function validateCurriculumFile(buffer: Buffer, fileName: string): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: 'The uploaded file is empty.' };
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 15MB limit (${(buffer.length / (1024 * 1024)).toFixed(2)} MB).`,
    };
  }

  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return {
      valid: false,
      error: `Unsupported file type "${ext}". Only .pdf, .docx, and .xlsx files are permitted.`,
    };
  }

  if (!validateMagicBytes(buffer, ext)) {
    return {
      valid: false,
      error: `File signature mismatch for ${ext}. The file content does not match its declared extension.`,
    };
  }

  // Deep inspection for ZIP-based formats (DOCX / XLSX)
  if (ext === '.docx' || ext === '.xlsx') {
    const zipValidation = validateZipArchive(buffer, ext);
    if (!zipValidation.valid) {
      return {
        valid: false,
        error: zipValidation.error,
      };
    }
  }

  return {
    valid: true,
    extension: ext,
    mimeType: getMimeTypeForExtension(ext),
  };
}

export function generateStoragePath(
  instituteId: string,
  subjectId: string,
  documentId: string,
  fileName: string
): string {
  const cleanName = sanitizeFileName(fileName);
  return `curriculum/${instituteId}/${subjectId}/${documentId}-${cleanName}`;
}

export async function uploadCurriculumFile(
  buffer: Buffer,
  storagePath: string,
  mimeType: string
): Promise<{ success: boolean; storagePath?: string; error?: string }> {
  try {
    const { createAdminClient } = await import('../supabase/admin');
    const supabase = createAdminClient();
    const { error } = await supabase.storage
      .from(CURRICULUM_STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      return {
        success: false,
        error: `Supabase storage upload error: ${error.message}`,
      };
    }

    return {
      success: true,
      storagePath,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Storage upload exception';
    return {
      success: false,
      error: message,
    };
  }
}
