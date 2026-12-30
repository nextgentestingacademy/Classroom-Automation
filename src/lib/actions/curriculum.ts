'use server';

import crypto from 'crypto';
import { validateRegenerationInstruction } from '../curriculum/regeneration-validator';
import { SelectiveRegenerationEngine } from '../curriculum/selective-regeneration-engine';

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import * as schema from '../db/schema';
import {
  curricula,
  curriculumVersions,
  curriculumQualityReviews,
  subjects,
  subjectDocuments,
  users,
  type CurriculumStatus,
} from '../db/schema';
import { assertAuthenticatedUser, assertRole, assertTenant } from '../auth/session';
import { determineCurriculumScenario } from '../curriculum/decision';
import { validateCurriculumDeterministically } from '../curriculum/deterministic-validator';
import { validateAcademicSubject } from '../curriculum/academic-subject-validator';
import { verifyReferenceBook } from '../curriculum/reference-book-service';
import { validateSubjectRelevance } from '../curriculum/subject-relevance-validator';
import {
  validateCurriculumQuality,
  evaluateApprovalReadiness,
} from '../curriculum/quality-validator';
import {
  computeCurriculumContentHash,
  computeStableFindingId,
  computeFindingCounts,
  markFindingsStale,
  acquireReviewLock,
  releaseReviewLock,
  executeQualityReview,
  resolveGeminiKeyStatus,
} from '../curriculum/quality-review-service';
import {
  materializeCurriculumHierarchy,
  calculateNextDraftVersion,
  calculateApprovedVersion,
  validateStateTransition,
  ImmutabilityViolationError,
  ConcurrencyConflictError,
} from '../curriculum/versioning';
import { aiClient, AiServiceError, resolveTargetModel, sanitizeAiErrorMessage } from '../ai/client';
import { curriculumGenerationPrompt } from '../ai/prompts/curriculum-generation';
import { curriculumTransformationPrompt } from '../ai/prompts/curriculum-transformation';
import { curriculumNormalizationPrompt } from '../ai/prompts/curriculum-normalization';
import { selectiveRegenerationPrompt } from '../ai/prompts/selective-regeneration';
import type {
  CurriculumTrackType,
  StructuredCurriculumTree,
  CurriculumModuleItem,
  ValidationSummary,
  QualityFinding,
  CurriculumQualityReviewRecord,
  QualityReviewTrigger,
} from '../curriculum/types';
import { logger } from '../logger';
import { recordAuditLog } from '../audit';

// ---------------------------------------------------------------------------
// Quality Review Persistence & History Helpers (DB + Dev Store Mirror)
// ---------------------------------------------------------------------------

function mapDbReviewToRecord(row: any): CurriculumQualityReviewRecord {
  return {
    id: row.id,
    instituteId: row.instituteId,
    subjectId: row.subjectId,
    curriculumId: row.curriculumId,
    curriculumVersionId: row.curriculumVersionId,
    curriculumVersionNumber: row.curriculumVersionNumber,
    contentHash: row.contentHash,
    reviewedAt:
      row.reviewedAt instanceof Date ? row.reviewedAt.toISOString() : String(row.reviewedAt),
    actorId: row.actorId || '',
    trigger: row.trigger as QualityReviewTrigger,
    status: row.status as 'COMPLETED' | 'FAILED',
    deterministicValid: Boolean(row.deterministicValid),
    deterministicErrors: (row.deterministicErrors as string[]) || [],
    deterministicWarnings: (row.deterministicWarnings as string[]) || [],
    errorCount: Number(row.errorCount || 0),
    warningCount: Number(row.warningCount || 0),
    infoCount: Number(row.infoCount || 0),
    aiAuditStatus: (row.aiAuditStatus || 'NOT_AVAILABLE') as
      | 'EXECUTED'
      | 'NOT_AVAILABLE'
      | 'SKIPPED_MOCK',
    findings: (row.findings as QualityFinding[]) || [],
    resolvedFindings: (row.resolvedFindings as QualityFinding[]) || [],
    errorMessage: row.errorMessage || undefined,
    durationMs: row.durationMs ?? undefined,
  };
}

