'use server';

import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import {
  sessionCompletions,
  participantNotes,
  participantNoteVersions,
  type ParticipantNote,
  type ParticipantNoteVersion,
} from '../db/schema/participant_notes';
import {
  sessionContents,
  sessionContentVersions,
} from '../db/schema/session_contents';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
} from '../session-content/types';
import {
  curricula,
  curriculumVersions,
  curriculumSessions,
  curriculumTopics,
  curriculumLearningOutcomes,
} from '../db/schema/curricula';
import { subjects, type Subject } from '../db/schema/subjects';
import { institutes } from '../db/schema/institutes';
import { assertAuthenticatedUser, assertRole, assertTenant } from '../auth/session';
import { recordAuditLog } from '../audit';
import { logger } from '../logger';
import { aiClient } from '../ai/client';
import { participantNotesPrompt } from '../ai/prompts/participant-notes';
import {
  ParticipantNotesTree,
  theoryParticipantNotesSchema,
  practicalParticipantNotesSchema,
  participantNotesContentSchema,
} from '../participant-notes/types';
import { validateParticipantNotesDeterministically } from '../participant-notes/deterministic-validator';
import {
  validateParticipantNotesQuality,
  evaluateNotesApprovalReadiness,
} from '../participant-notes/quality-validator';
import {
  packageParticipantNotesDocument,
  generateParticipantNotesMarkdown,
  generateParticipantNotesHtml,
} from '../participant-notes/document-packager';
import {
  calculateNextNotesDraftVersion,
  calculateApprovedNotesVersion,
  checkParticipantNotesFreshness,
  NotesConcurrencyConflictError,
  NotesImmutabilityViolationError,
  validateNotesStateTransition,
} from '../participant-notes/versioning';
import {
  triggerPostCompletionWorkflow,
  triggerPostNotesFinalizedWorkflow,
} from '../participant-notes/handoff-hooks';

// ---------------------------------------------------------------------------
// 1. Session Completion Action (Idempotent Milestone)
// ---------------------------------------------------------------------------

export async function completeSessionAction(sessionId: string): Promise<{
  success: boolean;
  alreadyCompleted: boolean;
  completion: any;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, sessionId));

  if (!session) {
    throw new Error('Curriculum session not found.');
  }

  const [curriculumVersion] = await db
    .select()
    .from(curriculumVersions)
    .where(eq(curriculumVersions.id, session.curriculumVersionId));

  if (!curriculumVersion) {
    throw new Error('Curriculum version not found.');
  }

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, curriculumVersion.curriculumId));

  if (!curriculum || curriculum.status !== 'APPROVED') {
    throw new Error('Session must belong to an approved curriculum.');
  }

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, curriculum.subjectId));

  if (!subject) {
    throw new Error('Subject not found.');
  }

  assertTenant(user, subject.instituteId);

  // Verify Session Content Exists and is Finalized
  const [contentMaster] = await db
    .select()
    .from(sessionContents)
    .where(eq(sessionContents.curriculumSessionId, sessionId));

  if (!contentMaster || !contentMaster.finalizedVersionId) {
    throw new Error(
      'Cannot complete session: Session instructional content must be finalized first.'
    );
  }

  const [finalizedContentVersion] = await db
    .select()
    .from(sessionContentVersions)
    .where(eq(sessionContentVersions.id, contentMaster.finalizedVersionId));

  if (!finalizedContentVersion || !finalizedContentVersion.isAuthoritative) {
    throw new Error(
      'Cannot complete session: Finalized session content version is not authoritative.'
    );
  }

  // Idempotency Check: check if already completed
  const [existingCompletion] = await db
    .select()
    .from(sessionCompletions)
    .where(eq(sessionCompletions.curriculumSessionId, sessionId));

  if (existingCompletion) {
    logger.info('Idempotent session completion requested; already completed', {
      sessionId,
      completionId: existingCompletion.id,
    });
    return {
      success: true,
      alreadyCompleted: true,
      completion: existingCompletion,
    };
  }

  // Record Completion
  const now = new Date();
  const [newCompletion] = await db
    .insert(sessionCompletions)
    .values({
      instituteId: subject.instituteId,
      subjectId: subject.id,
      curriculumSessionId: sessionId,
      curriculumVersionId: curriculumVersion.id,
      finalizedSessionContentVersionId: finalizedContentVersion.id,
      completedBy: user.id,
      completedAt: now,
      metadata: {
        sessionNumber: session.sessionNumber,
        sessionTitle: session.title,
        trackType: session.sessionType,
      },
    })
    .returning();

  // Update session_contents master
  await db
    .update(sessionContents)
    .set({
      isCompleted: true,
      completedAt: now,
      completedBy: user.id,
      updatedAt: now,
    })
    .where(eq(sessionContents.id, contentMaster.id));

  // Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'SESSION_COMPLETED',
    entityType: 'SESSION_COMPLETION',
    entityId: newCompletion.id,
    payloadAfter: {
      sessionId,
      completedAt: now.toISOString(),
      completedBy: user.id,
      finalizedContentVersionId: finalizedContentVersion.id,
    },
  });

  // Future Handoff Hook
  await triggerPostCompletionWorkflow(newCompletion.id, sessionId, {
    subjectId: subject.id,
    instituteId: subject.instituteId,
  });

  return {
    success: true,
    alreadyCompleted: false,
    completion: newCompletion,
  };
}

