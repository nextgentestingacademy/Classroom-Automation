'use server';

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import * as schema from '../db/schema';
import {
  sessionContents,
  sessionContentVersions,
  curricula,
  curriculumVersions,
  curriculumSessions,
  curriculumTopics,
  curriculumLearningOutcomes,
  subjects,
  type SessionContentStatus,
} from '../db/schema';
import { assertAuthenticatedUser, assertRole, assertTenant } from '../auth/session';
import { aiClient } from '../ai/client';
import { presenterScriptPrompt } from '../ai/prompts/presenter-script';
import { practicalProgrammingPrompt } from '../ai/prompts/practical-programming';
import { practicalNonProgrammingPrompt } from '../ai/prompts/practical-non-programming';
import { practicalMixedPrompt } from '../ai/prompts/practical-mixed';
import { selectiveSectionRegenPrompt } from '../ai/prompts/selective-section-regen';
import { validateSessionContentDeterministically } from '../session-content/deterministic-validator';
import {
  validateSessionContentQuality,
  evaluateSessionFinalizationReadiness,
} from '../session-content/quality-validator';
import {
  materializeSessionContentHierarchy,
  calculateNextContentDraftVersion,
  calculateFinalizedContentVersion,
  validateContentStateTransition,
  detectCurriculumChange,
  ContentImmutabilityViolationError,
  ContentConcurrencyConflictError,
} from '../session-content/versioning';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
  SessionValidationSummary,
} from '../session-content/types';
import { logger } from '../logger';
import { recordAuditLog } from '../audit';

// ---------------------------------------------------------------------------
// 1. Generate Session Content Action
// ---------------------------------------------------------------------------

