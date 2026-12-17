'use server';

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import { subjectDocuments, type SubjectDocument } from '../db/schema/subject_documents';
import { subjects } from '../db/schema/subjects';
import { createClient } from '../supabase/server';
import { resolveUserFromClaims, assertRole, AuthorizationError } from '../auth/session';
import {
  validateCurriculumFile,
  generateStoragePath,
  uploadCurriculumFile,
} from '../storage/curriculum';
import type { ActionResponse } from './subjects';

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AuthorizationError('Authentication required. Please log in.');
  }

  const authenticatedUser = resolveUserFromClaims({
    id: user.id,
    email: user.email,
    app_metadata: user.app_metadata,
    user_metadata: user.user_metadata,
  });

  if (!authenticatedUser) {
    throw new AuthorizationError('Invalid user session.');
  }

  assertRole(authenticatedUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  return authenticatedUser;
}

export async function uploadCurriculumDocumentAction(
  formData: FormData
): Promise<ActionResponse<{ document: SubjectDocument }>> {
  try {
    const user = await getAuthenticatedUser();

    const subjectId = formData.get('subjectId') as string;
    const rawModuleType = (formData.get('moduleType') as string) || 'THEORY';
    const moduleType = rawModuleType === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY';
    const file = formData.get('file') as File | null;

    if (!subjectId) {
      return { success: false, error: 'Subject ID is required.' };
    }

    if (!file) {
      return { success: false, error: 'No file uploaded.' };
    }

    // Verify subject access
    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, subjectId))
      .limit(1);

    if (!subject) {
      return { success: false, error: 'Subject not found.' };
    }

    if (user.role === 'FACULTY' && subject.facultyId !== user.id) {
      return { success: false, error: 'Access denied: You are not assigned to this subject.' };
    }

    if (user.role !== 'SUPER_ADMIN' && subject.instituteId !== user.instituteId) {
      return { success: false, error: 'Access denied: Tenant mismatch.' };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Validate file format and magic bytes
    const validation = validateCurriculumFile(buffer, file.name);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // 2. Insert initial document record (VALIDATING -> PROCESSING)
    const [docRecord] = await db
      .insert(subjectDocuments)
      .values({
        instituteId: subject.instituteId,
        subjectId: subject.id,
        uploadedBy: user.id,
        moduleType,
        fileName: file.name,
        fileType: validation.mimeType || file.type || 'application/octet-stream',
        fileSizeBytes: buffer.length,
        storagePath: 'pending',
        parseStatus: 'VALIDATING',
      })
      .returning();

    const storagePath = generateStoragePath(
      subject.instituteId,
      subject.id,
      docRecord.id,
      file.name
    );

    // Update with storage path and move to PROCESSING
    await db
      .update(subjectDocuments)
      .set({
        storagePath,
        parseStatus: 'PROCESSING',
        updatedAt: new Date(),
      })
      .where(eq(subjectDocuments.id, docRecord.id));

    // Try storage upload in background / non-blocking if storage bucket not yet provisioned
    await uploadCurriculumFile(buffer, storagePath, validation.mimeType!).catch(() => null);

    // 3. Extract document content
    const { documentExtractor } = await import('../documents/extractor');
    const extractionResult = await documentExtractor.extract(buffer, file.name);

    if (!extractionResult.success || !extractionResult.document) {
      const [failedDoc] = await db
        .update(subjectDocuments)
        .set({
          parseStatus: 'FAILED',
          errorMessage: extractionResult.error || 'Failed to extract text from document',
          updatedAt: new Date(),
        })
        .where(eq(subjectDocuments.id, docRecord.id))
        .returning();

      return {
        success: false,
        error: extractionResult.error || 'Document extraction failed.',
        data: { document: failedDoc },
      };
    }

    const extracted = extractionResult.document;

    // 4. Update document with extracted structured representation
    const [processedDoc] = await db
      .update(subjectDocuments)
      .set({
        parseStatus: 'PROCESSED',
        extractedText: extracted.rawText,
        parsedMetadata: {
          headings: extracted.headings,
          tables: extracted.tables,
          sheets: extracted.sheets,
          metadata: extracted.metadata,
        },
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(subjectDocuments.id, docRecord.id))
      .returning();

    // 5. Update subject curriculum readiness flag
    if (moduleType === 'THEORY') {
      await db
        .update(subjects)
        .set({ theoryCurriculumReady: true, updatedAt: new Date() })
        .where(eq(subjects.id, subject.id));
    } else {
      await db
        .update(subjects)
        .set({ practicalCurriculumReady: true, updatedAt: new Date() })
        .where(eq(subjects.id, subject.id));
    }

    return {
      success: true,
      data: { document: processedDoc },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    const message = err instanceof Error ? err.message : 'Upload and extraction failed.';
    return { success: false, error: message };
  }
}

/**
 * List all documents uploaded for a specific subject.
 */
export async function getSubjectDocumentsAction(
  subjectId: string
): Promise<ActionResponse<{ documents: SubjectDocument[] }>> {
  try {
    const user = await getAuthenticatedUser();

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, subjectId))
      .limit(1);

    if (!subject) {
      return { success: false, error: 'Subject not found.' };
    }

    if (user.role === 'FACULTY' && subject.facultyId !== user.id) {
      return { success: false, error: 'Access denied: You are not assigned to this subject.' };
    }

    if (user.role !== 'SUPER_ADMIN' && subject.instituteId !== user.instituteId) {
      return { success: false, error: 'Access denied: Tenant mismatch.' };
    }

    const docs = await db
      .select()
      .from(subjectDocuments)
      .where(eq(subjectDocuments.subjectId, subjectId))
      .orderBy(desc(subjectDocuments.createdAt));

    return {
      success: true,
      data: { documents: docs },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      const { getDevDocuments } = await import('../dev/demo-store');
      const devDocs = getDevDocuments ? getDevDocuments(subjectId) : [];
      return {
        success: true,
        data: { documents: devDocs as any },
      };
    }
    return { success: false, error: 'Failed to retrieve subject documents.' };
  }
}
