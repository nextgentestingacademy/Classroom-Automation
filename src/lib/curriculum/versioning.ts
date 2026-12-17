import { eq, and } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../db/schema';
import {
  curricula,
  curriculumVersions,
  curriculumModules,
  curriculumUnits,
  curriculumSessions,
  curriculumTopics,
  curriculumLearningOutcomes,
  type CurriculumStatus,
} from '../db/schema';
import type { StructuredCurriculumTree, ValidationSummary } from './types';
import { logger } from '../logger';

export class InvalidStateTransitionError extends Error {
  constructor(from: CurriculumStatus, to: CurriculumStatus) {
    super(`Invalid curriculum state transition from [${from}] to [${to}]`);
    this.name = 'InvalidStateTransitionError';
  }
}

export class ImmutabilityViolationError extends Error {
  constructor(versionNumber: string) {
    super(
      `Curriculum version ${versionNumber} is approved and immutable. Modifying an approved version in place is forbidden.`
    );
    this.name = 'ImmutabilityViolationError';
  }
}

export class ConcurrencyConflictError extends Error {
  constructor(expected: string, actual: string) {
    super(
      `Concurrency conflict: Attempted to operate on version [${expected}], but current version is [${actual}].`
    );
    this.name = 'ConcurrencyConflictError';
  }
}

// ---------------------------------------------------------------------------
// State Machine Rules
// ---------------------------------------------------------------------------

const ALLOWED_TRANSITIONS: Record<CurriculumStatus, CurriculumStatus[]> = {
  DRAFT: ['GENERATING', 'VALIDATING', 'READY_FOR_REVIEW', 'ARCHIVED'],
  GENERATING: ['VALIDATING', 'DRAFT', 'ARCHIVED'],
  VALIDATING: ['READY_FOR_REVIEW', 'DRAFT', 'ARCHIVED'],
  READY_FOR_REVIEW: ['DRAFT', 'APPROVED', 'ARCHIVED'],
  APPROVED: ['ARCHIVED'],
  ARCHIVED: [],
};

export function validateStateTransition(
  currentStatus: CurriculumStatus,
  targetStatus: CurriculumStatus
): void {
  if (currentStatus === targetStatus) return;

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw new InvalidStateTransitionError(currentStatus, targetStatus);
  }
}

// ---------------------------------------------------------------------------
// Version Number Progression
// ---------------------------------------------------------------------------

export function calculateNextDraftVersion(currentMajor: number, currentMinor: number): string {
  return `${currentMajor}.${currentMinor + 1}`;
}

export function calculateApprovedVersion(currentMajor: number): string {
  return `${currentMajor + 1}.0`;
}

// ---------------------------------------------------------------------------
// Materialization of Relational Hierarchy
// ---------------------------------------------------------------------------

/**
 * Materializes a full structured curriculum tree into normalized PostgreSQL tables:
 * modules, units, sessions, topics, learning outcomes.
 */
export async function materializeCurriculumHierarchy(
  db: PostgresJsDatabase<typeof schema>,
  versionId: string,
  tree: StructuredCurriculumTree
): Promise<void> {
  // Purge any existing children for this version if re-materializing
  await db
    .delete(curriculumModules)
    .where(eq(curriculumModules.curriculumVersionId, versionId));
  await db
    .delete(curriculumLearningOutcomes)
    .where(eq(curriculumLearningOutcomes.curriculumVersionId, versionId));

  // 1. Insert Course Learning Outcomes
  if (tree.courseLearningOutcomes && tree.courseLearningOutcomes.length > 0) {
    for (let i = 0; i < tree.courseLearningOutcomes.length; i++) {
      const lo = tree.courseLearningOutcomes[i];
      await db.insert(curriculumLearningOutcomes).values({
        curriculumVersionId: versionId,
        outcomeCode: lo.outcomeCode,
        description: lo.description,
        bloomLevel: lo.bloomLevel || 'UNDERSTAND',
        sequenceOrder: i + 1,
      });
    }
  }

  // 2. Insert Modules, Sessions, Topics
  for (const mod of tree.modules) {
    const [insertedMod] = await db
      .insert(curriculumModules)
      .values({
        curriculumVersionId: versionId,
        moduleNumber: mod.moduleNumber,
        title: mod.title,
        description: mod.description,
        estimatedHours: String(mod.estimatedHours),
        sequenceOrder: mod.sequenceOrder,
      })
      .returning();

    // Insert Default Unit for module
    const [insertedUnit] = await db
      .insert(curriculumUnits)
      .values({
        moduleId: insertedMod.id,
        unitNumber: 1,
        title: `${mod.title} Core Unit`,
        sequenceOrder: 1,
      })
      .returning();

    for (const session of mod.sessions) {
      const [insertedSession] = await db
        .insert(curriculumSessions)
        .values({
          curriculumVersionId: versionId,
          moduleId: insertedMod.id,
          unitId: insertedUnit.id,
          sessionNumber: session.sessionNumber,
          title: session.title,
          sessionType: session.sessionType || tree.trackType,
          durationHours: String(session.durationHours),
          sequenceOrder: session.sequenceOrder,
          prerequisites: session.prerequisites || [],
          pedagogicalNotes: session.pedagogicalNotes,
          sourceReference: session.sourceReference,
        })
        .returning();

      // Insert Topics
      if (session.topics && session.topics.length > 0) {
        for (const topic of session.topics) {
          await db.insert(curriculumTopics).values({
            sessionId: insertedSession.id,
            unitId: insertedUnit.id,
            topicNumber: topic.topicNumber,
            title: topic.title,
            description: topic.description,
            sequenceOrder: topic.sequenceOrder,
            subtopics: topic.subtopics || [],
          });
        }
      }

      // Insert Session-level Learning Objectives
      if (session.learningObjectives && session.learningObjectives.length > 0) {
        for (let loIdx = 0; loIdx < session.learningObjectives.length; loIdx++) {
          await db.insert(curriculumLearningOutcomes).values({
            curriculumVersionId: versionId,
            sessionId: insertedSession.id,
            outcomeCode: `LO-${session.sessionNumber}.${loIdx + 1}`,
            description: session.learningObjectives[loIdx],
            sequenceOrder: loIdx + 1,
          });
        }
      }
    }
  }

  logger.info('Materialized curriculum hierarchy to relational tables', {
    versionId,
    modulesCount: tree.modules.length,
    sessionsCount: tree.totalSessions,
  });
}