export async function generateSessionContentAction(
  sessionId: string,
  options?: { facultyNotes?: string }
): Promise<{
  success: boolean;
  contentId: string;
  versionId: string;
  versionNumber: string;
  summary: SessionValidationSummary;
  content: SessionContentTree;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  // 1. Fetch Session
  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, sessionId));

  if (!session) {
    throw new Error('Curriculum session not found.');
  }

  // 2. Fetch Curriculum Version
  const [curriculumVersion] = await db
    .select()
    .from(curriculumVersions)
    .where(eq(curriculumVersions.id, session.curriculumVersionId));

  if (!curriculumVersion) {
    throw new Error('Curriculum version not found.');
  }

  // 3. Fetch Master Curriculum
  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, curriculumVersion.curriculumId));

  if (!curriculum) {
    throw new Error('Curriculum master record not found.');
  }

  // 4. Fetch Subject
  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, curriculum.subjectId));

  if (!subject) {
    throw new Error('Subject not found.');
  }
  assertTenant(user, subject.instituteId);

  // 5. HARD CONSTRAINT: Approved Curriculum Requirement
  // Only authoritative approved curricula can generate official session content!
  if (
    curriculum.status !== 'APPROVED' ||
    !curriculum.approvedVersionId ||
    !curriculumVersion.isAuthoritative ||
    curriculumVersion.status !== 'APPROVED'
  ) {
    throw new Error('No approved curriculum is available for this subject.');
  }

  // 6. Fetch Session Topics and Learning Outcomes
  const topics = await db
    .select()
    .from(curriculumTopics)
    .where(eq(curriculumTopics.sessionId, session.id))
    .orderBy(curriculumTopics.sequenceOrder);

  const learningOutcomes = await db
    .select()
    .from(curriculumLearningOutcomes)
    .where(
      and(
        eq(curriculumLearningOutcomes.curriculumVersionId, curriculumVersion.id),
        eq(curriculumLearningOutcomes.sessionId, session.id)
      )
    )
    .orderBy(curriculumLearningOutcomes.sequenceOrder);

  const loDescriptions =
    learningOutcomes.length > 0
      ? learningOutcomes.map((lo) => lo.description)
      : [`Master the core principles of ${session.title}`];

  const topicsList =
    topics.length > 0
      ? topics.map((t) => ({
          topicNumber: t.topicNumber,
          title: t.title,
          description: t.description,
          subtopics: Array.isArray(t.subtopics)
            ? (t.subtopics as any[]).map((s) => (typeof s === 'string' ? s : s.title || String(s)))
            : [],
        }))
      : [
          {
            topicNumber: 1,
            title: session.title,
            description: 'Core concepts and applications',
            subtopics: ['Fundamental principles', 'Practical execution'],
          },
        ];

  const durationHours = Number(session.durationHours);

  logger.info('Starting session content generation', {
    sessionId: session.id,
    sessionNumber: session.sessionNumber,
    type: session.sessionType,
    subjectName: subject.name,
    durationHours,
  });

  let generatedContent: SessionContentTree;
  let aiModel = 'gemini-2.5-pro';
  let promptId = '';
  let promptVersion = '1.0.0';
  let durationMs = 0;

  // 7. Execute AI Generation Prompt based on Track and Technology Type
  if (session.sessionType === 'THEORY') {
    promptId = presenterScriptPrompt.id;
    const aiResult = await aiClient.executePrompt(presenterScriptPrompt, {
      subjectName: subject.name,
      subjectCode: subject.code,
      sessionNumber: session.sessionNumber,
      sessionTitle: session.title,
      durationHours,
      learningObjectives: loDescriptions,
      prerequisites: Array.isArray(session.prerequisites)
        ? (session.prerequisites as string[])
        : [],
      topics: topicsList,
      pedagogicalNotes: options?.facultyNotes || session.pedagogicalNotes,
      audienceLevel: 'Undergraduate / Professional Institute',
    });
    generatedContent = aiResult.data;
    aiModel = aiResult.model;
    durationMs = aiResult.durationMs;
  } else {
    // PRACTICAL SESSION
    const practicalType = subject.practicalAssessmentType || 'PROGRAMMING';

    if (practicalType === 'PROGRAMMING') {
      promptId = practicalProgrammingPrompt.id;
      const aiResult = await aiClient.executePrompt(practicalProgrammingPrompt, {
        subjectName: subject.name,
        subjectCode: subject.code,
        sessionNumber: session.sessionNumber,
        sessionTitle: session.title,
        durationHours,
        learningObjectives: loDescriptions,
        topics: topicsList,
        programmingLanguage: subject.programmingLanguage || 'Python',
        languageVersion: subject.languageVersion || '3.12',
        frameworkLibrary: subject.frameworkLibrary,
        runtimeCompiler: subject.runtimeCompiler,
        devEnvironment: subject.devEnvironment,
      });
      generatedContent = aiResult.data;
      aiModel = aiResult.model;
      durationMs = aiResult.durationMs;
    } else if (practicalType === 'NON_PROGRAMMING') {
      promptId = practicalNonProgrammingPrompt.id;
      const aiResult = await aiClient.executePrompt(practicalNonProgrammingPrompt, {
        subjectName: subject.name,
        subjectCode: subject.code,
        sessionNumber: session.sessionNumber,
        sessionTitle: session.title,
        durationHours,
        learningObjectives: loDescriptions,
        topics: topicsList,
        toolPlatform: subject.toolPlatform || 'System Tool',
        toolVersion: subject.toolVersion || 'Current',
        environmentRequirements: subject.environmentRequirements,
      });
      generatedContent = aiResult.data;
      aiModel = aiResult.model;
      durationMs = aiResult.durationMs;
    } else {
      // MIXED PRACTICAL
      promptId = practicalMixedPrompt.id;
      const aiResult = await aiClient.executePrompt(practicalMixedPrompt, {
        subjectName: subject.name,
        subjectCode: subject.code,
        sessionNumber: session.sessionNumber,
        sessionTitle: session.title,
        durationHours,
        learningObjectives: loDescriptions,
        topics: topicsList,
        toolPlatform: subject.toolPlatform || 'Hardware Simulator',
        toolVersion: subject.toolVersion || 'Current',
        programmingLanguage: subject.programmingLanguage || 'C++',
        languageVersion: subject.languageVersion || 'Standard',
        environmentRequirements: subject.environmentRequirements,
      });
      generatedContent = aiResult.data;
      aiModel = aiResult.model;
      durationMs = aiResult.durationMs;
    }
  }

  // 8. Deterministic Validation
  const deterministicResult = validateSessionContentDeterministically({
    content: generatedContent,
    expectedSessionNumber: session.sessionNumber,
    expectedDurationHours: durationHours,
    expectedTopics: topicsList.map((t) => t.title),
    expectedLearningObjectives: loDescriptions,
    expectedProgrammingLanguage: subject.programmingLanguage,
    expectedToolPlatform: subject.toolPlatform,
  });

  // 9. AI Quality Validation
  const qualityResult = await validateSessionContentQuality({
    subjectName: subject.name,
    content: generatedContent,
    approvedTopics: topicsList.map((t) => t.title),
    approvedLearningObjectives: loDescriptions,
  });

  const readiness = evaluateSessionFinalizationReadiness({
    deterministicValid: deterministicResult.valid,
    deterministicErrors: deterministicResult.errors,
    qualityFindings: qualityResult.findings,
    qualityScore: qualityResult.qualityScore,
  });

  const summary: SessionValidationSummary = {
    deterministicValid: deterministicResult.valid,
    errors: deterministicResult.errors,
    warnings: deterministicResult.warnings,
    qualityFindings: qualityResult.findings,
    canFinalize: readiness.canFinalize,
    qualityScore: qualityResult.qualityScore,
  };

  // 10. Database Persistence (Upsert Session Content Master Record)
  let [contentMaster] = await db
    .select()
    .from(sessionContents)
    .where(eq(sessionContents.curriculumSessionId, session.id));

  if (!contentMaster) {
    [contentMaster] = await db
      .insert(sessionContents)
      .values({
        instituteId: subject.instituteId,
        subjectId: subject.id,
        curriculumSessionId: session.id,
        sessionType: session.sessionType,
        status: 'READY_FOR_REVIEW',
      })
      .returning();
  } else {
    await db
      .update(sessionContents)
      .set({
        status: 'READY_FOR_REVIEW',
        updatedAt: new Date(),
      })
      .where(eq(sessionContents.id, contentMaster.id));
  }

  // 11. Insert Content Version 0.1
  const [versionRecord] = await db
    .insert(sessionContentVersions)
    .values({
      sessionContentId: contentMaster.id,
      versionNumber: '0.1',
      versionMajor: 0,
      versionMinor: 1,
      status: 'READY_FOR_REVIEW',
      isAuthoritative: false,
      curriculumVersionId: curriculumVersion.id,
      reviewStatus: 'UP_TO_DATE',
      totalPlannedMinutes: Math.round(durationHours * 60),
      structureSnapshot: generatedContent,
      validationFindings: summary as any,
      qualityScore: qualityResult.qualityScore,
      aiModel,
      promptId,
      promptVersion,
      generationDurationMs: durationMs,
      createdBy: user.id,
    })
    .returning();

  // Update pointer on Master record
  await db
    .update(sessionContents)
    .set({
      currentVersionId: versionRecord.id,
      updatedAt: new Date(),
    })
    .where(eq(sessionContents.id, contentMaster.id));

  // 12. Materialize relational sections/activities
  await materializeSessionContentHierarchy(db, versionRecord.id, generatedContent);

  // 13. Record Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'CREATE',
    entityType: 'SESSION_CONTENT',
    entityId: contentMaster.id,
    payloadAfter: {
      versionNumber: '0.1',
      sessionNumber: session.sessionNumber,
      qualityScore: qualityResult.qualityScore,
    },
  });

  return {
    success: true,
    contentId: contentMaster.id,
    versionId: versionRecord.id,
    versionNumber: '0.1',
    summary,
    content: generatedContent,
  };
}