// ---------------------------------------------------------------------------
// 2. Generate Participant Notes Action (AI Synthesis from Finalized Content)
// ---------------------------------------------------------------------------

export async function generateParticipantNotesAction(
  sessionId: string,
  options?: { forceRegenerate?: boolean }
): Promise<{
  success: boolean;
  note: ParticipantNote;
  version: ParticipantNoteVersion;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, sessionId));

  if (!session) {
    throw new Error('Curriculum session not found.');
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

  const [institute] = await db
    .select()
    .from(institutes)
    .where(eq(institutes.id, subject.instituteId));

  // Source-of-Truth Invariant: MUST have finalized session content
  const [contentMaster] = await db
    .select()
    .from(sessionContents)
    .where(eq(sessionContents.curriculumSessionId, sessionId));

  if (!contentMaster || !contentMaster.finalizedVersionId) {
    throw new Error(
      'Participant notes require an authoritative finalized session content version. Please finalize session content first.'
    );
  }

  const [finalizedContentVersion] = await db
    .select()
    .from(sessionContentVersions)
    .where(eq(sessionContentVersions.id, contentMaster.finalizedVersionId));

  if (!finalizedContentVersion) {
    throw new Error('Finalized session content version record missing.');
  }

  // Record Audit Log for request
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'PARTICIPANT_NOTES_GENERATION_REQUESTED',
    entityType: 'PARTICIPANT_NOTE',
    entityId: sessionId,
  });

  // Fetch LOs and Topics
  const loRecords = await db
    .select()
    .from(curriculumLearningOutcomes)
    .where(eq(curriculumLearningOutcomes.curriculumVersionId, curriculumVersion.id));
  const loDescriptions = loRecords.map((r) => r.description);

  const topicRecords = await db
    .select()
    .from(curriculumTopics)
    .where(eq(curriculumTopics.sessionId, sessionId));
  const topicTitles = topicRecords.map((t) => t.title);

  // Execute AI Notes Synthesis Prompt
  const promptInput = {
    subjectName: subject.name,
    subjectCode: subject.code,
    sessionNumber: session.sessionNumber,
    sessionTitle: session.title,
    sessionType: session.sessionType as 'THEORY' | 'PRACTICAL',
    learningObjectives: loDescriptions.length > 0 ? loDescriptions : ['Master core session concepts'],
    finalizedContent: finalizedContentVersion.structureSnapshot,
    practicalAssessmentType: subject.practicalAssessmentType,
  };

  const aiResult = await aiClient.executePrompt(participantNotesPrompt, promptInput);
  const notesTree = aiResult.data;

  // Deterministic Validation
  const deterministicResult = validateParticipantNotesDeterministically({
    notes: notesTree,
    expectedSessionNumber: session.sessionNumber,
    expectedSessionTitle: session.title,
    expectedTopics: topicTitles,
    expectedLearningObjectives: loDescriptions,
    practicalType: subject.practicalAssessmentType,
  });

  if (!deterministicResult.valid) {
    logger.error('Participant notes failed deterministic validation', {
      sessionId,
      errors: deterministicResult.errors,
    });
    throw new Error(
      `Participant notes validation failed: ${deterministicResult.errors.join('; ')}`
    );
  }

  // AI Quality Validation
  const qualityResult = await validateParticipantNotesQuality({
    subjectName: subject.name,
    sessionNumber: session.sessionNumber,
    sessionTitle: session.title,
    sessionType: session.sessionType as 'THEORY' | 'PRACTICAL',
    notes: notesTree,
    sourceTopics: topicTitles,
  });

  // Package Document Artifacts
  const packagedMarkdown = packageParticipantNotesDocument({
    notes: notesTree,
    subjectName: subject.name,
    subjectCode: subject.code,
    instituteName: institute?.name,
    versionNumber: '0.1',
    sourceContentVersionNumber: finalizedContentVersion.versionNumber,
    completedAt: contentMaster.completedAt,
    format: 'MARKDOWN',
  });

  // Find or Create Master Record
  let [noteMaster] = await db
    .select()
    .from(participantNotes)
    .where(eq(participantNotes.curriculumSessionId, sessionId));

  if (!noteMaster) {
    [noteMaster] = await db
      .insert(participantNotes)
      .values({
        instituteId: subject.instituteId,
        subjectId: subject.id,
        curriculumSessionId: sessionId,
        sessionType: session.sessionType,
        status: 'READY_FOR_REVIEW',
      })
      .returning();
  }

  // Insert Version 0.1
  const [newVersion] = await db
    .insert(participantNoteVersions)
    .values({
      participantNoteId: noteMaster.id,
      versionNumber: '0.1',
      versionMajor: 0,
      versionMinor: 1,
      status: 'READY_FOR_REVIEW',
      isAuthoritative: false,
      finalizedSessionContentVersionId: finalizedContentVersion.id,
      curriculumVersionId: curriculumVersion.id,
      contentSnapshot: notesTree,
      markdownContent: packagedMarkdown.content,
      documentMetadata: packagedMarkdown.metadata,
      checksum: packagedMarkdown.metadata.checksum,
      validationFindings: qualityResult.findings,
      qualityScore: qualityResult.qualityScore,
      aiModel: aiResult.model,
      promptId: participantNotesPrompt.id,
      promptVersion: participantNotesPrompt.version,
      generationDurationMs: aiResult.durationMs,
      createdBy: user.id,
    })
    .returning();

  // Update Master Record
  await db
    .update(participantNotes)
    .set({
      currentVersionId: newVersion.id,
      status: 'READY_FOR_REVIEW',
      updatedAt: new Date(),
    })
    .where(eq(participantNotes.id, noteMaster.id));

  // Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'PARTICIPANT_NOTES_GENERATED',
    entityType: 'PARTICIPANT_NOTE_VERSION',
    entityId: newVersion.id,
    payloadAfter: {
      versionNumber: '0.1',
      qualityScore: qualityResult.qualityScore,
      checksum: packagedMarkdown.metadata.checksum,
    },
  });

  return {
    success: true,
    note: noteMaster,
    version: newVersion,
  };
}