async function persistQualityReviewRecord(
  record: CurriculumQualityReviewRecord,
  useDevStoreOnly = false
): Promise<void> {
  if (!useDevStoreOnly) {
    try {
      await db.insert(curriculumQualityReviews).values({
        id: record.id,
        instituteId: record.instituteId!,
        subjectId: record.subjectId,
        curriculumId: record.curriculumId,
        curriculumVersionId: record.curriculumVersionId,
        curriculumVersionNumber: record.curriculumVersionNumber,
        contentHash: record.contentHash,
        reviewedAt: new Date(record.reviewedAt),
        actorId: record.actorId || null,
        trigger: record.trigger,
        status: record.status,
        deterministicValid: record.deterministicValid,
        deterministicErrors: record.deterministicErrors,
        deterministicWarnings: record.deterministicWarnings,
        errorCount: record.errorCount,
        warningCount: record.warningCount,
        infoCount: record.infoCount,
        aiAuditStatus: record.aiAuditStatus,
        findings: record.findings,
        resolvedFindings: record.resolvedFindings,
        errorMessage: record.errorMessage || null,
        durationMs: record.durationMs ?? null,
      });

      await recordAuditLog({
        instituteId: record.instituteId,
        actorId: record.actorId,
        action:
          record.status === 'COMPLETED'
            ? 'CURRICULUM_QUALITY_REVIEWED'
            : 'CURRICULUM_QUALITY_REVIEW_FAILED',
        entityType: 'curriculum_quality_reviews',
        entityId: record.id,
        payloadAfter: {
          subjectId: record.subjectId,
          curriculumId: record.curriculumId,
          curriculumVersionId: record.curriculumVersionId,
          curriculumVersionNumber: record.curriculumVersionNumber,
          contentHash: record.contentHash,
          trigger: record.trigger,
          status: record.status,
          deterministicValid: record.deterministicValid,
          errorCount: record.errorCount,
          warningCount: record.warningCount,
          infoCount: record.infoCount,
          resolvedCount: record.resolvedFindings.length,
          aiAuditStatus: record.aiAuditStatus,
          errorMessage: record.errorMessage,
        },
      });
      return;
    } catch (dbErr) {
      if (process.env.NODE_ENV === 'production') {
        throw dbErr;
      }
      logger.warn('Database error saving quality review record; storing in dev store', {
        reviewId: record.id,
        error: dbErr,
      });
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const { appendDevQualityReview } = await import('../dev/demo-store');
    appendDevQualityReview(record);
  }
}

async function loadQualityReviewHistory(
  curriculumId: string
): Promise<CurriculumQualityReviewRecord[]> {
  const isDevCurriculum =
    process.env.NODE_ENV !== 'production' && curriculumId.startsWith('dev-curr-');
  if (!isDevCurriculum) {
    try {
      const rows = await db
        .select()
        .from(curriculumQualityReviews)
        .where(eq(curriculumQualityReviews.curriculumId, curriculumId))
        .orderBy(desc(curriculumQualityReviews.reviewedAt));
      if (rows && rows.length > 0) {
        return rows.map(mapDbReviewToRecord);
      }
    } catch {
      // Fallback to dev store below when offline in non-production
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const { getDevQualityReviews } = await import('../dev/demo-store');
    return getDevQualityReviews(curriculumId);
  }
  return [];
}

// ---------------------------------------------------------------------------
// 1. Generate Curriculum Action (Scenarios A, B, C)
// ---------------------------------------------------------------------------

export type GenerateCurriculumResult = {
  success: boolean;
  curriculumId?: string;
  versionId?: string;
  versionNumber?: string;
  summary?: ValidationSummary;
  tree?: StructuredCurriculumTree;
  error?: string;
  code?: string;
  warning?: string;
  isMockFallback?: boolean;
  reviewHistory?: CurriculumQualityReviewRecord[];
};

export async function generateCurriculumAction(
  subjectId: string,
  trackType: CurriculumTrackType,
  options?: {
    facultyNotes?: string;
    useReferenceBook?: boolean;
    referenceBookName?: string;
    referenceBookAuthor?: string;
  }
): Promise<GenerateCurriculumResult> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    // Fetch Subject
    let subject: any = null;
    try {
      const [sub] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, subjectId));
      subject = sub;
    } catch (dbErr) {
      logger.warn('Database error when fetching subject for curriculum generation', { subjectId, error: dbErr });
    }

    if (!subject && (process.env.NODE_ENV !== 'production' || process.env.ENABLE_DEMO_SEED === 'true')) {
      const { getDevSubject } = await import('../dev/demo-store');
      subject = getDevSubject(subjectId);
    }

    if (!subject) {
      return {
        success: false,
        error: 'Subject not found.',
        code: 'SUBJECT_NOT_FOUND',
      };
    }
    assertTenant(user, subject.instituteId);

    // 1. GIBBERISH / ACADEMIC SUBJECT VALIDATION
    const academicValidation = validateAcademicSubject(subject.name, subject.description);
    if (!academicValidation.valid) {
      return {
        success: false,
        error: academicValidation.error || 'The subject or curriculum request does not appear to represent a valid academic topic. Please enter a meaningful subject name or refine the subject description.',
        code: 'INVALID_ACADEMIC_SUBJECT',
      };
    }

    // 2. OPTIONAL REFERENCE BOOK VERIFICATION
    let verifiedBook: any = null;
    if (options?.useReferenceBook || (options?.referenceBookName && options.referenceBookName.trim().length > 0)) {
      const bookName = options.referenceBookName?.trim() || '';
      const bookAuthor = options.referenceBookAuthor?.trim() || '';
      if (!bookName || !bookAuthor) {
        return {
          success: false,
          error: 'Both book name and author name are required when reference book verification is enabled.',
          code: 'INVALID_REFERENCE_BOOK',
        };
      }
      const bookCheck = await verifyReferenceBook(bookName, bookAuthor, subject.name);
      if (!bookCheck.exists || !bookCheck.authorMatched || !bookCheck.relevant) {
        return {
          success: false,
          error: `Reference book verification failed: ${bookCheck.reason || 'Book could not be verified or is not relevant to this course.'}`,
          code: 'INVALID_REFERENCE_BOOK',
        };
      }
      verifiedBook = {
        title: bookCheck.bookMetadata?.title || bookName,
        author: bookCheck.bookMetadata?.authors?.join(', ') || bookAuthor,
        publisher: bookCheck.bookMetadata?.publisher,
        year: bookCheck.bookMetadata?.publishedDate ? bookCheck.bookMetadata.publishedDate.substring(0, 4) : undefined,
        isbn: bookCheck.bookMetadata?.isbn,
      };
    }

    // Evaluate Decision Scenario
    const decision = determineCurriculumScenario(subject, trackType);
    if (!decision.enabled) {
      return {
        success: false,
        error: `The ${trackType.toLowerCase()} module is not enabled for this course.`,
        code: 'MODULE_NOT_ENABLED',
      };
    }

    logger.info('Starting curriculum generation workflow', {
      subjectId,
      trackType,
      scenario: decision.scenario,
      sessions: decision.sessionCount,
      hours: decision.hoursPerSession,
    });

    // Prepare Source Document Text if Scenario B or C
    let sourceDocumentText = '';
    let sourceDocId: string | null = null;

    if (decision.scenario === 'SCENARIO_B' || decision.scenario === 'SCENARIO_C') {
      try {
        const [doc] = await db
          .select()
          .from(subjectDocuments)
          .where(
            and(
              eq(subjectDocuments.subjectId, subjectId),
              eq(subjectDocuments.moduleType, trackType),
              eq(subjectDocuments.parseStatus, 'PROCESSED')
            )
          )
          .orderBy(desc(subjectDocuments.createdAt));

        if (doc && doc.extractedText) {
          sourceDocumentText = doc.extractedText;
          sourceDocId = doc.id;
        } else {
          // Fallback: Check for ANY processed document on the subject
          const [anyDoc] = await db
            .select()
            .from(subjectDocuments)
            .where(
              and(
                eq(subjectDocuments.subjectId, subjectId),
                eq(subjectDocuments.parseStatus, 'PROCESSED')
              )
            )
            .orderBy(desc(subjectDocuments.createdAt));
          if (anyDoc && anyDoc.extractedText) {
            sourceDocumentText = anyDoc.extractedText;
            sourceDocId = anyDoc.id;
          }
        }
      } catch (docDbErr) {
        if (process.env.NODE_ENV !== 'production') {
          const { getDevDocuments } = await import('../dev/demo-store');
          const docs = getDevDocuments(subjectId);
          const match = docs.find((d: any) => d.moduleType === trackType && d.extractedText) || docs[0];
          if (match && match.extractedText) {
            sourceDocumentText = match.extractedText;
            sourceDocId = match.id;
          }
        }
      }
    }

    const rawApiKey = process.env.GEMINI_API_KEY;
    let apiKey = rawApiKey ? rawApiKey.trim() : '';
    if ((apiKey.startsWith('"') && apiKey.endsWith('"')) || (apiKey.startsWith("'") && apiKey.endsWith("'"))) {
      apiKey = apiKey.slice(1, -1).trim();
    }
    const apiKeyPresent = Boolean(apiKey.length > 0);
    const isPlaceholder = Boolean(
      !apiKeyPresent ||
      apiKey.startsWith('mock_') ||
      apiKey.includes('placeholder') ||
      apiKey === 'mock_gemini_api_key'
    );
    const isMockKey = isPlaceholder;
    const isDevMode = process.env.NODE_ENV !== 'production';
    const activeModel = !isMockKey ? resolveTargetModel(curriculumGenerationPrompt.model) : 'N/A';
    const timeoutMs = !isMockKey ? aiClient.getTimeoutMs() : 0;
    const generationPath = !isMockKey ? 'LIVE_GEMINI' : 'MOCK_FALLBACK';
    const workflowStartMs = Date.now();
    let promptConstructionMs = 0;
    let apiRequestMs = 0;
    let responseParseMs = 0;
    let schemaValidationMs = 0;
    let qualityValidationMs = 0;
    let persistenceMs = 0;

    // Development-time diagnostic logging (never logs actual key)
    console.log(`GEMINI_API_KEY_PRESENT=${apiKeyPresent}`);
    console.log(`GEMINI_API_KEY_PLACEHOLDER=${isPlaceholder}`);
    console.log(`GEMINI_RUNTIME=server`);
    console.log(`GENERATION_PATH=${generationPath}`);
    console.log(`MODEL=${activeModel}`);
    console.log(`TIMEOUT_MS=${timeoutMs}`);

    // AI Generation or Dev Mock Fallback
    let structuredTree: StructuredCurriculumTree;
    let aiModel = 'mock-generator-v1';
    let promptId = 'dev-mock-curriculum';
    let promptVersion = '1.0';
    let durationMs = 50;
    let warningNotice: string | undefined;

    if (isMockKey) {
      if (isDevMode) {
        warningNotice = 'Live Gemini API key is not configured. Curriculum generation is currently using mock/demo data.';
        logger.info('[Dev Mode] Generating mock curriculum because GEMINI_API_KEY is not configured or is a mock key', {
          subjectId,
          trackType,
          scenario: decision.scenario,
          sessions: decision.sessionCount,
          hours: decision.hoursPerSession,
        });
        const { generateMockCurriculumTree } = await import('../dev/demo-store');
        structuredTree = generateMockCurriculumTree({
          courseTitle: subject.name,
          trackType,
          sessionCount: decision.sessionCount,
          hoursPerSession: decision.hoursPerSession,
          technologyContext: decision.technologyContext,
        });
      } else {
        return {
          success: false,
          error: 'Gemini API is not configured. Set GEMINI_API_KEY in environment to enable real generation.',
          code: 'AI_PROVIDER_NOT_CONFIGURED',
        };
      }
    } else {
      let aiResult: {
        data: any;
        model: string;
        promptId: string;
        promptVersion: string;
        durationMs: number;
        timings?: {
          promptConstructionMs: number;
          apiRequestMs: number;
          responseParseMs: number;
          schemaValidationMs: number;
          totalMs: number;
        };
      };
      try {
        if (decision.scenario === 'SCENARIO_B' && sourceDocumentText) {
          aiResult = await aiClient.executePrompt(curriculumTransformationPrompt, {
            subjectName: subject.name,
            subjectCode: subject.code,
            trackType,
            sessionCount: decision.sessionCount,
            hoursPerSession: decision.hoursPerSession,
            totalHours: decision.totalAllocatedHours,
            extractedDocumentText: sourceDocumentText,
            practicalAssessmentType: decision.technologyContext?.assessmentType,
            toolPlatform: decision.technologyContext?.toolPlatform,
            toolVersion: decision.technologyContext?.toolVersion,
            programmingLanguage: decision.technologyContext?.programmingLanguage,
            languageVersion: decision.technologyContext?.languageVersion,
            facultyNotes: options?.facultyNotes,
          });
        } else if (decision.scenario === 'SCENARIO_C' && sourceDocumentText) {
          aiResult = await aiClient.executePrompt(curriculumNormalizationPrompt, {
            subjectName: subject.name,
            subjectCode: subject.code,
            trackType,
            sessionCount: decision.sessionCount,
            hoursPerSession: decision.hoursPerSession,
            totalHours: decision.totalAllocatedHours,
            existingSessionTopicsText: sourceDocumentText,
            practicalAssessmentType: decision.technologyContext?.assessmentType,
            toolPlatform: decision.technologyContext?.toolPlatform,
            programmingLanguage: decision.technologyContext?.programmingLanguage,
            facultyNotes: options?.facultyNotes,
          });
        } else {
          // Scenario A (Default / Generative Synthesis)
          aiResult = await aiClient.executePrompt(curriculumGenerationPrompt, {
            subjectName: subject.name,
            subjectCode: subject.code,
            subjectDescription: subject.description,
            trackType,
            sessionCount: decision.sessionCount,
            hoursPerSession: decision.hoursPerSession,
            totalHours: decision.totalAllocatedHours,
            practicalAssessmentType: decision.technologyContext?.assessmentType,
            toolPlatform: decision.technologyContext?.toolPlatform,
            toolVersion: decision.technologyContext?.toolVersion,
            programmingLanguage: decision.technologyContext?.programmingLanguage,
            languageVersion: decision.technologyContext?.languageVersion,
            frameworkLibrary: decision.technologyContext?.frameworkLibrary,
            runtimeCompiler: decision.technologyContext?.runtimeCompiler,
            devEnvironment: decision.technologyContext?.devEnvironment,
            environmentRequirements: decision.technologyContext?.environmentRequirements,
            facultyNotes: options?.facultyNotes,
            referenceBookName: verifiedBook?.title || options?.referenceBookName,
            referenceBookAuthor: verifiedBook?.author || options?.referenceBookAuthor,
            referenceBookPublisher: verifiedBook?.publisher,
            referenceBookYear: verifiedBook?.year,
            referenceBookIsbn: verifiedBook?.isbn,
          });
        }

        aiModel = aiResult.model;
        promptId = aiResult.promptId;
        promptVersion = aiResult.promptVersion;
        durationMs = aiResult.durationMs;
        promptConstructionMs = aiResult.timings?.promptConstructionMs ?? 0;
        apiRequestMs = aiResult.timings?.apiRequestMs ?? 0;
        responseParseMs = aiResult.timings?.responseParseMs ?? 0;
        schemaValidationMs = aiResult.timings?.schemaValidationMs ?? 0;

        const rawTree = aiResult.data;
        structuredTree = {
          courseTitle: rawTree.courseTitle || subject.name,
          trackType,
          totalSessions: decision.sessionCount,
          totalHours: decision.totalAllocatedHours,
          hoursPerSession: decision.hoursPerSession,
          modules: rawTree.modules.map((m: any, mIdx: number): CurriculumModuleItem => {
            const cleanModTitle = (m.moduleTitle || m.title || `Module ${mIdx + 1}`).replace(/^(Module\s+\d+:\s*)+/i, '').trim();
            return {
              moduleNumber: m.moduleNumber || mIdx + 1,
              title: cleanModTitle,
              description: m.moduleDescription || m.description || '',
              estimatedHours: m.estimatedHours || decision.hoursPerSession * (m.sessions?.length || 1),
              sequenceOrder: mIdx + 1,
              sessions: (m.sessions || []).map((s: any, sIdx: number) => {
                const sNum = s.sessionNumber || sIdx + 1;
                const rawSessionTitle = s.sessionTitle || s.title || (trackType === 'PRACTICAL' ? `Lab ${sNum}` : `Session ${sNum}`);
                const cleanSessTitle = rawSessionTitle.replace(/^((Lab|Session)\s+\d+:\s*)+/i, '').trim();
                const sessionTitle = trackType === 'PRACTICAL' ? `Lab ${sNum}: ${cleanSessTitle}` : cleanSessTitle;

                return {
                  sessionNumber: sNum,
                  title: sessionTitle,
                  sessionType: trackType,
                  durationHours: Number(s.durationHours || decision.hoursPerSession),
                  sequenceOrder: s.sequenceOrder || s.sessionNumber || sIdx + 1,
                  prerequisites: s.prerequisites || [],
                  pedagogicalNotes: s.pedagogicalNotes || '',
                  sourceReference: s.sourceReference || (sourceDocId ? `Doc ${sourceDocId}` : undefined),
                  learningObjectives: s.learningObjectives || [],
                  topics: (s.keyTopics || s.topics || []).map((t: any, tIdx: number) => ({
                    topicNumber: t.topicNumber || tIdx + 1,
                    title: typeof t === 'string' ? t : t.title || `Topic ${tIdx + 1}`,
                    description: t.description || '',
                    sequenceOrder: tIdx + 1,
                    subtopics: (t.subtopics || []).map((st: any, stIdx: number) => ({
                      title: typeof st === 'string' ? st : st.title,
                      sequence: stIdx + 1,
                    })),
                  })),
                };
              }),
            };
          }),
          courseLearningOutcomes: rawTree.courseLearningOutcomes || [],
        };
      } catch (aiErr: any) {
        const sanitizedError = sanitizeAiErrorMessage(aiErr?.message || String(aiErr), apiKey);
        const errorCodeMap: Record<string, string> = {
          API_KEY_MISSING: 'AI_PROVIDER_NOT_CONFIGURED',
          AUTH_FAILED: 'AI_AUTH_FAILED',
          RATE_LIMITED: 'AI_RATE_LIMITED',
          MODEL_UNAVAILABLE: 'AI_MODEL_UNAVAILABLE',
          TIMEOUT: 'AI_TIMEOUT',
          INVALID_JSON: 'AI_INVALID_JSON',
          VALIDATION_FAILED: 'AI_SCHEMA_VALIDATION_FAILED',
          SERVICE_UNAVAILABLE: 'AI_SERVICE_UNAVAILABLE',
        };
        const mappedCode =
          aiErr instanceof AiServiceError && errorCodeMap[aiErr.code]
            ? errorCodeMap[aiErr.code]
            : 'AI_GENERATION_FAILED';
        logger.error('Curriculum AI generation error', {
          code: mappedCode,
          model: activeModel,
          timeoutMs,
          totalElapsedMs: Date.now() - workflowStartMs,
          error: sanitizedError,
        });
        console.error('GEMINI_CONNECTION_TEST=FAIL');
        console.error(`AI_ERROR_CODE=${mappedCode}`);
        console.error(`SANITIZED_ERROR: ${sanitizedError}`);
        return {
          success: false,
          error:
            mappedCode === 'AI_TIMEOUT'
              ? `Curriculum generation timed out after ${Math.round(timeoutMs / 1000)} seconds. No curriculum was saved — please retry.`
              : `Live Gemini API generation failed: ${sanitizedError}`,
          code: mappedCode,
        };
      }
    }

    // 1. Run Deterministic Validation
    const qualityValidationStartMs = Date.now();
    const deterministicResult = validateCurriculumDeterministically({
      curriculum: structuredTree,
      expectedSessionCount: decision.sessionCount,
      expectedHoursPerSession: decision.hoursPerSession,
      expectedTotalHours: decision.totalAllocatedHours,
      trackType,
    });

    if (!deterministicResult.valid) {
      return {
        success: false,
        error: `Curriculum failed deterministic validation: ${deterministicResult.errors.join('; ')}`,
        code: 'DETERMINISTIC_VALIDATION_FAILED',
      };
    }

    // 2. Run Subject & Technology Relevance Validation (Anti-Contamination)
    const relevanceResult = validateSubjectRelevance(structuredTree, {
      subjectName: subject.name,
      subjectDescription: subject.description,
      trackType,
      technologyContext: decision.technologyContext,
    });

    if (!relevanceResult.valid) {
      return {
        success: false,
        error: `Curriculum failed domain relevance and anti-contamination validation: ${relevanceResult.errors.join('; ')}`,
        code: 'CONTAMINATION_DETECTED',
      };
    }

    // 3. Run AI Quality Validation Check (safely advisory)
    let qualityFindings: any[] = [];
    let aiAuditStatus: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK' = isMockKey ? 'SKIPPED_MOCK' : 'NOT_AVAILABLE';

    if (!isMockKey) {
      try {
        qualityFindings = await validateCurriculumQuality({
          subjectName: subject.name,
          trackType,
          practicalAssessmentType: decision.technologyContext?.assessmentType,
          toolPlatform: decision.technologyContext?.toolPlatform,
          programmingLanguage: decision.technologyContext?.programmingLanguage,
          curriculum: structuredTree,
        });
        aiAuditStatus = 'EXECUTED';
      } catch (qualityErr) {
        logger.warn('AI quality validation skipped due to error', { error: qualityErr });
        aiAuditStatus = 'NOT_AVAILABLE';
      }
    }

    // 4. Compute overall approval readiness & initial review metadata
    const initialReviewedAt = new Date().toISOString();
    const initialContentHash = computeCurriculumContentHash(structuredTree);
    const initialReviewId = crypto.randomUUID();
    const rawInitialReadiness = evaluateApprovalReadiness(
      deterministicResult,
      [...relevanceResult.findings, ...qualityFindings],
      aiAuditStatus
    );
    const taggedInitialFindings: QualityFinding[] = rawInitialReadiness.qualityFindings.map((f) => ({
      ...f,
      id: f.id || computeStableFindingId(f),
      status: 'ACTIVE',
      firstDetectedAt: f.firstDetectedAt || initialReviewedAt,
    }));
    const initialCounts = computeFindingCounts(
      rawInitialReadiness.errors,
      rawInitialReadiness.warnings,
      taggedInitialFindings
    );
    const validationSummary: ValidationSummary = {
      ...rawInitialReadiness,
      qualityFindings: taggedInitialFindings,
      lastReviewedAt: initialReviewedAt,
      lastReviewId: initialReviewId,
      lastReviewTrigger: 'INITIAL_GENERATION',
      lastReviewStatus: 'COMPLETED',
      lastReviewContentHash: initialContentHash,
      currentContentHash: initialContentHash,
      isStale: false,
      lastFailedReviewAt: null,
      lastFailedReviewError: null,
      reviewHistoryCount: 1,
    };
    qualityValidationMs = Date.now() - qualityValidationStartMs;

    // 4. Persistence
    const persistenceStartMs = Date.now();
    const initialVersionNumber = '0.1';

    try {
      let [curriculumRecord] = await db
        .select()
        .from(curricula)
        .where(
          and(
            eq(curricula.subjectId, subjectId),
            eq(curricula.type, trackType)
          )
        );

      if (!curriculumRecord) {
        [curriculumRecord] = await db
          .insert(curricula)
          .values({
            instituteId: subject.instituteId,
            subjectId: subject.id,
            type: trackType,
            status: 'READY_FOR_REVIEW',
          })
          .returning();
      } else {
        await db
          .update(curricula)
          .set({
            status: 'READY_FOR_REVIEW',
            updatedAt: new Date(),
          })
          .where(eq(curricula.id, curriculumRecord.id));
      }

      const [versionRecord] = await db
        .insert(curriculumVersions)
        .values({
          curriculumId: curriculumRecord.id,
          versionNumber: initialVersionNumber,
          versionMajor: 0,
          versionMinor: 1,
          status: 'READY_FOR_REVIEW',
          isAuthoritative: false,
          title: `${subject.name} - ${trackType} Curriculum (v0.1)`,
          description: `Generated via ${decision.scenario} (${decision.rationale})`,
          totalSessions: decision.sessionCount,
          totalHours: String(decision.totalAllocatedHours),
          generationScenario: decision.scenario,
          sourceDocumentId: sourceDocId,
          aiModel,
          promptId,
          promptVersion,
          generationDurationMs: durationMs,
          structureSnapshot: structuredTree,
          changeSummary: `Initial generation via ${decision.scenario}`,
          validationFindings: validationSummary,
          createdBy: user.id,
        })
        .returning();

      await materializeCurriculumHierarchy(db, versionRecord.id, structuredTree);

      await db
        .update(curricula)
        .set({
          currentVersionId: versionRecord.id,
          updatedAt: new Date(),
        })
        .where(eq(curricula.id, curriculumRecord.id));

      await recordAuditLog({
        instituteId: subject.instituteId,
        actorId: user.id,
        action: 'CURRICULUM_GENERATED',
        entityType: 'curriculum_versions',
        entityId: versionRecord.id,
        payloadAfter: {
          subjectId,
          trackType,
          scenario: decision.scenario,
          versionNumber: initialVersionNumber,
          deterministicValid: deterministicResult.valid,
        },
      });

      const initialReviewRecord: CurriculumQualityReviewRecord = {
        id: initialReviewId,
        instituteId: subject.instituteId,
        subjectId: subject.id,
        curriculumId: curriculumRecord.id,
        curriculumVersionId: versionRecord.id,
        curriculumVersionNumber: initialVersionNumber,
        contentHash: initialContentHash,
        reviewedAt: initialReviewedAt,
        actorId: user.id,
        trigger: 'INITIAL_GENERATION',
        status: 'COMPLETED',
        deterministicValid: deterministicResult.valid,
        deterministicErrors: deterministicResult.errors,
        deterministicWarnings: deterministicResult.warnings,
        errorCount: initialCounts.errorCount,
        warningCount: initialCounts.warningCount,
        infoCount: initialCounts.infoCount,
        aiAuditStatus,
        findings: taggedInitialFindings,
        resolvedFindings: [],
        durationMs: qualityValidationMs,
      };
      await persistQualityReviewRecord(initialReviewRecord, false);

      persistenceMs = Date.now() - persistenceStartMs;
      logger.info('Curriculum generation workflow timings', {
        subjectId,
        trackType,
        generationPath,
        model: aiModel,
        timeoutMs,
        promptConstructionMs,
        apiRequestMs,
        responseParseMs,
        schemaValidationMs,
        qualityValidationMs,
        persistenceMs,
        totalDurationMs: Date.now() - workflowStartMs,
        persistedTo: 'database',
      });

      return {
        success: true,
        curriculumId: curriculumRecord.id,
        versionId: versionRecord.id,
        versionNumber: initialVersionNumber,
        summary: validationSummary,
        tree: structuredTree,
        warning: warningNotice,
        isMockFallback: isMockKey,
        reviewHistory: [initialReviewRecord],
      };
    } catch (dbPersistErr) {
      if (process.env.NODE_ENV !== 'production') {
        logger.warn('Database persistence failed, saving to dev store', { error: dbPersistErr });
        const { saveDevCurriculum } = await import('../dev/demo-store');
        const curriculumId = `dev-curr-${subject.id}-${trackType.toLowerCase()}`;
        const versionId = `dev-ver-${subject.id}-${trackType.toLowerCase()}-v0.1`;
        const curriculumRecord = {
          id: curriculumId,
          instituteId: subject.instituteId,
          subjectId: subject.id,
          type: trackType,
          status: 'READY_FOR_REVIEW',
          currentVersionId: versionId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        const versionRecord = {
          id: versionId,
          curriculumId,
          versionNumber: initialVersionNumber,
          versionMajor: 0,
          versionMinor: 1,
          status: 'READY_FOR_REVIEW',
          isAuthoritative: false,
          title: `${subject.name} - ${trackType} Curriculum (v0.1)`,
          description: `Generated via ${decision.scenario} (${decision.rationale})`,
          totalSessions: decision.sessionCount,
          totalHours: String(decision.totalAllocatedHours),
          generationScenario: decision.scenario,
          sourceDocumentId: sourceDocId,
          aiModel,
          promptId,
          promptVersion,
          generationDurationMs: durationMs,
          structureSnapshot: structuredTree,
          changeSummary: `Initial generation via ${decision.scenario}`,
          validationFindings: validationSummary,
          createdBy: user.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        saveDevCurriculum(subject.id, trackType, {
          curriculum: curriculumRecord,
          currentVersion: versionRecord,
          versions: [versionRecord],
          decision,
        });

        const initialDevReviewRecord: CurriculumQualityReviewRecord = {
          id: initialReviewId,
          instituteId: subject.instituteId,
          subjectId: subject.id,
          curriculumId,
          curriculumVersionId: versionId,
          curriculumVersionNumber: initialVersionNumber,
          contentHash: initialContentHash,
          reviewedAt: initialReviewedAt,
          actorId: user.id,
          trigger: 'INITIAL_GENERATION',
          status: 'COMPLETED',
          deterministicValid: deterministicResult.valid,
          deterministicErrors: deterministicResult.errors,
          deterministicWarnings: deterministicResult.warnings,
          errorCount: initialCounts.errorCount,
          warningCount: initialCounts.warningCount,
          infoCount: initialCounts.infoCount,
          aiAuditStatus,
          findings: taggedInitialFindings,
          resolvedFindings: [],
          durationMs: qualityValidationMs,
        };
        await persistQualityReviewRecord(initialDevReviewRecord, true);

        persistenceMs = Date.now() - persistenceStartMs;
        logger.info('Curriculum generation workflow timings', {
          subjectId,
          trackType,
          generationPath,
          model: aiModel,
          timeoutMs,
          promptConstructionMs,
          apiRequestMs,
          responseParseMs,
          schemaValidationMs,
          qualityValidationMs,
          persistenceMs,
          totalDurationMs: Date.now() - workflowStartMs,
          persistedTo: 'dev_store',
        });

        return {
          success: true,
          curriculumId,
          versionId,
          versionNumber: initialVersionNumber,
          summary: validationSummary,
          tree: structuredTree,
          warning: warningNotice,
          isMockFallback: isMockKey,
          reviewHistory: [initialDevReviewRecord],
        };
      }
      throw dbPersistErr;
    }
  } catch (err: any) {
    logger.error('Unhandled error in generateCurriculumAction', { error: err });
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Curriculum generation failed.',
      code: err?.code || 'CURRICULUM_GENERATION_FAILED',
    };
  }
}

