import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  boolean,
  integer,
  numeric,
  text,
  timestamp,
  jsonb,
  unique,
  index,
} from 'drizzle-orm/pg-core';
import { institutes } from './institutes';
import { subjects } from './subjects';
import { users } from './users';
import { subjectDocuments, curriculumModuleTypeEnum } from './subject_documents';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const curriculumStatusEnum = pgEnum('curriculum_status', [
  'DRAFT',
  'GENERATING',
  'VALIDATING',
  'READY_FOR_REVIEW',
  'APPROVED',
  'ARCHIVED',
]);

export type CurriculumStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'VALIDATING'
  | 'READY_FOR_REVIEW'
  | 'APPROVED'
  | 'ARCHIVED';


export const curriculumScenarioEnum = pgEnum('curriculum_scenario', [
  'SCENARIO_A', // No curriculum -> Generative synthesis
  'SCENARIO_B', // Document exists, no session topics -> Transform extracted document
  'SCENARIO_C', // Session topics exist -> Normalize and enhance
]);

export const bloomLevelEnum = pgEnum('bloom_level', [
  'REMEMBER',
  'UNDERSTAND',
  'APPLY',
  'ANALYZE',
  'EVALUATE',
  'CREATE',
]);

// ---------------------------------------------------------------------------
// 1. Curricula (Master per Subject & Track)
// ---------------------------------------------------------------------------

export const curricula = pgTable(
  'curricula',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instituteId: uuid('institute_id')
      .notNull()
      .references(() => institutes.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    type: curriculumModuleTypeEnum('type').notNull().default('THEORY'),
    status: curriculumStatusEnum('status').notNull().default('DRAFT'),
    currentVersionId: uuid('current_version_id'),
    approvedVersionId: uuid('approved_version_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_curriculum_subject_type').on(table.subjectId, table.type),
    index('idx_curricula_tenant_subject').on(table.instituteId, table.subjectId),
  ]
);

export type Curriculum = typeof curricula.$inferSelect;
export type NewCurriculum = typeof curricula.$inferInsert;

// ---------------------------------------------------------------------------
// 2. Curriculum Versions (Immutable Audit Trail & Version Control)
// ---------------------------------------------------------------------------

export const curriculumVersions = pgTable(
  'curriculum_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    curriculumId: uuid('curriculum_id')
      .notNull()
      .references(() => curricula.id, { onDelete: 'cascade' }),
    versionNumber: varchar('version_number', { length: 20 }).notNull(), // '0.1', '1.0'
    versionMajor: integer('version_major').notNull().default(0),
    versionMinor: integer('version_minor').notNull().default(1),
    status: curriculumStatusEnum('status').notNull().default('DRAFT'),
    isAuthoritative: boolean('is_authoritative').notNull().default(false),

    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    totalSessions: integer('total_sessions').notNull(),
    totalHours: numeric('total_hours', { precision: 5, scale: 1 }).notNull(),

    generationScenario: curriculumScenarioEnum('generation_scenario')
      .notNull()
      .default('SCENARIO_A'),
    sourceDocumentId: uuid('source_document_id').references(
      () => subjectDocuments.id,
      { onDelete: 'set null' }
    ),

    // AI Metadata & Audit
    aiModel: varchar('ai_model', { length: 50 }),
    promptId: varchar('prompt_id', { length: 50 }),
    promptVersion: varchar('prompt_version', { length: 20 }),
    generationDurationMs: integer('generation_duration_ms'),

    // Snapshots & Findings
    structureSnapshot: jsonb('structure_snapshot').notNull().default({}),
    changeSummary: text('change_summary'),
    validationFindings: jsonb('validation_findings').notNull().default({
      errors: [],
      warnings: [],
      qualityFindings: [],
    }),

    // Auditing
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    approvedBy: uuid('approved_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    lockedAt: timestamp('locked_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_curriculum_version').on(table.curriculumId, table.versionNumber),
    index('idx_curriculum_versions_curriculum').on(table.curriculumId),
  ]
);

export type CurriculumVersion = typeof curriculumVersions.$inferSelect;
export type NewCurriculumVersion = typeof curriculumVersions.$inferInsert;

// ---------------------------------------------------------------------------
// 3. Curriculum Modules (Pedagogical Units)
// ---------------------------------------------------------------------------

export const curriculumModules = pgTable(
  'curriculum_modules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'cascade' }),
    moduleNumber: integer('module_number').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    estimatedHours: numeric('estimated_hours', { precision: 4, scale: 1 }).notNull(),
    sequenceOrder: integer('sequence_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_module_number_per_version').on(
      table.curriculumVersionId,
      table.moduleNumber
    ),
    index('idx_modules_version').on(table.curriculumVersionId),
  ]
);

export type CurriculumModule = typeof curriculumModules.$inferSelect;
export type NewCurriculumModule = typeof curriculumModules.$inferInsert;

// ---------------------------------------------------------------------------
// 4. Curriculum Units (Sub-Units within Modules)
// ---------------------------------------------------------------------------

export const curriculumUnits = pgTable(
  'curriculum_units',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => curriculumModules.id, { onDelete: 'cascade' }),
    unitNumber: integer('unit_number').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    sequenceOrder: integer('sequence_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_unit_number_per_module').on(table.moduleId, table.unitNumber),
    index('idx_units_module').on(table.moduleId),
  ]
);