// ---------------------------------------------------------------------------
// 3. Update Participant Notes Draft Action (Faculty Edits)
// ---------------------------------------------------------------------------

export async function updateParticipantNotesDraftAction(
  noteId: string,
  clientVersionNumber: string,
  updatedContent: ParticipantNotesTree
): Promise<{
  success: boolean;
  version: ParticipantNoteVersion;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [noteMaster] = await db
    .select()
    .from(participantNotes)
    .where(eq(participantNotes.id, noteId));

  if (!noteMaster) {
    throw new Error('Participant notes record not found.');
  }

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, noteMaster.subjectId));

  assertTenant(user, subject.instituteId);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, noteMaster.curriculumSessionId));

  const [institute] = await db
    .select()
    .from(institutes)
    .where(eq(institutes.id, subject.instituteId));

  // Fetch Current Version
  const [currentVersion] = await db
    .select()
    .from(participantNoteVersions)
    .where(eq(participantNoteVersions.id, noteMaster.currentVersionId!));

  if (!currentVersion) {
    throw new Error('Current participant notes version not found.');
  }

  // Immutability Check
  if (currentVersion.status === 'FINALIZED' || currentVersion.isAuthoritative) {
    throw new NotesImmutabilityViolationError(currentVersion.versionNumber);
  }

  // Concurrency Check
  if (currentVersion.versionNumber !== clientVersionNumber) {
    throw new NotesConcurrencyConflictError(
      clientVersionNumber,
      currentVersion.versionNumber
    );
  }

  // Deterministic Validation of Edits
  const deterministicResult = validateParticipantNotesDeterministically({
    notes: updatedContent,
    expectedSessionNumber: session.sessionNumber,
    expectedSessionTitle: session.title,
    expectedTopics: [],
    expectedLearningObjectives: updatedContent.learningObjectives,
  });

  if (!deterministicResult.valid) {
    throw new Error(
      `Updated notes failed validation: ${deterministicResult.errors.join('; ')}`
    );
  }

  // Calculate Next Draft Version (e.g. 0.2)
  const nextDraft = calculateNextNotesDraftVersion(
    currentVersion.versionMajor,
    currentVersion.versionMinor
  );

  // Package Document
  const packagedMarkdown = packageParticipantNotesDocument({
    notes: updatedContent,
    subjectName: subject.name,
    subjectCode: subject.code,
    instituteName: institute?.name,
    versionNumber: nextDraft.versionNumber,
    sourceContentVersionNumber: currentVersion.finalizedSessionContentVersionId,
    format: 'MARKDOWN',
  });

  // Insert New Draft Version
  const [newVersion] = await db
    .insert(participantNoteVersions)
    .values({
      participantNoteId: noteMaster.id,
      versionNumber: nextDraft.versionNumber,
      versionMajor: nextDraft.major,
      versionMinor: nextDraft.minor,
      status: 'READY_FOR_REVIEW',
      isAuthoritative: false,
      finalizedSessionContentVersionId: currentVersion.finalizedSessionContentVersionId,
      curriculumVersionId: currentVersion.curriculumVersionId,
      contentSnapshot: updatedContent,
      markdownContent: packagedMarkdown.content,
      documentMetadata: packagedMarkdown.metadata,
      checksum: packagedMarkdown.metadata.checksum,
      validationFindings: currentVersion.validationFindings,
      qualityScore: currentVersion.qualityScore,
      createdBy: user.id,
    })
    .returning();

  // Update Master Record
  await db
    .update(participantNotes)
    .set({
      currentVersionId: newVersion.id,
      status: 'READY_FOR_REVIEW',
      updatedAt: new Date(),
    })
    .where(eq(participantNotes.id, noteMaster.id));

  // Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'PARTICIPANT_NOTES_EDITED',
    entityType: 'PARTICIPANT_NOTE_VERSION',
    entityId: newVersion.id,
    payloadAfter: {
      versionNumber: nextDraft.versionNumber,
      checksum: packagedMarkdown.metadata.checksum,
    },
  });

  return {
    success: true,
    version: newVersion,
  };
}