// ---------------------------------------------------------------------------
// 2. Update Curriculum Draft Action (Faculty Interactive Editing)
// ---------------------------------------------------------------------------

export type QualityReviewActionResult = {
  success: boolean;
  reviewRecord?: CurriculumQualityReviewRecord;
  summary?: ValidationSummary;
  reviewHistory?: CurriculumQualityReviewRecord[];
  error?: string;
  code?: string;
  stale?: boolean;
};

/**
 * Shared internal quality review runner used by both automatic post-edit revalidation
 * and manual "Re-run Quality Review".
 * Strictly read-only on curriculum content: never mutates sessions, topics, objectives,
 * durations, ordering, or approval status.
 */
async function runQualityReviewInternal(
  versionId: string,
  trigger: QualityReviewTrigger,
  user: { id: string; instituteId: string; role: string }
): Promise<QualityReviewActionResult> {
  // 1. Load latest persisted curriculum version (DB first, dev store fallback in non-production)
  let sourceMode: 'database' | 'dev_store' = 'database';
  let version: any = null;
  let curriculum: any = null;
  let subject: any = null;
  const isDevVersion =
    process.env.NODE_ENV !== 'production' && versionId.startsWith('dev-ver-');

  if (!isDevVersion) {
    try {
      const [v] = await db
        .select()
        .from(curriculumVersions)
        .where(eq(curriculumVersions.id, versionId));
      if (v) {
        version = v;
        const [c] = await db
          .select()
          .from(curricula)
          .where(eq(curricula.id, v.curriculumId));
        curriculum = c;
        if (c) {
          const [s] = await db
            .select()
            .from(subjects)
            .where(eq(subjects.id, c.subjectId));
          subject = s;
        }
      }
    } catch (dbErr) {
      logger.warn('Database error loading curriculum version for quality review', {
        versionId,
        error: dbErr,
      });
    }
  }

  if ((!version || !curriculum || !subject) && process.env.NODE_ENV !== 'production') {
    const { getDevCurriculumVersionById } = await import('../dev/demo-store');
    const devData = getDevCurriculumVersionById(versionId);
    if (devData) {
      sourceMode = 'dev_store';
      version = devData.version;
      curriculum = devData.curriculum;
      subject = devData.subject;
    }
  }

  if (!version || !curriculum) {
    return {
      success: false,
      error: 'Curriculum version not found.',
      code: 'VERSION_NOT_FOUND',
    };
  }

  if (!subject) {
    return {
      success: false,
      error: 'Subject not found for curriculum quality review.',
      code: 'SUBJECT_NOT_FOUND',
    };
  }

  assertTenant(user as any, subject.instituteId);

  // 2. Duplicate/Concurrent Review Prevention Lock
  const lockKey = curriculum.id;
  const lockToken = acquireReviewLock(lockKey);
  if (!lockToken) {
    return {
      success: false,
      error: 'A quality review is already running for this curriculum. Please wait for it to finish.',
      code: 'REVIEW_ALREADY_IN_PROGRESS',
    };
  }

  try {
    const targetVersionNumber = version.versionNumber;
    const targetTree = version.structureSnapshot as StructuredCurriculumTree;
    const targetContentHash = computeCurriculumContentHash(targetTree);
    const trackType = curriculum.type as CurriculumTrackType;

    const priorHistory = await loadQualityReviewHistory(curriculum.id);
    const lastCompletedReview = priorHistory.find((r) => r.status === 'COMPLETED');
    const previousSummary = (version.validationFindings || {}) as ValidationSummary;
    const previousFindings: QualityFinding[] =
      lastCompletedReview?.findings || previousSummary.qualityFindings || [];

    const expectedSessions =
      trackType === 'THEORY'
        ? subject.theorySessionsCount ?? targetTree.totalSessions
        : subject.practicalSessionsCount ?? targetTree.totalSessions;
    const expectedHours =
      trackType === 'THEORY'
        ? Number(subject.theoryHoursPerSession ?? targetTree.hoursPerSession)
        : Number(subject.practicalHoursPerSession ?? targetTree.hoursPerSession);

    const { apiKey, isMockKey } = resolveGeminiKeyStatus();

    const outcome = await executeQualityReview({
      subjectId: subject.id,
      subjectName: subject.name,
      subjectDescription: subject.description,
      instituteId: subject.instituteId,
      curriculumId: curriculum.id,
      curriculumVersionId: version.id,
      curriculumVersionNumber: targetVersionNumber,
      trackType,
      expectedSessionCount: expectedSessions,
      expectedHoursPerSession: expectedHours,
      expectedTotalHours: expectedSessions * expectedHours,
      technologyContext: {
        assessmentType: subject.practicalAssessmentType,
        toolPlatform: subject.toolPlatform,
        programmingLanguage: subject.programmingLanguage,
      },
      tree: targetTree,
      previousFindings,
      actorId: user.id,
      trigger,
      isMockKey,
      apiKey,
      priorHistoryCount: priorHistory.length,
    });

    // 3. Optimistic Concurrency Re-Check: Ensure curriculum wasn't modified while review ran
    let latestVersion: any = version;
    if (sourceMode === 'database') {
      try {
        const [lv] = await db
          .select()
          .from(curriculumVersions)
          .where(eq(curriculumVersions.id, versionId));
        if (lv) latestVersion = lv;
      } catch {
        // Keep snapshot if transient check fails
      }
    } else if (process.env.NODE_ENV !== 'production') {
      const { getDevCurriculumVersionById } = await import('../dev/demo-store');
      const devLatest = getDevCurriculumVersionById(versionId);
      if (devLatest) latestVersion = devLatest.version;
    }

    const latestContentHash = computeCurriculumContentHash(
      (latestVersion.structureSnapshot || targetTree) as StructuredCurriculumTree
    );

    const wasConcurrentlyEdited =
      latestVersion.versionNumber !== targetVersionNumber ||
      latestContentHash !== targetContentHash;

    // Always persist the immutable review record (tagged with the exact version/hash evaluated)
    await persistQualityReviewRecord(outcome.record, sourceMode === 'dev_store');
    const updatedHistory = await loadQualityReviewHistory(curriculum.id);

    if (wasConcurrentlyEdited) {
      logger.warn('Curriculum modified while quality review was running; discarding summary overwrite', {
        versionId,
        evaluatedVersion: targetVersionNumber,
        latestVersion: latestVersion.versionNumber,
      });
      return {
        success: false,
        reviewRecord: outcome.record,
        reviewHistory: updatedHistory,
        stale: true,
        error:
          'The curriculum was edited while the quality review was running. Your latest edits are preserved — please re-run Quality Review to validate the updated version.',
        code: 'CONCURRENT_CURRICULUM_EDIT',
      };
    }

    if (!outcome.success || !outcome.summary) {
      // Preserve last successful review data; record only the failed attempt metadata
      const existingSummary = (latestVersion.validationFindings || {}) as ValidationSummary;
      const failedMetaSummary: ValidationSummary = {
        ...existingSummary,
        deterministicValid: existingSummary.deterministicValid ?? outcome.record.deterministicValid,
        errors: existingSummary.errors ?? outcome.record.deterministicErrors,
        warnings: existingSummary.warnings ?? outcome.record.deterministicWarnings,
        qualityFindings: markFindingsStale(existingSummary.qualityFindings || []),
        canApprove: existingSummary.canApprove ?? false,
        lastReviewStatus: 'FAILED',
        lastFailedReviewAt: outcome.record.reviewedAt,
        lastFailedReviewError: outcome.record.errorMessage || 'Quality review failed.',
        currentContentHash: latestContentHash,
        isStale: true,
        reviewHistoryCount: updatedHistory.length,
      };

      if (sourceMode === 'database') {
        await db
          .update(curriculumVersions)
          .set({
            validationFindings: failedMetaSummary,
            updatedAt: new Date(),
          })
          .where(eq(curriculumVersions.id, versionId));
      } else if (process.env.NODE_ENV !== 'production') {
        const { updateDevCurriculumValidationSummary } = await import('../dev/demo-store');
        updateDevCurriculumValidationSummary(versionId, failedMetaSummary);
      }

      return {
        success: false,
        reviewRecord: outcome.record,
        summary: failedMetaSummary,
        reviewHistory: updatedHistory,
        error:
          outcome.error ||
          'Quality review could not be completed. Your curriculum changes have been preserved. Please retry.',
        code: 'QUALITY_REVIEW_FAILED',
      };
    }

    const finalSummary: ValidationSummary = {
      ...outcome.summary,
      reviewHistoryCount: updatedHistory.length,
    };

    // Persist ONLY validationFindings (never touch structureSnapshot, sessions, durations, or versionNumber!)
    if (sourceMode === 'database') {
      await db
        .update(curriculumVersions)
        .set({
          validationFindings: finalSummary,
          updatedAt: new Date(),
        })
        .where(eq(curriculumVersions.id, versionId));
    } else if (process.env.NODE_ENV !== 'production') {
      const { updateDevCurriculumValidationSummary } = await import('../dev/demo-store');
      updateDevCurriculumValidationSummary(versionId, finalSummary);
    }

    return {
      success: true,
      reviewRecord: outcome.record,
      summary: finalSummary,
      reviewHistory: updatedHistory,
    };
  } finally {
    releaseReviewLock(lockKey, lockToken);
  }
}