export type CurriculumUnit = typeof curriculumUnits.$inferSelect;
export type NewCurriculumUnit = typeof curriculumUnits.$inferInsert;

// ---------------------------------------------------------------------------
// 5. Curriculum Sessions (Classroom Delivery Units)
// ---------------------------------------------------------------------------

export const curriculumSessions = pgTable(
  'curriculum_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'cascade' }),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => curriculumModules.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').references(() => curriculumUnits.id, {
      onDelete: 'set null',
    }),
    sessionNumber: integer('session_number').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    sessionType: curriculumModuleTypeEnum('session_type')
      .notNull()
      .default('THEORY'),
    durationHours: numeric('duration_hours', { precision: 3, scale: 1 }).notNull(),
    sequenceOrder: integer('sequence_order').notNull(),
    prerequisites: jsonb('prerequisites').default([]),
    pedagogicalNotes: text('pedagogical_notes'),
    sourceReference: text('source_reference'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_session_number_per_version').on(
      table.curriculumVersionId,
      table.sessionNumber
    ),
    index('idx_sessions_version').on(table.curriculumVersionId),
    index('idx_sessions_module').on(table.moduleId),
  ]
);

export type CurriculumSession = typeof curriculumSessions.$inferSelect;
export type NewCurriculumSession = typeof curriculumSessions.$inferInsert;

// ---------------------------------------------------------------------------
// 6. Curriculum Topics (Topic breakdown with Subtopics JSON)
// ---------------------------------------------------------------------------

export const curriculumTopics = pgTable(
  'curriculum_topics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => curriculumSessions.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').references(() => curriculumUnits.id, {
      onDelete: 'set null',
    }),
    topicNumber: integer('topic_number').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    sequenceOrder: integer('sequence_order').notNull(),
    subtopics: jsonb('subtopics').default([]), // Array of { title: string, sequence: number }
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_topic_per_session').on(table.sessionId, table.topicNumber),
    index('idx_topics_session').on(table.sessionId),
  ]
);

export type CurriculumTopic = typeof curriculumTopics.$inferSelect;
export type NewCurriculumTopic = typeof curriculumTopics.$inferInsert;

// ---------------------------------------------------------------------------
// 7. Curriculum Learning Outcomes
// ---------------------------------------------------------------------------

export const curriculumLearningOutcomes = pgTable(
  'curriculum_learning_outcomes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => curriculumSessions.id, {
      onDelete: 'set null',
    }),
    outcomeCode: varchar('outcome_code', { length: 20 }).notNull(), // 'LO-1.1', 'CLO-1'
    description: text('description').notNull(),
    bloomLevel: bloomLevelEnum('bloom_level').default('UNDERSTAND'),
    sequenceOrder: integer('sequence_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_learning_outcomes_version').on(table.curriculumVersionId),
    index('idx_learning_outcomes_session').on(table.sessionId),
  ]
);

export type CurriculumLearningOutcome = typeof curriculumLearningOutcomes.$inferSelect;
export type NewCurriculumLearningOutcome = typeof curriculumLearningOutcomes.$inferInsert;

// ---------------------------------------------------------------------------
// 8. Curriculum Quality Reviews (Immutable QA Audit History)
// ---------------------------------------------------------------------------

export const qualityReviewTriggerEnum = pgEnum('quality_review_trigger', [
  'AUTOMATIC',
  'MANUAL',
  'INITIAL_GENERATION',
]);

export const qualityReviewStatusEnum = pgEnum('quality_review_status', [
  'COMPLETED',
  'FAILED',
]);

export const curriculumQualityReviews = pgTable(
  'curriculum_quality_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instituteId: uuid('institute_id')
      .notNull()
      .references(() => institutes.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    curriculumId: uuid('curriculum_id')
      .notNull()
      .references(() => curricula.id, { onDelete: 'cascade' }),
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'cascade' }),
    curriculumVersionNumber: varchar('curriculum_version_number', { length: 20 }).notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).defaultNow().notNull(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    trigger: qualityReviewTriggerEnum('trigger').notNull().default('MANUAL'),
    status: qualityReviewStatusEnum('status').notNull().default('COMPLETED'),
    deterministicValid: boolean('deterministic_valid').notNull().default(false),
    deterministicErrors: jsonb('deterministic_errors').notNull().default([]),
    deterministicWarnings: jsonb('deterministic_warnings').notNull().default([]),
    errorCount: integer('error_count').notNull().default(0),
    warningCount: integer('warning_count').notNull().default(0),
    infoCount: integer('info_count').notNull().default(0),
    aiAuditStatus: varchar('ai_audit_status', { length: 30 }).notNull().default('NOT_AVAILABLE'),
    findings: jsonb('findings').notNull().default([]),
    resolvedFindings: jsonb('resolved_findings').notNull().default([]),
    errorMessage: text('error_message'),
    durationMs: integer('duration_ms'),
  },
  (table) => [
    index('idx_quality_reviews_curriculum').on(table.curriculumId, table.reviewedAt),
    index('idx_quality_reviews_version').on(table.curriculumVersionId, table.reviewedAt),
    index('idx_quality_reviews_tenant_subject').on(table.instituteId, table.subjectId),
  ]
);

export type CurriculumQualityReview = typeof curriculumQualityReviews.$inferSelect;
export type NewCurriculumQualityReview = typeof curriculumQualityReviews.$inferInsert;
