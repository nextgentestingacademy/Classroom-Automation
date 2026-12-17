import { eq } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../db/schema';
import {
  theoryContentSections,
  practicalActivities,
  programmingProblems,
  type SessionContentStatus,
} from '../db/schema';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
} from './types';
import { logger } from '../logger';

export class InvalidContentStateTransitionError extends Error {
  constructor(from: SessionContentStatus, to: SessionContentStatus) {
    super(`Invalid session content state transition from [${from}] to [${to}]`);
    this.name = 'InvalidContentStateTransitionError';
  }
}

export class ContentImmutabilityViolationError extends Error {
  constructor(versionNumber: string) {
    super(
      `Session content version ${versionNumber} is finalized and immutable. In-place modification is forbidden.`
    );
    this.name = 'ContentImmutabilityViolationError';
  }
}

export class ContentConcurrencyConflictError extends Error {
  constructor(expected: string, actual: string) {
    super(
      `Concurrency conflict: Attempted to update version [${expected}], but current version is [${actual}].`
    );
    this.name = 'ContentConcurrencyConflictError';
  }
}

// ---------------------------------------------------------------------------
// State Machine Transitions
// ---------------------------------------------------------------------------

const ALLOWED_CONTENT_TRANSITIONS: Record<SessionContentStatus, SessionContentStatus[]> = {
  DRAFT: ['GENERATING', 'VALIDATING', 'READY_FOR_REVIEW', 'ARCHIVED'],
  GENERATING: ['VALIDATING', 'DRAFT', 'ARCHIVED'],
  VALIDATING: ['READY_FOR_REVIEW', 'DRAFT', 'ARCHIVED'],
  READY_FOR_REVIEW: ['DRAFT', 'FINALIZED', 'ARCHIVED'],
  FINALIZED: ['ARCHIVED'],
  ARCHIVED: [],
};

export function validateContentStateTransition(
  current: SessionContentStatus,
  target: SessionContentStatus
): void {
  if (current === target) return;
  const allowed = ALLOWED_CONTENT_TRANSITIONS[current] || [];
  if (!allowed.includes(target)) {
    throw new InvalidContentStateTransitionError(current, target);
  }
}

// ---------------------------------------------------------------------------
// Version Number Progression
// ---------------------------------------------------------------------------

export function calculateNextContentDraftVersion(
  currentMajor: number,
  currentMinor: number
): string {
  return `${currentMajor}.${currentMinor + 1}`;
}

export function calculateFinalizedContentVersion(currentMajor: number): string {
  return `${currentMajor + 1}.0`;
}

// ---------------------------------------------------------------------------
// Materialization of Relational Hierarchy
// ---------------------------------------------------------------------------

export async function materializeSessionContentHierarchy(
  db: PostgresJsDatabase<typeof schema>,
  versionId: string,
  content: SessionContentTree
): Promise<void> {
  // 1. Purge any existing children for this version
  await db
    .delete(theoryContentSections)
    .where(eq(theoryContentSections.sessionContentVersionId, versionId));
  await db
    .delete(practicalActivities)
    .where(eq(practicalActivities.sessionContentVersionId, versionId));

  // 2. Materialize Theory Sections
  if (content.sessionType === 'THEORY') {
    const theory = content as TheorySessionContentTree;
    for (const sec of theory.sections) {
      await db.insert(theoryContentSections).values({
        sessionContentVersionId: versionId,
        sectionNumber: sec.sectionNumber,
        sectionType: sec.sectionType,
        title: sec.title,
        estimatedMinutes: sec.estimatedMinutes,
        spokenScript: sec.spokenScript,
        instructorPrompts: sec.instructorPrompts || [],
        expectedResponses: sec.expectedResponses || [],
        misconceptions: sec.misconceptions || [],
        boardWork: sec.boardWork,
        sequenceOrder: sec.sequenceOrder,
      });
    }
  } else if (content.sessionType === 'PRACTICAL') {
    // 3. Materialize Practical Activities & Problems
    const practical = content as PracticalSessionContentTree;
    for (const act of practical.activities) {
      const [insertedAct] = await db
        .insert(practicalActivities)
        .values({
          sessionContentVersionId: versionId,
          activityNumber: act.activityNumber,
          activityType: act.activityType,
          title: act.title,
          objective: act.objective,
          estimatedMinutes: act.estimatedMinutes,
          sequenceOrder: act.sequenceOrder,
          toolName: act.toolName,
          toolVersion: act.toolVersion,
          setupInstructions: act.setupInstructions,
          stepByStepProcedure: act.stepByStepProcedure || [],
          expectedResults: act.expectedResults,
          troubleshootingGuide: act.troubleshootingGuide || [],
          validationChecklist: act.validationChecklist || [],
          completionCriteria: act.completionCriteria,
          instructorNotes: act.instructorNotes,
        })
        .returning();

      if (act.problems && act.problems.length > 0) {
        for (const prob of act.problems) {
          await db.insert(programmingProblems).values({
            practicalActivityId: insertedAct.id,
            problemNumber: prob.problemNumber,
            difficulty: prob.difficulty,
            title: prob.title,
            problemStatement: prob.problemStatement,
            learningObjective: prob.learningObjective,
            inputSpecification: prob.inputSpecification,
            expectedOutput: prob.expectedOutput,
            constraints: prob.constraints,
            instructorApproach: prob.instructorApproach,
            code: prob.code,
            lineByLineWalkthrough: prob.lineByLineWalkthrough || [],
            commonErrors: prob.commonErrors || [],
            debuggingGuidance: prob.debuggingGuidance,
            challengeExtension: prob.challengeExtension,
            instructorNotes: prob.instructorNotes,
          });
        }
      }
    }
  }

  logger.info('Materialized session content hierarchy to relational tables', {
    versionId,
    sessionType: content.sessionType,
  });
}

// ---------------------------------------------------------------------------
// Curriculum Change Detection
// ---------------------------------------------------------------------------

export function detectCurriculumChange(
  contentCurriculumVersionId: string,
  latestApprovedCurriculumVersionId: string
): {
  isStale: boolean;
  reason?: string;
} {
  if (contentCurriculumVersionId !== latestApprovedCurriculumVersionId) {
    return {
      isStale: true,
      reason: 'Underlying course curriculum was updated and approved to a new version after this session content was generated.',
    };
  }
  return { isStale: false };
}