/**
 * Manual "Re-run Quality Review" Server Action.
 */
export async function rerunQualityReviewAction(
  versionId: string,
  trigger: QualityReviewTrigger = 'MANUAL'
): Promise<QualityReviewActionResult> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  return runQualityReviewInternal(versionId, trigger, user);
}

/**
 * Retrieves immutable quality review audit history for a curriculum (tenant-scoped).
 */
export async function getQualityReviewHistoryAction(
  curriculumId: string
): Promise<{
  success: boolean;
  reviews: CurriculumQualityReviewRecord[];
  error?: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    let instituteId: string | null = null;
    const isDevCurriculum =
      process.env.NODE_ENV !== 'production' && curriculumId.startsWith('dev-curr-');
    if (!isDevCurriculum) {
      try {
        const [curr] = await db
          .select()
          .from(curricula)
          .where(eq(curricula.id, curriculumId));
        if (curr) instituteId = curr.instituteId;
      } catch {
        // DB offline in dev mode
      }
    }

    if (!instituteId && process.env.NODE_ENV !== 'production') {
      const { getDevQualityReviews } = await import('../dev/demo-store');
      const devReviews = getDevQualityReviews(curriculumId);
      if (devReviews.length > 0 && devReviews[0].instituteId) {
        assertTenant(user, devReviews[0].instituteId);
      }
      return { success: true, reviews: devReviews };
    }

    if (instituteId) {
      assertTenant(user, instituteId);
    }

    const reviews = await loadQualityReviewHistory(curriculumId);
    return { success: true, reviews };
  } catch (err: any) {
    logger.error('Failed to retrieve quality review history', { curriculumId, error: err });
    return {
      success: false,
      reviews: [],
      error: err instanceof Error ? err.message : 'Unable to load quality review history.',
    };
  }
}

