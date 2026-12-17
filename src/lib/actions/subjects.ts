'use server';

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import { subjects, type Subject } from '../db/schema/subjects';
import { createClient } from '../supabase/server';
import { assertAuthenticatedUser, assertRole, AuthorizationError } from '../auth/session';
import {
  subjectDraftSchema,
  subjectFinalizeSchema,
  type SubjectDraftInput,
  type SubjectFinalizeInput,
} from '../validations/subject';
import { cleanupStaleValues } from '../subject-config/dependencies';

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Resolves and authorizes the current user from the session cookie.
 */
async function getAuthenticatedUser() {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  return user;
}

/**
 * Create a new Subject draft.
 */
export async function createSubjectDraftAction(
  rawInput: SubjectDraftInput
): Promise<ActionResponse<{ subject: Subject }>> {
  try {
    const user = await getAuthenticatedUser();

    const parseResult = subjectDraftSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Validation failed.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const cleaned = cleanupStaleValues(parseResult.data);

    // Check code uniqueness within institute
    const existing = await db
      .select({ id: subjects.id })
      .from(subjects)
      .where(
        and(
          eq(subjects.instituteId, user.instituteId),
          eq(subjects.code, cleaned.code)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return {
        success: false,
        error: `A course with code "${cleaned.code}" already exists in this institution.`,
      };
    }

    const [newSubject] = await db
      .insert(subjects)
      .values({
        instituteId: user.instituteId,
        facultyId: user.id,
        name: cleaned.name,
        code: cleaned.code,
        theoryRequired: cleaned.theoryRequired,
        practicalRequired: cleaned.practicalRequired,
        theoryCurriculumReady: cleaned.theoryCurriculumReady ?? false,
        practicalCurriculumReady: cleaned.practicalCurriculumReady ?? false,
        theorySessionsCount: cleaned.theorySessionsCount ?? null,
        theoryHoursPerSession:
          cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
        practicalSessionsCount: cleaned.practicalSessionsCount ?? null,
        practicalHoursPerSession:
          cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
        theoryTopicsAvailable: cleaned.theoryTopicsAvailable ?? false,
        practicalTopicsAvailable: cleaned.practicalTopicsAvailable ?? false,
        programmingLanguage: cleaned.programmingLanguage ?? null,
        languageVersion: cleaned.languageVersion ?? null,
        frameworkLibrary: cleaned.frameworkLibrary ?? null,
        runtimeCompiler: cleaned.runtimeCompiler ?? null,
        devEnvironment: cleaned.devEnvironment ?? null,
        practicalAssessmentType: cleaned.practicalAssessmentType ?? 'PROGRAMMING',
        toolPlatform: cleaned.toolPlatform ?? null,
        toolVersion: cleaned.toolVersion ?? null,
        environmentRequirements: cleaned.environmentRequirements ?? null,
        status: 'DRAFT',
      })
      .returning();

    return {
      success: true,
      data: { subject: newSubject },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      const { saveDevSubject } = await import('../dev/demo-store');
      const crypto = await import('crypto');
      const parseResult = subjectDraftSchema.safeParse(rawInput);
      if (parseResult.success) {
        const user = await getAuthenticatedUser();
        const cleaned = cleanupStaleValues(parseResult.data);
        const subject = {
          id: crypto.randomUUID(),
          instituteId: user.instituteId,
          facultyId: user.id,
          name: cleaned.name,
          code: cleaned.code,
          theoryRequired: cleaned.theoryRequired,
          practicalRequired: cleaned.practicalRequired,
          theoryCurriculumReady: cleaned.theoryCurriculumReady ?? false,
          practicalCurriculumReady: cleaned.practicalCurriculumReady ?? false,
          theorySessionsCount: cleaned.theorySessionsCount ?? null,
          theoryHoursPerSession:
            cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
          practicalSessionsCount: cleaned.practicalSessionsCount ?? null,
          practicalHoursPerSession:
            cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
          theoryTopicsAvailable: cleaned.theoryTopicsAvailable ?? false,
          practicalTopicsAvailable: cleaned.practicalTopicsAvailable ?? false,
          programmingLanguage: cleaned.programmingLanguage ?? null,
          languageVersion: cleaned.languageVersion ?? null,
          frameworkLibrary: cleaned.frameworkLibrary ?? null,
          runtimeCompiler: cleaned.runtimeCompiler ?? null,
          devEnvironment: cleaned.devEnvironment ?? null,
          practicalAssessmentType: cleaned.practicalAssessmentType ?? 'PROGRAMMING',
          toolPlatform: cleaned.toolPlatform ?? null,
          toolVersion: cleaned.toolVersion ?? null,
          environmentRequirements: cleaned.environmentRequirements ?? null,
          status: 'DRAFT',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        saveDevSubject(subject);
        return { success: true, data: { subject: subject as Subject } };
      }
    }
    const message = err instanceof Error ? err.message : 'Failed to create subject draft.';
    return { success: false, error: message };
  }
}

/**
 * Update an existing Subject configuration (Draft or Configured).
 */
export async function updateSubjectConfigAction(
  subjectId: string,
  rawInput: SubjectDraftInput
): Promise<ActionResponse<{ subject: Subject }>> {
  try {
    const user = await getAuthenticatedUser();

    // Verify existing subject and ownership
    const [existing] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, subjectId))
      .limit(1);

    if (!existing) {
      return { success: false, error: 'Subject not found.' };
    }

    if (user.role === 'FACULTY' && existing.facultyId !== user.id) {
      return { success: false, error: 'Access denied: You are not assigned to this subject.' };
    }

    if (user.role !== 'SUPER_ADMIN' && existing.instituteId !== user.instituteId) {
      return { success: false, error: 'Access denied: Tenant mismatch.' };
    }

    const parseResult = subjectDraftSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Validation failed.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const cleaned = cleanupStaleValues(parseResult.data);

    // If code is being changed, check uniqueness
    if (cleaned.code !== existing.code) {
      const codeCheck = await db
        .select({ id: subjects.id })
        .from(subjects)
        .where(
          and(
            eq(subjects.instituteId, existing.instituteId),
            eq(subjects.code, cleaned.code)
          )
        )
        .limit(1);

      if (codeCheck.length > 0 && codeCheck[0].id !== subjectId) {
        return {
          success: false,
          error: `A course with code "${cleaned.code}" already exists in this institution.`,
        };
      }
    }

    const [updatedSubject] = await db
      .update(subjects)
      .set({
        name: cleaned.name,
        code: cleaned.code,
        theoryRequired: cleaned.theoryRequired,
        practicalRequired: cleaned.practicalRequired,
        theoryCurriculumReady: cleaned.theoryCurriculumReady ?? false,
        practicalCurriculumReady: cleaned.practicalCurriculumReady ?? false,
        theorySessionsCount: cleaned.theorySessionsCount ?? null,
        theoryHoursPerSession:
          cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
        practicalSessionsCount: cleaned.practicalSessionsCount ?? null,
        practicalHoursPerSession:
          cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
        theoryTopicsAvailable: cleaned.theoryTopicsAvailable ?? false,
        practicalTopicsAvailable: cleaned.practicalTopicsAvailable ?? false,
        programmingLanguage: cleaned.programmingLanguage ?? null,
        languageVersion: cleaned.languageVersion ?? null,
        frameworkLibrary: cleaned.frameworkLibrary ?? null,
        runtimeCompiler: cleaned.runtimeCompiler ?? null,
        devEnvironment: cleaned.devEnvironment ?? null,
        practicalAssessmentType: cleaned.practicalAssessmentType ?? 'PROGRAMMING',
        toolPlatform: cleaned.toolPlatform ?? null,
        toolVersion: cleaned.toolVersion ?? null,
        environmentRequirements: cleaned.environmentRequirements ?? null,
        updatedAt: new Date(),
      })
      .where(eq(subjects.id, subjectId))
      .returning();

    return {
      success: true,
      data: { subject: updatedSubject },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      const { getDevSubject, saveDevSubject } = await import('../dev/demo-store');
      const existing = getDevSubject(subjectId);
      const parseResult = subjectDraftSchema.safeParse(rawInput);
      if (existing && parseResult.success) {
        const cleaned = cleanupStaleValues(parseResult.data);
        const updated = {
          ...existing,
          ...cleaned,
          theoryHoursPerSession:
            cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
          practicalHoursPerSession:
            cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
          updatedAt: new Date(),
        };
        saveDevSubject(updated);
        return { success: true, data: { subject: updated as Subject } };
      }
    }
    const message = err instanceof Error ? err.message : 'Failed to update subject.';
    return { success: false, error: message };
  }
}