// ---------------------------------------------------------------------------
// 2. Update Session Content Draft Action (Faculty Edits)
// ---------------------------------------------------------------------------

export async function updateSessionContentDraftAction(
  versionId: string,
  updatedContent: SessionContentTree,
  clientVersionNumber: string
): Promise<{
  success: boolean;
  versionNumber: string;
  summary: SessionValidationSummary;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [version] = await db
    .select()
    .from(sessionContentVersions)
    .where(eq(sessionContentVersions.id, versionId));

  if (!version) {
    throw new Error('Session content version not found.');
  }

  // Immutability Guard
  if (version.status === 'FINALIZED' || version.isAuthoritative) {
    throw new ContentImmutabilityViolationError(version.versionNumber);
  }

  // Optimistic Concurrency Guard
  if (version.versionNumber !== clientVersionNumber) {
    throw new ContentConcurrencyConflictError(clientVersionNumber, version.versionNumber);
  }

  const [contentMaster] = await db
    .select()
    .from(sessionContents)
    .where(eq(sessionContents.id, version.sessionContentId));

  if (!contentMaster) {
    throw new Error('Session content master record not found.');
  }

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, contentMaster.subjectId));

  if (!subject) {
    throw new Error('Subject not found.');
  }
  assertTenant(user, subject.instituteId);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, contentMaster.curriculumSessionId));

  if (!session) {
    throw new Error('Associated curriculum session not found.');
  }

  // Validate state transition
  validateContentStateTransition(version.status as SessionContentStatus, 'DRAFT');

  const durationHours = Number(session.durationHours);

  // Deterministic Validation on Updated Content
  const deterministicResult = validateSessionContentDeterministically({
    content: updatedContent,
    expectedSessionNumber: session.sessionNumber,
    expectedDurationHours: durationHours,
    expectedProgrammingLanguage: subject.programmingLanguage,
    expectedToolPlatform: subject.toolPlatform,
  });

  const nextVersionNumber = calculateNextContentDraftVersion(
    version.versionMajor,
    version.versionMinor
  );

  const previousFindings =
    (version.validationFindings as any)?.qualityFindings || [];

  const summary: SessionValidationSummary = {
    deterministicValid: deterministicResult.valid,
    errors: deterministicResult.errors,
    warnings: deterministicResult.warnings,
    qualityFindings: previousFindings,
    canFinalize: deterministicResult.valid && deterministicResult.errors.length === 0,
    qualityScore: version.qualityScore || 85,
  };

  // Update Version Record
  await db
    .update(sessionContentVersions)
    .set({
      versionNumber: nextVersionNumber,
      versionMinor: version.versionMinor + 1,
      status: 'READY_FOR_REVIEW',
      structureSnapshot: updatedContent,
      validationFindings: summary as any,
      updatedAt: new Date(),
    })
    .where(eq(sessionContentVersions.id, versionId));

  // Re-materialize relational hierarchy
  await materializeSessionContentHierarchy(db, versionId, updatedContent);

  return {
    success: true,
    versionNumber: nextVersionNumber,
    summary,
  };
}