export async function updateCurriculumDraftAction(
  versionId: string,
  updatedTree: StructuredCurriculumTree,
  options?: { autoRevalidate?: boolean }
): Promise<{
  success: boolean;
  versionNumber: string;
  summary: ValidationSummary;
  reviewRecord?: CurriculumQualityReviewRecord;
  reviewHistory?: CurriculumQualityReviewRecord[];
  autoRevalidated?: boolean;
  reviewError?: string;
  error?: string;
  code?: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  const shouldAutoRevalidate = options?.autoRevalidate !== false;

  try {
    let version: any = null;
    const isDevVersion =
      process.env.NODE_ENV !== 'production' && versionId.startsWith('dev-ver-');
    if (!isDevVersion) {
      try {
        const [v] = await db
          .select()
          .from(curriculumVersions)
          .where(eq(curriculumVersions.id, versionId));
        version = v;
      } catch (dbErr) {
        logger.warn('Database error fetching curriculum version', { versionId, error: dbErr });
      }
    }

    if (!version && process.env.NODE_ENV !== 'production') {
      const { updateDevCurriculumDraft, getDevQualityReviews } = await import('../dev/demo-store');
      const devRes = updateDevCurriculumDraft(versionId, updatedTree);
      if (devRes.success) {
        let finalSummary = devRes.summary as ValidationSummary;
        let reviewRecord: CurriculumQualityReviewRecord | undefined;
        let reviewHistory: CurriculumQualityReviewRecord[] = devRes.curriculumId
          ? getDevQualityReviews(devRes.curriculumId)
          : [];
        let autoRevalidated = false;
        let reviewError: string | undefined;

        if (shouldAutoRevalidate) {
          const revRes = await runQualityReviewInternal(versionId, 'AUTOMATIC', user);
          if (revRes.reviewRecord) reviewRecord = revRes.reviewRecord;
          if (revRes.reviewHistory) reviewHistory = revRes.reviewHistory;
          if (revRes.success && revRes.summary) {
            finalSummary = revRes.summary;
            autoRevalidated = true;
          } else {
            if (revRes.summary) finalSummary = revRes.summary;
            reviewError = revRes.error;
          }
        }

        return {
          success: true,
          versionNumber: devRes.versionNumber!,
          summary: finalSummary,
          reviewRecord,
          reviewHistory,
          autoRevalidated,
          reviewError,
        };
      }
      if (devRes.error && devRes.error !== 'Version not found in dev store') {
        return {
          success: false,
          versionNumber: '',
          summary: {
            deterministicValid: false,
            errors: [devRes.error],
            warnings: [],
            qualityFindings: [],
            canApprove: false,
          },
          error: devRes.error,
          code: 'VALIDATION_FAILED',
        };
      }
    }

    if (!version) {
      return {
        success: false,
        versionNumber: '',
        summary: { deterministicValid: false, errors: ['Curriculum version not found.'], warnings: [], qualityFindings: [], canApprove: false },
        error: 'Curriculum version not found.',
        code: 'VERSION_NOT_FOUND',
      };
    }

    // Immutability Check: Approved versions cannot be edited in place!
    if (version.status === 'APPROVED' || version.isAuthoritative) {
      throw new ImmutabilityViolationError(version.versionNumber);
    }

    // Session Integrity Validation: Reject blank / incomplete sessions
    for (const mod of updatedTree.modules || []) {
      for (const sess of mod.sessions || []) {
        if (!sess.title || sess.title.trim().length === 0) {
          return {
            success: false,
            versionNumber: '',
            summary: { deterministicValid: false, errors: ['Session title cannot be empty.'], warnings: [], qualityFindings: [], canApprove: false },
            error: 'Validation failed: Session title cannot be empty.',
            code: 'INVALID_SESSION_TITLE',
          };
        }
        const validObjs = (sess.learningObjectives || []).filter((o: any) => typeof o === 'string' && o.trim().length > 0);
        if (validObjs.length === 0) {
          return {
            success: false,
            versionNumber: '',
            summary: { deterministicValid: false, errors: ['Each session must define at least one learning objective.'], warnings: [], qualityFindings: [], canApprove: false },
            error: 'Validation failed: Each session must define at least one learning objective.',
            code: 'INVALID_OBJECTIVES',
          };
        }
        const validTops = (sess.topics || []).filter((t: any) => t && t.title && t.title.trim().length > 0);
        if (validTops.length === 0) {
          return {
            success: false,
            versionNumber: '',
            summary: { deterministicValid: false, errors: ['Each session must contain at least one topic.'], warnings: [], qualityFindings: [], canApprove: false },
            error: 'Validation failed: Each session must contain at least one topic.',
            code: 'INVALID_TOPICS',
          };
        }
        for (let tIdx = 0; tIdx < validTops.length; tIdx++) {
          const top = validTops[tIdx];
          const validSubs = (top.subtopics || []).filter((st: any) =>
            typeof st === 'string' ? st.trim().length > 0 : st && st.title && st.title.trim().length > 0
          );
          if (validSubs.length === 0) {
            return {
              success: false,
              versionNumber: '',
              summary: { deterministicValid: false, errors: [`Topic ${tIdx + 1} ("${top.title}") must contain at least one subtopic.`], warnings: [], qualityFindings: [], canApprove: false },
              error: `Validation failed: Topic ${tIdx + 1} ("${top.title}") must contain at least one subtopic.`,
              code: 'INVALID_SUBTOPICS',
            };
          }
        }
      }
    }

    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, version.curriculumId));

    if (!curriculum) {
      throw new Error('Curriculum master record not found.');
    }

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, curriculum.subjectId));

    if (!subject) {
      throw new Error('Subject not found.');
    }
    assertTenant(user, subject.instituteId);

    // Validate State Transition
    validateStateTransition(version.status as CurriculumStatus, 'DRAFT');

    // Deterministic Validation on Updated Tree
    const expectedSessions =
      curriculum.type === 'THEORY'
        ? subject.theorySessionsCount ?? 15
        : subject.practicalSessionsCount ?? 10;
    const expectedHours =
      curriculum.type === 'THEORY'
        ? Number(subject.theoryHoursPerSession ?? 1.0)
        : Number(subject.practicalHoursPerSession ?? 2.0);

    const deterministicResult = validateCurriculumDeterministically({
      curriculum: updatedTree,
      expectedSessionCount: expectedSessions,
      expectedHoursPerSession: expectedHours,
      expectedTotalHours: expectedSessions * expectedHours,
      trackType: curriculum.type as CurriculumTrackType,
    });

    const nextVersionNumber = calculateNextDraftVersion(
      version.versionMajor,
      version.versionMinor
    );

    const prevSummary = (version.validationFindings || {}) as ValidationSummary;
    const staleFindings = markFindingsStale(prevSummary.qualityFindings || []);
    const currentContentHash = computeCurriculumContentHash(updatedTree);

    // Mark previous review STALE / PENDING_REVALIDATION before persisting edits
    const staleSummary: ValidationSummary = {
      deterministicValid: deterministicResult.valid,
      errors: deterministicResult.errors,
      warnings: deterministicResult.warnings,
      qualityFindings: staleFindings,
      canApprove:
        deterministicResult.valid &&
        deterministicResult.errors.length === 0 &&
        !staleFindings.some((f) => f.severity === 'ERROR' && f.category !== 'ENVIRONMENT'),
      aiAuditStatus: prevSummary.aiAuditStatus,
      lastReviewedAt: prevSummary.lastReviewedAt ?? null,
      lastReviewId: prevSummary.lastReviewId ?? null,
      lastReviewTrigger: prevSummary.lastReviewTrigger ?? null,
      lastReviewStatus: 'PENDING_REVALIDATION',
      lastReviewContentHash: prevSummary.lastReviewContentHash ?? null,
      lastFailedReviewAt: prevSummary.lastFailedReviewAt ?? null,
      lastFailedReviewError: prevSummary.lastFailedReviewError ?? null,
      currentContentHash,
      isStale: true,
      reviewHistoryCount: prevSummary.reviewHistoryCount ?? 0,
    };

    // Persist faculty edits FIRST so changes are never lost if quality review fails
    await db
      .update(curriculumVersions)
      .set({
        versionNumber: nextVersionNumber,
        versionMinor: version.versionMinor + 1,
        status: 'READY_FOR_REVIEW',
        structureSnapshot: updatedTree,
        validationFindings: staleSummary,
        changeSummary: 'Faculty edited curriculum structure',
        updatedAt: new Date(),
      })
      .where(eq(curriculumVersions.id, versionId));

    // Re-materialize relational hierarchy
    await materializeCurriculumHierarchy(db, versionId, updatedTree);

    await recordAuditLog({
      instituteId: subject.instituteId,
      actorId: user.id,
      action: 'CURRICULUM_DRAFT_UPDATED',
      entityType: 'curriculum_versions',
      entityId: versionId,
      payloadAfter: {
        subjectId: subject.id,
        curriculumId: curriculum.id,
        previousVersionNumber: version.versionNumber,
        versionNumber: nextVersionNumber,
        contentHash: currentContentHash,
      },
    });

    let finalSummary = staleSummary;
    let reviewRecord: CurriculumQualityReviewRecord | undefined;
    let reviewHistory: CurriculumQualityReviewRecord[] = await loadQualityReviewHistory(curriculum.id);
    let autoRevalidated = false;
    let reviewError: string | undefined;

    if (shouldAutoRevalidate) {
      const revRes = await runQualityReviewInternal(versionId, 'AUTOMATIC', user);
      if (revRes.reviewRecord) reviewRecord = revRes.reviewRecord;
      if (revRes.reviewHistory) reviewHistory = revRes.reviewHistory;
      if (revRes.success && revRes.summary) {
        finalSummary = revRes.summary;
        autoRevalidated = true;
      } else {
        if (revRes.summary) finalSummary = revRes.summary;
        reviewError = revRes.error;
      }
    }

    return {
      success: true,
      versionNumber: nextVersionNumber,
      summary: finalSummary,
      reviewRecord,
      reviewHistory,
      autoRevalidated,
      reviewError,
    };
  } catch (err: any) {
    logger.error('Error updating curriculum draft', { error: err });
    return {
      success: false,
      versionNumber: '',
      summary: { deterministicValid: false, errors: [err instanceof Error ? err.message : 'Update failed'], warnings: [], qualityFindings: [], canApprove: false },
      error: err instanceof Error ? err.message : 'Failed to save changes.',
      code: 'UPDATE_DRAFT_FAILED',
    };
  }
}