// ---------------------------------------------------------------------------
// 4. Finalize Participant Notes Action (Approval & Freezing)
// ---------------------------------------------------------------------------

export async function finalizeParticipantNotesAction(
  noteId: string,
  versionId: string
): Promise<{
  success: boolean;
  version: ParticipantNoteVersion;
}> {
  const user = await assertAuthenticatedUser();
  assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);

  const [noteMaster] = await db
    .select()
    .from(participantNotes)
    .where(eq(participantNotes.id, noteId));

  if (!noteMaster) {
    throw new Error('Participant notes record not found.');
  }

  const [subject] = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, noteMaster.subjectId));

  assertTenant(user, subject.instituteId);

  const [session] = await db
    .select()
    .from(curriculumSessions)
    .where(eq(curriculumSessions.id, noteMaster.curriculumSessionId));

  const [institute] = await db
    .select()
    .from(institutes)
    .where(eq(institutes.id, subject.instituteId));

  const [targetVersion] = await db
    .select()
    .from(participantNoteVersions)
    .where(eq(participantNoteVersions.id, versionId));

  if (!targetVersion) {
    throw new Error('Target participant notes version not found.');
  }

  // Verify Validation Gates
  const parsedContent = targetVersion.contentSnapshot as ParticipantNotesTree;
  const deterministicResult = validateParticipantNotesDeterministically({
    notes: parsedContent,
    expectedSessionNumber: session.sessionNumber,
    expectedSessionTitle: session.title,
    expectedTopics: [],
    expectedLearningObjectives: parsedContent.learningObjectives,
  });

  const qualityFindings = (targetVersion.validationFindings || []) as any[];
  const readiness = evaluateNotesApprovalReadiness(deterministicResult, qualityFindings);

  if (!readiness.canFinalize) {
    throw new Error(
      `Cannot finalize participant notes. Blocking errors: ${readiness.blockingReasons.join(
        '; '
      )}`
    );
  }

  // Calculate Approved Version (1.0)
  const approvedVer = calculateApprovedNotesVersion(targetVersion.versionMajor);
  const now = new Date();

  // Re-package Document for 1.0
  const packagedMarkdown = packageParticipantNotesDocument({
    notes: parsedContent,
    subjectName: subject.name,
    subjectCode: subject.code,
    instituteName: institute?.name,
    versionNumber: approvedVer.versionNumber,
    sourceContentVersionNumber: targetVersion.finalizedSessionContentVersionId,
    format: 'MARKDOWN',
  });

  // Lock and Finalize Version
  const [finalizedVer] = await db
    .update(participantNoteVersions)
    .set({
      versionNumber: approvedVer.versionNumber,
      versionMajor: approvedVer.major,
      versionMinor: approvedVer.minor,
      status: 'FINALIZED',
      isAuthoritative: true,
      markdownContent: packagedMarkdown.content,
      documentMetadata: packagedMarkdown.metadata,
      checksum: packagedMarkdown.metadata.checksum,
      finalizedBy: user.id,
      finalizedAt: now,
      lockedAt: now,
      updatedAt: now,
    })
    .where(eq(participantNoteVersions.id, targetVersion.id))
    .returning();

  // Update Master Record
  await db
    .update(participantNotes)
    .set({
      currentVersionId: finalizedVer.id,
      finalizedVersionId: finalizedVer.id,
      status: 'FINALIZED',
      updatedAt: now,
    })
    .where(eq(participantNotes.id, noteMaster.id));

  // Audit Log
  await recordAuditLog({
    instituteId: subject.instituteId,
    actorId: user.id,
    action: 'PARTICIPANT_NOTES_FINALIZED',
    entityType: 'PARTICIPANT_NOTE_VERSION',
    entityId: finalizedVer.id,
    payloadAfter: {
      versionNumber: approvedVer.versionNumber,
      checksum: packagedMarkdown.metadata.checksum,
      finalizedAt: now.toISOString(),
    },
  });

  // Decoupled Future Handoff Hook
  await triggerPostNotesFinalizedWorkflow(finalizedVer.id, session.id, {
    subjectId: subject.id,
    instituteId: subject.instituteId,
  });

  return {
    success: true,
    version: finalizedVer,
  };
}

