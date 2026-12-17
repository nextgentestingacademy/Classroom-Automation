import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  boolean,
  integer,
  text,
  timestamp,
  jsonb,
  unique,
  index,
} from 'drizzle-orm/pg-core';
import { institutes } from './institutes';
import { subjects } from './subjects';
import { users } from './users';
import { curriculumModuleTypeEnum } from './subject_documents';
import { curriculumVersions, curriculumSessions } from './curricula';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const sessionContentStatusEnum = pgEnum('session_content_status', [
  'DRAFT',
  'GENERATING',
  'VALIDATING',
  'READY_FOR_REVIEW',
  'FINALIZED',
  'ARCHIVED',
]);

export type SessionContentStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'VALIDATING'
  | 'READY_FOR_REVIEW'
  | 'FINALIZED'
  | 'ARCHIVED';

export const contentReviewStatusEnum = pgEnum('content_review_status', [
  'UP_TO_DATE',
  'CONTENT_REVIEW_REQUIRED',
]);

export type ContentReviewStatus = 'UP_TO_DATE' | 'CONTENT_REVIEW_REQUIRED';

export const sessionSectionTypeEnum = pgEnum('session_section_type', [
  'OPENING',
  'LEARNING_OUTCOMES',
  'TOPIC_INTRO',
  'CONCEPT_EXPLANATION',
  'EXAMPLE',
  'INTERACTION_QA',
  'CLARIFICATION_MISCONCEPTION',
  'PRACTICAL_DEMO',
  'ACTIVITY',
  'RECAP',
  'KNOWLEDGE_CHECK',
  'SUMMARY',
  'CLOSING',
]);

export type SessionSectionType =
  | 'OPENING'
  | 'LEARNING_OUTCOMES'
  | 'TOPIC_INTRO'
  | 'CONCEPT_EXPLANATION'
  | 'EXAMPLE'
  | 'INTERACTION_QA'
  | 'CLARIFICATION_MISCONCEPTION'
  | 'PRACTICAL_DEMO'
  | 'ACTIVITY'
  | 'RECAP'
  | 'KNOWLEDGE_CHECK'
  | 'SUMMARY'
  | 'CLOSING';

export const practicalActivityTypeEnum = pgEnum('practical_activity_type', [
  'PROGRAMMING',
  'TOOL_NON_PROGRAMMING',
]);

export type PracticalActivityType = 'PROGRAMMING' | 'TOOL_NON_PROGRAMMING';

export const problemDifficultyEnum = pgEnum('problem_difficulty', [
  'VERY_EASY',
  'EASY',
  'MEDIUM',
  'HARD',
]);

export type ProblemDifficulty = 'VERY_EASY' | 'EASY' | 'MEDIUM' | 'HARD';

// ---------------------------------------------------------------------------
// 1. Session Contents (Master Record per Curriculum Session)
// ---------------------------------------------------------------------------

export const sessionContents = pgTable(
  'session_contents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instituteId: uuid('institute_id')
      .notNull()
      .references(() => institutes.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    curriculumSessionId: uuid('curriculum_session_id')
      .notNull()
      .references(() => curriculumSessions.id, { onDelete: 'cascade' }),
    sessionType: curriculumModuleTypeEnum('session_type').notNull().default('THEORY'),
    status: sessionContentStatusEnum('status').notNull().default('DRAFT'),
    currentVersionId: uuid('current_version_id'),
    finalizedVersionId: uuid('finalized_version_id'),

    // Minimum Phase 4 completion data model hook
    isCompleted: boolean('is_completed').notNull().default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    completedBy: uuid('completed_by').references(() => users.id, { onDelete: 'set null' }),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_session_content_session').on(table.curriculumSessionId),
    index('idx_session_contents_tenant_subject').on(table.instituteId, table.subjectId),
  ]
);

export type SessionContent = typeof sessionContents.$inferSelect;
export type NewSessionContent = typeof sessionContents.$inferInsert;

// ---------------------------------------------------------------------------
// 2. Session Content Versions (Immutable Snapshots & Version Control)
// ---------------------------------------------------------------------------

export const sessionContentVersions = pgTable(
  'session_content_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionContentId: uuid('session_content_id')
      .notNull()
      .references(() => sessionContents.id, { onDelete: 'cascade' }),
    versionNumber: varchar('version_number', { length: 20 }).notNull(), // '0.1', '0.2', '1.0'
    versionMajor: integer('version_major').notNull().default(0),
    versionMinor: integer('version_minor').notNull().default(1),
    status: sessionContentStatusEnum('status').notNull().default('DRAFT'),
    isAuthoritative: boolean('is_authoritative').notNull().default(false),

    // Linkage to Authoritative Curriculum Version for change detection
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'restrict' }),
    reviewStatus: contentReviewStatusEnum('review_status').notNull().default('UP_TO_DATE'),
    reviewReason: text('review_reason'),

    totalPlannedMinutes: integer('total_planned_minutes').notNull(),
    structureSnapshot: jsonb('structure_snapshot').notNull(), // Full typed JSON snapshot for instant presenter loading
    validationFindings: jsonb('validation_findings').default([]),
    qualityScore: integer('quality_score').default(100),

    // AI Metadata
    aiModel: varchar('ai_model', { length: 50 }),
    promptId: varchar('prompt_id', { length: 50 }),
    promptVersion: varchar('prompt_version', { length: 20 }),
    generationDurationMs: integer('generation_duration_ms'),

    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    finalizedBy: uuid('finalized_by').references(() => users.id, { onDelete: 'set null' }),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_session_content_version').on(table.sessionContentId, table.versionNumber),
    index('idx_session_content_versions_content').on(table.sessionContentId),
    index('idx_session_content_versions_curriculum').on(table.curriculumVersionId),
  ]
);