// ---------------------------------------------------------------------------
// 3. Finalize Session Content Action (Freeze & Authoritative Lock)
// ---------------------------------------------------------------------------

export async function finalizeSessionContentAction(
  versionId: string,
  clientVersionNumber: string
): Promise<{
  success: boolean;
  finalizedVersionNumber: string;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [version] = await db
    .select()
    .from(sessionContentVersions)
    .where(eq(sessionContentVersions.id, versionId));

  if (!version) {
    throw new Error('Session content version not found.');
  }

  if (version.status === 'FINALIZED' && version.isAuthoritative) {
    return { success: true, finalizedVersionNumber: version.versionNumber };
  }

  // Concurrency Guard
  if (version.versionNumber !== clientVersionNumber) {
    throw new ContentConcurrencyConflictError(clientVersionNumber, version.versionNumber);
  }

  const [contentMaster] = await db
    .select()
    .from(sessionContents)
    .where(eq(sessionContents.id, version.sessionContentId));

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, contentMaster.subjectId));

  assertTenant(user, subject.instituteId);

  // Validate state transition
  validateContentStateTransition(version.status as SessionContentStatus, 'FINALIZED');

  // Hard Business Validation Checks
  const content = version.structureSnapshot as SessionContentTree;
  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, contentMaster.curriculumSessionId));

  const deterministic = validateSessionContentDeterministically({
    content,
    expectedSessionNumber: session.sessionNumber,
    expectedDurationHours: Number(session.durationHours),
    expectedProgrammingLanguage: subject.programmingLanguage,
    expectedToolPlatform: subject.toolPlatform,
  });

  if (!deterministic.valid || deterministic.errors.length > 0) {
    throw new Error(
      `Cannot finalize session content with unresolved deterministic errors: ${deterministic.errors.join('; ')}`
    );
  }

  const findings = (version.validationFindings as any)?.qualityFindings || [];
  const errorFindings = findings.filter((f: any) => f.severity === 'ERROR');
  if (errorFindings.length > 0) {
    throw new Error(
      `Cannot finalize content with unresolved ERROR findings: ${errorFindings.map((f: any) => f.message).join('; ')}`
    );
  }

  const finalizedVersionNumber = calculateFinalizedContentVersion(version.versionMajor);
  const now = new Date();

  // Archive previous authoritative version
  await db
    .update(sessionContentVersions)
    .set({
      isAuthoritative: false,
      status: 'ARCHIVED',
      updatedAt: now,
    })
    .where(
      and(
        eq(sessionContentVersions.sessionContentId, contentMaster.id),
        eq(sessionContentVersions.isAuthoritative, true)
      )
    );

  // Freeze this version as FINALIZED
  await db
    .update(sessionContentVersions)
    .set({
      versionNumber: finalizedVersionNumber,
      versionMajor: version.versionMajor + 1,
      versionMinor: 0,
      status: 'FINALIZED',
      isAuthoritative: true,
      finalizedBy: user.id,
      finalizedAt: now,
      lockedAt: now,
      updatedAt: now,
    })
    .where(eq(sessionContentVersions.id, versionId));

  // Update Master Record
  await db
    .update(sessionContents)
    .set({
      status: 'FINALIZED',
      finalizedVersionId: versionId,
      currentVersionId: versionId,
      updatedAt: now,
    })
    .where(eq(sessionContents.id, contentMaster.id));

  // Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'UPDATE',
    entityType: 'SESSION_CONTENT',
    entityId: contentMaster.id,
    payloadAfter: {
      status: 'FINALIZED',
      finalizedVersion: finalizedVersionNumber,
      sessionNumber: session.sessionNumber,
    },
  });

  return {
    success: true,
    finalizedVersionNumber,
  };
}