// ---------------------------------------------------------------------------
// 3. Approve Curriculum Action (Freeze & Immutability Lock)
// ---------------------------------------------------------------------------

export async function approveCurriculumAction(
  versionId: string,
  clientVersionNumber: string
): Promise<{
  success: boolean;
  approvedVersionNumber: string;
  error?: string;
  code?: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    let version: any = null;
    try {
      const [v] = await db
        .select()
        .from(curriculumVersions)
        .where(eq(curriculumVersions.id, versionId));
      version = v;
    } catch (dbErr) {
      logger.warn('Database error fetching curriculum version for approval', { versionId, error: dbErr });
    }

    if (!version && process.env.NODE_ENV !== 'production') {
      const { approveDevCurriculum } = await import('../dev/demo-store');
      const devRes = approveDevCurriculum(versionId);
      if (devRes.success && devRes.approvedVersionNumber) {
        return {
          success: true,
          approvedVersionNumber: devRes.approvedVersionNumber,
        };
      }
    }

    if (!version) {
      return {
        success: false,
        approvedVersionNumber: clientVersionNumber,
        error: 'Curriculum version not found.',
        code: 'VERSION_NOT_FOUND',
      };
    }

    // If already approved, return success
    if (version.status === 'APPROVED' && version.isAuthoritative) {
      return { success: true, approvedVersionNumber: version.versionNumber };
    }

    // Optimistic Concurrency Check
    if (version.versionNumber !== clientVersionNumber) {
      throw new ConcurrencyConflictError(clientVersionNumber, version.versionNumber);
    }

    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, version.curriculumId));

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, curriculum.subjectId));

    assertTenant(user, subject.instituteId);

    // Validate state transition
    validateStateTransition(version.status as CurriculumStatus, 'APPROVED');

    // Hard Business Validation Checks
    const tree = version.structureSnapshot as StructuredCurriculumTree;
    const expectedSessions =
      curriculum.type === 'THEORY'
        ? subject.theorySessionsCount ?? 15
        : subject.practicalSessionsCount ?? 10;
    const expectedHours =
      curriculum.type === 'THEORY'
        ? Number(subject.theoryHoursPerSession ?? 1.0)
        : Number(subject.practicalHoursPerSession ?? 2.0);

    const deterministic = validateCurriculumDeterministically({
      curriculum: tree,
      expectedSessionCount: expectedSessions,
      expectedHoursPerSession: expectedHours,
      expectedTotalHours: expectedSessions * expectedHours,
      trackType: curriculum.type as CurriculumTrackType,
    });

    if (!deterministic.valid || deterministic.errors.length > 0) {
      throw new Error(
        `Cannot approve curriculum with unresolved deterministic errors: ${deterministic.errors.join('; ')}`
      );
    }

    // Verify no unresolved ERROR findings from AI quality check
    const findings = (version.validationFindings as any)?.qualityFindings || [];
    const errorFindings = findings.filter((f: any) => f.severity === 'ERROR');
    if (errorFindings.length > 0) {
      throw new Error(
        `Cannot approve curriculum with unresolved ERROR findings: ${errorFindings.map((f: any) => f.message).join('; ')}`
      );
    }

    const approvedVersionNumber = calculateApprovedVersion(version.versionMajor);
    const now = new Date();

    // Archive previous authoritative version if any
    await db
      .update(curriculumVersions)
      .set({
        isAuthoritative: false,
        status: 'ARCHIVED',
        updatedAt: now,
      })
      .where(
        and(
          eq(curriculumVersions.curriculumId, curriculum.id),
          eq(curriculumVersions.isAuthoritative, true)
        )
      );

    // Freeze this version as APPROVED & Authoritative
    await db
      .update(curriculumVersions)
      .set({
        versionNumber: approvedVersionNumber,
        versionMajor: version.versionMajor + 1,
        versionMinor: 0,
        status: 'APPROVED',
        isAuthoritative: true,
        approvedBy: user.id,
        approvedAt: now,
        lockedAt: now,
        updatedAt: now,
      })
      .where(eq(curriculumVersions.id, versionId));

    // Update Master Curriculum
    await db
      .update(curricula)
      .set({
        status: 'APPROVED',
        approvedVersionId: versionId,
        currentVersionId: versionId,
        updatedAt: now,
      })
      .where(eq(curricula.id, curriculum.id));

    // Audit log
    await recordAuditLog({
      instituteId: subject.instituteId,
      actorId: user.id,
      action: 'CURRICULUM_APPROVED',
      entityType: 'curriculum_versions',
      entityId: versionId,
      payloadAfter: {
        subjectId: subject.id,
        curriculumId: curriculum.id,
        versionNumber: approvedVersionNumber,
        approvedAt: now.toISOString(),
      },
    });

    return {
      success: true,
      approvedVersionNumber,
    };
  } catch (err: any) {
    logger.error('Error approving curriculum', { error: err });
    return {
      success: false,
      approvedVersionNumber: clientVersionNumber,
      error: err instanceof Error ? err.message : 'Approval failed.',
      code: 'APPROVE_CURRICULUM_FAILED',
    };
  }
}