// ---------------------------------------------------------------------------
// 5. Get Participant Notes Action
// ---------------------------------------------------------------------------

export async function getParticipantNotesAction(sessionId: string): Promise<{
  hasNotes: boolean;
  notes?: ParticipantNote;
  currentVersion?: ParticipantNoteVersion;
  finalizedVersion?: ParticipantNoteVersion;
  versions: ParticipantNoteVersion[];
  isStale: boolean;
  staleReason?: string;
  session: any;
  subject: Subject;
  canGenerate: boolean;
  sessionCompleted: boolean;
  completion?: any;
}> {
  const user = await assertAuthenticatedUser();

  try {
    const [session] = await db
      .select()
      .from(curriculumSessions)
      .where(eq(curriculumSessions.id, sessionId));

    if (!session) {
      throw new Error('Curriculum session not found.');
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

    // Check if session content is finalized (prerequisite for notes)
    const [contentMaster] = await db
      .select()
      .from(sessionContents)
      .where(eq(sessionContents.curriculumSessionId, sessionId));

    const canGenerate = Boolean(
      contentMaster?.finalizedVersionId && curriculum.status === 'APPROVED'
    );

    // Check session completion
    const [completion] = await db
      .select()
      .from(sessionCompletions)
      .where(eq(sessionCompletions.curriculumSessionId, sessionId));

    // Retrieve Notes Master Record
    const [notesRecord] = await db
      .select()
      .from(participantNotes)
      .where(eq(participantNotes.curriculumSessionId, sessionId));

    if (!notesRecord) {
      return {
        hasNotes: false,
        session,
        subject,
        canGenerate,
        sessionCompleted: Boolean(completion),
        completion,
        versions: [],
        isStale: false,
      };
    }

    // Retrieve Version History
    const versionsList = await db
      .select()
      .from(participantNoteVersions)
      .where(eq(participantNoteVersions.participantNoteId, notesRecord.id))
      .orderBy(desc(participantNoteVersions.createdAt));

    const currentVersion =
      versionsList.find((v) => v.id === notesRecord.currentVersionId) ||
      versionsList[0] ||
      undefined;

    const finalizedVersion =
      versionsList.find((v) => v.id === notesRecord.finalizedVersionId) ||
      undefined;

    // Evaluate Staleness
    let isStale = false;
    let staleReason: string | undefined;

    if (currentVersion && contentMaster?.finalizedVersionId) {
      const freshness = checkParticipantNotesFreshness(
        currentVersion,
        {
          id: contentMaster.finalizedVersionId,
          isAuthoritative: true,
        }
      );
      isStale = freshness.isStale;
      staleReason = freshness.staleReason;
    }

    return {
      hasNotes: true,
      notes: notesRecord,
      currentVersion,
      finalizedVersion,
      versions: versionsList,
      isStale,
      staleReason,
      session,
      subject,
      canGenerate,
      sessionCompleted: Boolean(completion),
      completion,
    };
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const { getDevParticipantNotes, getDevSubject } = await import('../dev/demo-store');
      const devNotes = getDevParticipantNotes(sessionId);
      if (devNotes) {
        const { demoCurriculumSessions, DEMO_IDS } = await import('../dev/demo-data');
        const session = demoCurriculumSessions.find((s) => s.id === sessionId);
        const subject = getDevSubject(DEMO_IDS.SUBJECT_DBMS) as Subject;
        return {
          hasNotes: true,
          notes: devNotes.participantNote,
          currentVersion: devNotes.currentVersion,
          finalizedVersion: devNotes.finalizedVersion,
          versions: devNotes.versions,
          isStale: false,
          session,
          subject,
          canGenerate: true,
          sessionCompleted: true,
          completion: devNotes.completion,
        } as any;
      }
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 6. Get Packaged Document Action (Printable HTML / Markdown)
// ---------------------------------------------------------------------------

export async function getPackagedDocumentAction(
  versionId: string,
  format: 'html' | 'markdown'
): Promise<{
  content: string;
  mimeType: string;
  fileName: string;
  checksum?: string | null;
}> {
  const user = await assertAuthenticatedUser();

  try {
    const [version] = await db
      .select()
      .from(participantNoteVersions)
      .where(eq(participantNoteVersions.id, versionId));

    if (!version) {
      throw new Error('Participant note version not found.');
    }

    const [note] = await db
      .select()
      .from(participantNotes)
      .where(eq(participantNotes.id, version.participantNoteId));

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, note.subjectId));

    assertTenant(user, subject.instituteId);

    const [session] = await db
      .select()
      .from(curriculumSessions)
      .where(eq(curriculumSessions.id, note.curriculumSessionId));

    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, subject.instituteId));

    const sanitizedSubject = subject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const fileName = `${sanitizedSubject}_session_${session.sessionNumber}_notes_v${version.versionNumber}.${
      format === 'html' ? 'html' : 'md'
    }`;

    if (format === 'html') {
      const htmlContent = generateParticipantNotesHtml({
        notes: version.contentSnapshot as ParticipantNotesTree,
        subjectName: subject.name,
        subjectCode: subject.code,
        instituteName: institute?.name,
        versionNumber: version.versionNumber,
        sourceContentVersionNumber: version.finalizedSessionContentVersionId,
      });
      return {
        content: htmlContent,
        mimeType: 'text/html',
        fileName,
        checksum: version.checksum,
      };
    } else {
      return {
        content: version.markdownContent,
        mimeType: 'text/markdown',
        fileName,
        checksum: version.checksum,
      };
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const { DEMO_IDS, demoParticipantNotesMarkdown, demoParticipantNotesHtml, demoParticipantNotesChecksum } =
        await import('../dev/demo-data');
      if (versionId === DEMO_IDS.PARTICIPANT_NOTE_VERSION_DBMS_1) {
        const isHtml = format === 'html';
        return {
          content: isHtml ? demoParticipantNotesHtml : demoParticipantNotesMarkdown,
          mimeType: isHtml ? 'text/html' : 'text/markdown',
          fileName: `database_management_systems_session_1_notes_v1.0.${isHtml ? 'html' : 'md'}`,
          checksum: demoParticipantNotesChecksum,
        };
      }
    }
    throw err;
  }
}