// ---------------------------------------------------------------------------
// 4. Selective Section Regeneration Action
// ---------------------------------------------------------------------------

export async function regenerateSectionAction(
  versionId: string,
  sectionNumber: number,
  facultyFeedback?: string
): Promise<{
  success: boolean;
  versionNumber: string;
  updatedContent: SessionContentTree;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [version] = await db
    .select()
    .from(sessionContentVersions)
    .where(eq(sessionContentVersions.id, versionId));

  if (!version) {
    throw new Error('Session content version not found.');
  }

  if (version.status === 'FINALIZED' || version.isAuthoritative) {
    throw new ContentImmutabilityViolationError(version.versionNumber);
  }

  const content = version.structureSnapshot as SessionContentTree;
  if (content.sessionType !== 'THEORY') {
    throw new Error('Selective section regeneration currently supports Theory presenter sections.');
  }

  const theory = content as TheorySessionContentTree;
  const sectionIdx = theory.sections.findIndex((s) => s.sectionNumber === sectionNumber);
  if (sectionIdx === -1) {
    throw new Error(`Section ${sectionNumber} not found in presenter script.`);
  }

  const targetSec = theory.sections[sectionIdx];
  const prevSec = sectionIdx > 0 ? theory.sections[sectionIdx - 1] : null;
  const nextSec = sectionIdx < theory.sections.length - 1 ? theory.sections[sectionIdx + 1] : null;

  // Execute Selective Regeneration Prompt
  const aiResult = await aiClient.executePrompt(selectiveSectionRegenPrompt, {
    subjectName: 'Course Lecture',
    sessionNumber: theory.sessionNumber,
    sessionTitle: theory.sessionTitle,
    sectionNumber: targetSec.sectionNumber,
    sectionTitle: targetSec.title,
    sectionType: targetSec.sectionType,
    estimatedMinutes: targetSec.estimatedMinutes,
    previousSectionTitle: prevSec?.title,
    nextSectionTitle: nextSec?.title,
    facultyInstructions: facultyFeedback,
  });

  // Replace section in memory
  theory.sections[sectionIdx] = {
    ...targetSec,
    title: aiResult.data.title,
    spokenScript: aiResult.data.spokenScript,
    instructorPrompts: aiResult.data.instructorPrompts,
    expectedResponses: aiResult.data.expectedResponses,
    misconceptions: aiResult.data.misconceptions,
    boardWork: aiResult.data.boardWork,
  };

  const nextVersionNumber = calculateNextContentDraftVersion(
    version.versionMajor,
    version.versionMinor
  );

  // Update version
  await db
    .update(sessionContentVersions)
    .set({
      versionNumber: nextVersionNumber,
      versionMinor: version.versionMinor + 1,
      structureSnapshot: theory,
      updatedAt: new Date(),
    })
    .where(eq(sessionContentVersions.id, versionId));

  await materializeSessionContentHierarchy(db, versionId, theory);

  return {
    success: true,
    versionNumber: nextVersionNumber,
    updatedContent: theory,
  };
}

// ---------------------------------------------------------------------------
// 5. Get Session Content Action
// ---------------------------------------------------------------------------