// ---------------------------------------------------------------------------
// 4. Create Draft from Approved Version Action (Branching)
// ---------------------------------------------------------------------------

export async function createDraftFromApprovedAction(
  curriculumId: string
): Promise<{
  success: boolean;
  newVersionId: string;
  versionNumber: string;
  error?: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, curriculumId));

    if (!curriculum || !curriculum.approvedVersionId) {
      if (process.env.NODE_ENV !== 'production') {
        const { createDevDraftFromApproved } = await import('../dev/demo-store');
        const devRes = createDevDraftFromApproved(curriculumId);
        if (devRes.success) {
          return devRes as any;
        }
      }
      return {
        success: false,
        newVersionId: '',
        versionNumber: '',
        error: 'No approved curriculum version exists to branch from.',
      };
    }

    const [approvedVersion] = await db
      .select()
      .from(curriculumVersions)
      .where(eq(curriculumVersions.id, curriculum.approvedVersionId));

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, curriculum.subjectId));

    assertTenant(user, subject.instituteId);

    const nextDraftVersion = `${approvedVersion.versionMajor}.1`;
    const tree = approvedVersion.structureSnapshot as StructuredCurriculumTree;

    // Insert new Draft Version Record
    const [newVersion] = await db
      .insert(curriculumVersions)
      .values({
        curriculumId: curriculum.id,
        versionNumber: nextDraftVersion,
        versionMajor: approvedVersion.versionMajor,
        versionMinor: 1,
        status: 'DRAFT',
        isAuthoritative: false,
        title: `${subject.name} - ${curriculum.type} (v${nextDraftVersion} Draft)`,
        description: `Draft revision created from approved version ${approvedVersion.versionNumber}`,
        totalSessions: approvedVersion.totalSessions,
        totalHours: approvedVersion.totalHours,
        generationScenario: approvedVersion.generationScenario,
        sourceDocumentId: approvedVersion.sourceDocumentId,
        structureSnapshot: tree,
        changeSummary: `Forked from approved version ${approvedVersion.versionNumber}`,
        validationFindings: approvedVersion.validationFindings,
        createdBy: user.id,
      })
      .returning();

    // Clone relational hierarchy
    await materializeCurriculumHierarchy(db, newVersion.id, tree);

    // Update current version pointer
    await db
      .update(curricula)
      .set({
        currentVersionId: newVersion.id,
        status: 'DRAFT',
        updatedAt: new Date(),
      })
      .where(eq(curricula.id, curriculum.id));

    return {
      success: true,
      newVersionId: newVersion.id,
      versionNumber: nextDraftVersion,
    };
  } catch (err: any) {
    if (process.env.NODE_ENV !== 'production') {
      const { createDevDraftFromApproved } = await import('../dev/demo-store');
      const devRes = createDevDraftFromApproved(curriculumId);
      if (devRes.success) {
        return devRes as any;
      }
    }
    logger.error('Error creating draft from approved curriculum', { error: err });
    return {
      success: false,
      newVersionId: '',
      versionNumber: '',
      error: err instanceof Error ? err.message : 'Failed to branch new draft.',
    };
  }
}