/**
 * Finalize Subject Configuration (A through K fully verified).
 */
export async function finalizeSubjectConfigAction(
  subjectId: string,
  rawInput: SubjectFinalizeInput
): Promise<ActionResponse<{ subject: Subject }>> {
  try {
    const user = await getAuthenticatedUser();

    const [existing] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, subjectId))
      .limit(1);

    if (!existing) {
      return { success: false, error: 'Subject not found.' };
    }

    if (user.role === 'FACULTY' && existing.facultyId !== user.id) {
      return { success: false, error: 'Access denied: You are not assigned to this subject.' };
    }

    if (user.role !== 'SUPER_ADMIN' && existing.instituteId !== user.instituteId) {
      return { success: false, error: 'Access denied: Tenant mismatch.' };
    }

    // Full strict validation across all dependent fields
    const parseResult = subjectFinalizeSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Cannot finalize subject: Configuration requirements are not satisfied.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const cleaned = cleanupStaleValues(parseResult.data);

    const [finalizedSubject] = await db
      .update(subjects)
      .set({
        name: cleaned.name,
        code: cleaned.code,
        theoryRequired: cleaned.theoryRequired,
        practicalRequired: cleaned.practicalRequired,
        theoryCurriculumReady: cleaned.theoryCurriculumReady ?? false,
        practicalCurriculumReady: cleaned.practicalCurriculumReady ?? false,
        theorySessionsCount: cleaned.theorySessionsCount ?? null,
        theoryHoursPerSession:
          cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
        practicalSessionsCount: cleaned.practicalSessionsCount ?? null,
        practicalHoursPerSession:
          cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
        theoryTopicsAvailable: cleaned.theoryTopicsAvailable ?? false,
        practicalTopicsAvailable: cleaned.practicalTopicsAvailable ?? false,
        programmingLanguage: cleaned.programmingLanguage ?? null,
        languageVersion: cleaned.languageVersion ?? null,
        frameworkLibrary: cleaned.frameworkLibrary ?? null,
        runtimeCompiler: cleaned.runtimeCompiler ?? null,
        devEnvironment: cleaned.devEnvironment ?? null,
        practicalAssessmentType: cleaned.practicalAssessmentType ?? 'PROGRAMMING',
        toolPlatform: cleaned.toolPlatform ?? null,
        toolVersion: cleaned.toolVersion ?? null,
        environmentRequirements: cleaned.environmentRequirements ?? null,
        status: 'CONFIGURED',
        updatedAt: new Date(),
      })
      .where(eq(subjects.id, subjectId))
      .returning();

    return {
      success: true,
      data: { subject: finalizedSubject },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      const { getDevSubject, saveDevSubject } = await import('../dev/demo-store');
      const parseResult = subjectFinalizeSchema.safeParse(rawInput);
      if (!parseResult.success) {
        return {
          success: false,
          error: 'Cannot finalize subject: Configuration requirements are not satisfied.',
          fieldErrors: parseResult.error.flatten().fieldErrors,
        };
      }
      const existing = getDevSubject(subjectId);
      if (existing) {
        const cleaned = cleanupStaleValues(parseResult.data);
        const updated = {
          ...existing,
          ...cleaned,
          theoryHoursPerSession:
            cleaned.theoryHoursPerSession != null ? String(cleaned.theoryHoursPerSession) : null,
          practicalHoursPerSession:
            cleaned.practicalHoursPerSession != null ? String(cleaned.practicalHoursPerSession) : null,
          status: 'CONFIGURED',
          updatedAt: new Date(),
        };
        saveDevSubject(updated);
        return { success: true, data: { subject: updated as Subject } };
      }
    }
    const message = err instanceof Error ? err.message : 'Failed to finalize subject.';
    return { success: false, error: message };
  }
}