export async function getSessionContentAction(sessionId: string): Promise<{
  hasContent: boolean;
  content: SessionContentTree | null;
  currentVersion: any | null;
  versions: any[];
  isStale: boolean;
  staleReason?: string;
  session: any;
  subject: any;
  curriculumApproved: boolean;
}> {
  const user = await assertAuthenticatedUser();
  // Role Guard: PARTICIPANT is strictly forbidden from reading faculty presenter scripts
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  try {
    const [session] = await db
      .select()
      .from(curriculumSessions)
      .where(eq(curriculumSessions.id, sessionId));

    if (!session) {
      throw new Error('Session not found.');
    }

    const [curriculumVersion] = await db
      .select()
      .from(curriculumVersions)
      .where(eq(curriculumVersions.id, session.curriculumVersionId));

    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, curriculumVersion.curriculumId));

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, curriculum.subjectId));

    assertTenant(user, subject.instituteId);

    const [contentMaster] = await db
      .select()
      .from(sessionContents)
      .where(eq(sessionContents.curriculumSessionId, sessionId));

    if (!contentMaster) {
      return {
        hasContent: false,
        content: null,
        currentVersion: null,
        versions: [],
        isStale: false,
        session,
        subject,
        curriculumApproved: curriculum.status === 'APPROVED' && Boolean(curriculum.approvedVersionId),
      };
    }

    const allVersions = await db
      .select()
      .from(sessionContentVersions)
      .where(eq(sessionContentVersions.sessionContentId, contentMaster.id))
      .orderBy(desc(sessionContentVersions.createdAt));

    const activeVersion =
      allVersions.find((v) => v.id === contentMaster.currentVersionId) || allVersions[0] || null;

    // Stale detection
    const changeCheck = detectCurriculumChange(
      activeVersion?.curriculumVersionId || '',
      curriculum.approvedVersionId || ''
    );

    return {
      hasContent: true,
      content: (activeVersion?.structureSnapshot as SessionContentTree) || null,
      currentVersion: activeVersion,
      versions: allVersions,
      isStale: changeCheck.isStale,
      staleReason: changeCheck.reason,
      session,
      subject,
      curriculumApproved: curriculum.status === 'APPROVED' && Boolean(curriculum.approvedVersionId),
    };
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const { getDevSessionContent, getDevSubject, findDevSession } = await import('../dev/demo-store');
      const devContent = getDevSessionContent(sessionId);
      if (devContent) {
        const { demoCurriculumSessions, DEMO_IDS } = await import('../dev/demo-data');
        const session = demoCurriculumSessions.find((s) => s.id === sessionId);
        const subject = getDevSubject(DEMO_IDS.SUBJECT_DBMS);
        return {
          hasContent: true,
          content: devContent.currentVersion.structureSnapshot as SessionContentTree,
          currentVersion: devContent.currentVersion,
          versions: devContent.versions,
          isStale: false,
          session,
          subject,
          curriculumApproved: true,
        };
      }

      // Check all synthesized dev curricula across sessions
      const devSessionMatch = findDevSession(sessionId);
      if (devSessionMatch) {
        return {
          hasContent: false,
          content: null,
          currentVersion: null,
          versions: [],
          isStale: false,
          session: devSessionMatch.session,
          subject: devSessionMatch.subject,
          curriculumApproved: devSessionMatch.curriculumApproved,
        };
      }
    }
    throw err instanceof Error ? err : new Error('Session not found.');
  }
}

// ---------------------------------------------------------------------------
// 6. Mark Session Completed Action (Phase 4 Hook)
// ---------------------------------------------------------------------------

export async function markSessionCompletedAction(sessionId: string): Promise<{
  success: boolean;
  completedAt: Date;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, sessionId));

  if (!session) {
    throw new Error('Session not found.');
  }

  const [curriculumVersion] = await db
    .select()
    .from(curriculumVersions)
    .where(eq(curriculumVersions.id, session.curriculumVersionId));

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, curriculumVersion.curriculumId));

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, curriculum.subjectId));

  assertTenant(user, subject.instituteId);

  const now = new Date();

  await db
    .update(sessionContents)
    .set({
      isCompleted: true,
      completedAt: now,
      completedBy: user.id,
      updatedAt: now,
    })
    .where(eq(sessionContents.curriculumSessionId, sessionId));

  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'COMPLETE',
    entityType: 'SESSION_CONTENT',
    entityId: sessionId,
    payloadAfter: {
      completedAt: now.toISOString(),
      completedBy: user.id,
    },
  });

  return {
    success: true,
    completedAt: now,
  };
}