// ---------------------------------------------------------------------------
// 5. Selective Session Regeneration Action
// ---------------------------------------------------------------------------

export async function regenerateSectionAction(
  versionId: string,
  sessionNumber: number,
  facultyInstructions: string
): Promise<{
  success: boolean;
  regeneratedSession: any;
  error?: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    let version: any = null;
    try {
      const [v] = await db
        .select()
        .from(curriculumVersions)
        .where(eq(curriculumVersions.id, versionId));
      version = v;
    } catch {
      // DB offline
    }

    if (!version && process.env.NODE_ENV !== 'production') {
      const { regenerateDevSession } = await import('../dev/demo-store');
      const devRes = regenerateDevSession(versionId, sessionNumber, facultyInstructions);
      if (devRes.success || devRes.error !== 'Session not found in dev store') {
        return devRes;
      }
    }

    if (!version) {
      return {
        success: false,
        regeneratedSession: null,
        error: 'Curriculum version not found.',
      };
    }

    if (version.status === 'APPROVED' || version.isAuthoritative) {
      return {
        success: false,
        regeneratedSession: null,
        error: `Curriculum version ${version.versionNumber} is immutable and cannot be regenerated.`,
      };
    }

    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, version.curriculumId));

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, curriculum.subjectId));

    assertTenant(user, subject.instituteId);

    const tree = version.structureSnapshot as StructuredCurriculumTree;

    // Locate session
    let targetSession: any = null;
    let targetModule: any = null;
    let priorTitle: string | null = null;
    let nextTitle: string | null = null;

    for (const mod of tree.modules) {
      for (let sIdx = 0; sIdx < mod.sessions.length; sIdx++) {
        const s = mod.sessions[sIdx];
        if (s.sessionNumber === sessionNumber) {
          targetSession = s;
          targetModule = mod;
          if (sIdx > 0) priorTitle = mod.sessions[sIdx - 1].title;
          if (sIdx < mod.sessions.length - 1) nextTitle = mod.sessions[sIdx + 1].title;
          break;
        }
      }
      if (targetSession) break;
    }

    if (!targetSession) {
      return {
        success: false,
        regeneratedSession: null,
        error: `Session ${sessionNumber} not found in curriculum tree.`,
      };
    }

    const regResult = SelectiveRegenerationEngine.regenerateSession({
      instruction: facultyInstructions,
      subjectName: subject?.name || 'Subject',
      subjectCode: subject?.code,
      department: (subject as any)?.department,
      degree: (subject as any)?.degree,
      academicYear: (subject as any)?.academicYear,
      semester: (subject as any)?.semester,
      technologyContext: {
        programmingLanguage: subject?.programmingLanguage,
        languageVersion: subject?.languageVersion,
        toolPlatform: subject?.toolPlatform,
        toolVersion: subject?.toolVersion,
      },
      existingSession: targetSession,
      priorSessionTitle: priorTitle,
      nextSessionTitle: nextTitle,
    });

    if (!regResult.success || !regResult.regeneratedSession) {
      return {
        success: false,
        regeneratedSession: null,
        error:
          regResult.error ||
          `Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content. Please provide a clearer instruction related to ${subject?.name || 'this subject'}.`,
      };
    }

    const revised = regResult.regeneratedSession;
    targetSession.title = revised.title;
    targetSession.learningObjectives = revised.learningObjectives;
    targetSession.prerequisites = revised.prerequisites;
    targetSession.topics = revised.topics;
    targetSession.pedagogicalNotes = revised.pedagogicalNotes;

    // Re-materialize relational tables & update snapshot
    try {
      await materializeCurriculumHierarchy(db, versionId, tree);
      await db
        .update(curriculumVersions)
        .set({
          structureSnapshot: tree,
          changeSummary: `Selectively regenerated session ${sessionNumber}: ${facultyInstructions}`,
          updatedAt: new Date(),
        })
        .where(eq(curriculumVersions.id, versionId));
    } catch (dbErr) {
      if (process.env.NODE_ENV !== 'production') {
        const { saveDevCurriculum, getDevCurriculum } = await import('../dev/demo-store');
        const existingDev = getDevCurriculum(subject.id, curriculum.type);
        if (existingDev) {
          existingDev.currentVersion.structureSnapshot = tree;
          saveDevCurriculum(subject.id, curriculum.type, existingDev);
        }
      }
    }

    return {
      success: true,
      regeneratedSession: targetSession,
    };
  } catch (err: any) {
    logger.error('Unhandled error in regenerateSectionAction', { error: err });
    return {
      success: false,
      regeneratedSession: null,
      error: err instanceof Error ? err.message : 'Failed to selectively regenerate session.',
    };
  }
}

// ---------------------------------------------------------------------------
// 6. Get Curriculum Action
// ---------------------------------------------------------------------------

export async function getCurriculumAction(
  subjectId: string,
  trackType: CurriculumTrackType
): Promise<{
  curriculum: typeof curricula.$inferSelect | null;
  currentVersion: typeof curriculumVersions.$inferSelect | null;
  versions: (typeof curriculumVersions.$inferSelect)[];
  decision: ReturnType<typeof determineCurriculumScenario>;
  reviewHistory?: CurriculumQualityReviewRecord[];
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    let subject: any = null;
    try {
      const [s] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, subjectId));
      subject = s;
    } catch {
      if (process.env.NODE_ENV !== 'production') {
        const { getDevSubject } = await import('../dev/demo-store');
        subject = getDevSubject(subjectId);
      }
    }

    if (!subject && process.env.NODE_ENV !== 'production') {
      const { getDevSubject } = await import('../dev/demo-store');
      subject = getDevSubject(subjectId);
    }

    if (!subject) {
      throw new Error('Subject not found.');
    }
    assertTenant(user, subject.instituteId);

    const decision = determineCurriculumScenario(subject, trackType);

    let curriculum: any = null;
    try {
      const [c] = await db
        .select()
        .from(curricula)
        .where(
          and(
            eq(curricula.subjectId, subjectId),
            eq(curricula.type, trackType)
          )
        );
      curriculum = c;
    } catch {
      // DB offline
    }

    if (!curriculum) {
      if (process.env.NODE_ENV !== 'production') {
        const { getDevCurriculum } = await import('../dev/demo-store');
        const devRes = getDevCurriculum(subjectId, trackType);
        if (devRes) {
          return devRes as any;
        }
      }
      return {
        curriculum: null,
        currentVersion: null,
        versions: [],
        decision,
      };
    }

    const versions = await db
      .select()
      .from(curriculumVersions)
      .where(eq(curriculumVersions.curriculumId, curriculum.id))
      .orderBy(desc(curriculumVersions.createdAt));

    const currentVersion =
      versions.find((v) => v.id === curriculum.currentVersionId) ||
      versions[0] ||
      null;

    const reviewHistory = await loadQualityReviewHistory(curriculum.id);

    return {
      curriculum,
      currentVersion,
      versions,
      decision,
      reviewHistory,
    };
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const { getDevCurriculum, getDevSubject } = await import('../dev/demo-store');
      const devRes = getDevCurriculum(subjectId, trackType);
      if (devRes) {
        return devRes as any;
      }
      const devSub = getDevSubject(subjectId);
      if (devSub) {
        return {
          curriculum: null,
          currentVersion: null,
          versions: [],
          decision: determineCurriculumScenario(devSub, trackType),
        };
      }
    }
    throw err;
  }
}