/**
 * Retrieve a single subject by ID.
 */
export async function getSubjectAction(
  subjectId: string
): Promise<ActionResponse<{ subject: Subject }>> {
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

    return {
      success: true,
      data: { subject },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      const { getDevSubject } = await import('../dev/demo-store');
      const devSubject = getDevSubject(subjectId);
      if (devSubject) {
        return {
          success: true,
          data: { subject: devSubject as Subject },
        };
      }
    }
    return { success: false, error: 'Failed to retrieve subject.' };
  }
}

/**
 * List all subjects assigned to or manageable by the current user.
 */
export async function listFacultySubjectsAction(): Promise<ActionResponse<{ subjects: Subject[] }>> {
  try {
    const user = await getAuthenticatedUser();

    let query;
    if (user.role === 'SUPER_ADMIN') {
      query = db.select().from(subjects).orderBy(desc(subjects.updatedAt));
    } else if (user.role === 'INSTITUTE_ADMIN') {
      query = db
        .select()
        .from(subjects)
        .where(eq(subjects.instituteId, user.instituteId))
        .orderBy(desc(subjects.updatedAt));
    } else {
      // FACULTY
      query = db
        .select()
        .from(subjects)
        .where(
          and(
            eq(subjects.instituteId, user.instituteId),
            eq(subjects.facultyId, user.id)
          )
        )
        .orderBy(desc(subjects.updatedAt));
    }

    const results = await query;
    return {
      success: true,
      data: { subjects: results },
    };
  } catch (err: unknown) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    if (process.env.NODE_ENV !== 'production') {
      try {
        const user = await getAuthenticatedUser();
        const { getDevSubjects } = await import('../dev/demo-store');
        const devSubjects = getDevSubjects(user.role, user.id);
        return {
          success: true,
          data: { subjects: devSubjects as Subject[] },
        };
      } catch {
        // Ignore fallback failure
      }
    }
    return { success: false, error: 'Failed to list subjects.' };
  }
}