export type SessionContentVersion = typeof sessionContentVersions.$inferSelect;
export type NewSessionContentVersion = typeof sessionContentVersions.$inferInsert;

// ---------------------------------------------------------------------------
// 3. Theory Content Sections (Relational Breakdown for Presenter View)
// ---------------------------------------------------------------------------

export const theoryContentSections = pgTable(
  'theory_content_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionContentVersionId: uuid('session_content_version_id')
      .notNull()
      .references(() => sessionContentVersions.id, { onDelete: 'cascade' }),
    sectionNumber: integer('section_number').notNull(),
    sectionType: sessionSectionTypeEnum('section_type').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull(),
    spokenScript: text('spoken_script').notNull(), // Word-for-word read-aloud script
    instructorPrompts: jsonb('instructor_prompts').default([]), // Interactive questions to ask
    expectedResponses: jsonb('expected_responses').default([]), // Expected student answers
    misconceptions: jsonb('misconceptions').default([]), // Pitfalls and explanations
    boardWork: text('board_work'), // Board/diagram notes
    sequenceOrder: integer('sequence_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_theory_section_order').on(table.sessionContentVersionId, table.sequenceOrder),
    index('idx_theory_sections_version').on(table.sessionContentVersionId),
  ]
);

export type TheoryContentSection = typeof theoryContentSections.$inferSelect;
export type NewTheoryContentSection = typeof theoryContentSections.$inferInsert;

// ---------------------------------------------------------------------------
// 4. Practical Activities (Demonstrations & Labs)
// ---------------------------------------------------------------------------

export const practicalActivities = pgTable(
  'practical_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionContentVersionId: uuid('session_content_version_id')
      .notNull()
      .references(() => sessionContentVersions.id, { onDelete: 'cascade' }),
    activityNumber: integer('activity_number').notNull(),
    activityType: practicalActivityTypeEnum('activity_type').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    objective: text('objective').notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull(),
    sequenceOrder: integer('sequence_order').notNull(),

    // Non-Programming / Tool Specifics
    toolName: varchar('tool_name', { length: 100 }),
    toolVersion: varchar('tool_version', { length: 50 }),
    setupInstructions: text('setup_instructions'),
    stepByStepProcedure: jsonb('step_by_step_procedure').default([]), // Array of string steps
    expectedResults: text('expected_results'),
    troubleshootingGuide: jsonb('troubleshooting_guide').default([]), // Array of { problem: string, solution: string }
    validationChecklist: jsonb('validation_checklist').default([]), // Array of checklist strings
    completionCriteria: text('completion_criteria'),
    instructorNotes: text('instructor_notes'),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_practical_activity_order').on(table.sessionContentVersionId, table.sequenceOrder),
    index('idx_practical_activities_version').on(table.sessionContentVersionId),
  ]
);

export type PracticalActivity = typeof practicalActivities.$inferSelect;
export type NewPracticalActivity = typeof practicalActivities.$inferInsert;

// ---------------------------------------------------------------------------
// 5. Programming Problems (Code Demonstrations & Debugging)
// ---------------------------------------------------------------------------

export const programmingProblems = pgTable(
  'programming_problems',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practicalActivityId: uuid('practical_activity_id')
      .notNull()
      .references(() => practicalActivities.id, { onDelete: 'cascade' }),
    problemNumber: integer('problem_number').notNull(),
    difficulty: problemDifficultyEnum('difficulty').notNull().default('EASY'),
    title: varchar('title', { length: 255 }).notNull(),
    problemStatement: text('problem_statement').notNull(),
    learningObjective: text('learning_objective').notNull(),
    inputSpecification: text('input_specification'),
    expectedOutput: text('expected_output').notNull(),
    constraints: text('constraints'),
    instructorApproach: text('instructor_approach'),
    code: text('code').notNull(), // Complete, syntactically coherent source code
    lineByLineWalkthrough: jsonb('line_by_line_walkthrough').default([]), // Array of { lines: string, explanation: string }
    commonErrors: jsonb('common_errors').default([]), // Array of { mistake: string, explanation: string, fix: string }
    debuggingGuidance: text('debugging_guidance'),
    challengeExtension: text('challenge_extension'),
    instructorNotes: text('instructor_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_programming_problem_order').on(table.practicalActivityId, table.problemNumber),
    index('idx_programming_problems_activity').on(table.practicalActivityId),
  ]
);

export type ProgrammingProblem = typeof programmingProblems.$inferSelect;
export type NewProgrammingProblem = typeof programmingProblems.$inferInsert;
