import {
  pgTable,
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
import { relations } from 'drizzle-orm';
import { institutes } from './institutes';
import { subjects } from './subjects';
import { users } from './users';
import { curriculumModuleTypeEnum } from './subject_documents';
import { curriculumVersions, curriculumSessions } from './curricula';
import { sessionContents, sessionContentVersions, sessionContentStatusEnum } from './session_contents';

// ---------------------------------------------------------------------------
// 1. Session Completions (Idempotent Milestone Records)
// ---------------------------------------------------------------------------

export const sessionCompletions = pgTable(
  'session_completions',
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
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'restrict' }),
    finalizedSessionContentVersionId: uuid('finalized_session_content_version_id')
      .notNull()
      .references(() => sessionContentVersions.id, { onDelete: 'restrict' }),
    completedBy: uuid('completed_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    completedAt: timestamp('completed_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    metadata: jsonb('metadata').default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique('uq_session_completion_session').on(table.curriculumSessionId),
    index('idx_session_completions_tenant_subject').on(table.instituteId, table.subjectId),
    index('idx_session_completions_session').on(table.curriculumSessionId),
  ]
);

export type SessionCompletion = typeof sessionCompletions.$inferSelect;
export type NewSessionCompletion = typeof sessionCompletions.$inferInsert;

// ---------------------------------------------------------------------------
// 2. Participant Notes (Master per Curriculum Session)
// ---------------------------------------------------------------------------

export const participantNotes = pgTable(
  'participant_notes',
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
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique('uq_participant_notes_session').on(table.curriculumSessionId),
    index('idx_participant_notes_tenant_subject').on(table.instituteId, table.subjectId),
    index('idx_participant_notes_session').on(table.curriculumSessionId),
  ]
);

export type ParticipantNote = typeof participantNotes.$inferSelect;
export type NewParticipantNote = typeof participantNotes.$inferInsert;

// ---------------------------------------------------------------------------
// 3. Participant Note Versions (Immutable Snapshots & Document Artifacts)
// ---------------------------------------------------------------------------

export const participantNoteVersions = pgTable(
  'participant_note_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    participantNoteId: uuid('participant_note_id')
      .notNull()
      .references(() => participantNotes.id, { onDelete: 'cascade' }),
    versionNumber: varchar('version_number', { length: 20 }).notNull(),
    versionMajor: integer('version_major').notNull().default(0),
    versionMinor: integer('version_minor').notNull().default(1),
    status: sessionContentStatusEnum('status').notNull().default('DRAFT'),
    isAuthoritative: boolean('is_authoritative').notNull().default(false),

    // Exact lineage back to source authoritative records
    finalizedSessionContentVersionId: uuid('finalized_session_content_version_id')
      .notNull()
      .references(() => sessionContentVersions.id, { onDelete: 'restrict' }),
    curriculumVersionId: uuid('curriculum_version_id')
      .notNull()
      .references(() => curriculumVersions.id, { onDelete: 'restrict' }),

    // Content Snapshots
    contentSnapshot: jsonb('content_snapshot').notNull(),
    markdownContent: text('markdown_content').notNull(),

    // Document Packaging & Cryptographic Integrity
    documentMetadata: jsonb('document_metadata').default({}),
    checksum: varchar('checksum', { length: 64 }), // SHA-256 hash
    validationFindings: jsonb('validation_findings').default([]),
    qualityScore: integer('quality_score').default(100),

    // AI Governance Metadata
    aiModel: varchar('ai_model', { length: 50 }),
    promptId: varchar('prompt_id', { length: 50 }),
    promptVersion: varchar('prompt_version', { length: 20 }),
    generationDurationMs: integer('generation_duration_ms'),

    // Change Detection & Invalidation
    isStale: boolean('is_stale').notNull().default(false),
    staleReason: text('stale_reason'),

    // Ownership & Audit
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    finalizedBy: uuid('finalized_by').references(() => users.id, { onDelete: 'set null' }),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique('uq_participant_note_version').on(table.participantNoteId, table.versionNumber),
    index('idx_participant_note_versions_note').on(table.participantNoteId),
    index('idx_participant_note_versions_session_content').on(
      table.finalizedSessionContentVersionId
    ),
    index('idx_participant_note_versions_curriculum').on(table.curriculumVersionId),
  ]
);

export type ParticipantNoteVersion = typeof participantNoteVersions.$inferSelect;
export type NewParticipantNoteVersion = typeof participantNoteVersions.$inferInsert;

// ---------------------------------------------------------------------------
// Drizzle Relations
// ---------------------------------------------------------------------------

export const sessionCompletionsRelations = relations(sessionCompletions, ({ one }) => ({
  institute: one(institutes, {
    fields: [sessionCompletions.instituteId],
    references: [institutes.id],
  }),
  subject: one(subjects, {
    fields: [sessionCompletions.subjectId],
    references: [subjects.id],
  }),
  session: one(curriculumSessions, {
    fields: [sessionCompletions.curriculumSessionId],
    references: [curriculumSessions.id],
  }),
  curriculumVersion: one(curriculumVersions, {
    fields: [sessionCompletions.curriculumVersionId],
    references: [curriculumVersions.id],
  }),
  finalizedSessionContentVersion: one(sessionContentVersions, {
    fields: [sessionCompletions.finalizedSessionContentVersionId],
    references: [sessionContentVersions.id],
  }),
  completedByUser: one(users, {
    fields: [sessionCompletions.completedBy],
    references: [users.id],
  }),
}));

export const participantNotesRelations = relations(participantNotes, ({ one, many }) => ({
  institute: one(institutes, {
    fields: [participantNotes.instituteId],
    references: [institutes.id],
  }),
  subject: one(subjects, {
    fields: [participantNotes.subjectId],
    references: [subjects.id],
  }),
  session: one(curriculumSessions, {
    fields: [participantNotes.curriculumSessionId],
    references: [curriculumSessions.id],
  }),
  currentVersion: one(participantNoteVersions, {
    fields: [participantNotes.currentVersionId],
    references: [participantNoteVersions.id],
  }),
  finalizedVersion: one(participantNoteVersions, {
    fields: [participantNotes.finalizedVersionId],
    references: [participantNoteVersions.id],
  }),
  versions: many(participantNoteVersions),
}));

export const participantNoteVersionsRelations = relations(participantNoteVersions, ({ one }) => ({
  note: one(participantNotes, {
    fields: [participantNoteVersions.participantNoteId],
    references: [participantNotes.id],
  }),
  finalizedSessionContentVersion: one(sessionContentVersions, {
    fields: [participantNoteVersions.finalizedSessionContentVersionId],
    references: [sessionContentVersions.id],
  }),
  curriculumVersion: one(curriculumVersions, {
    fields: [participantNoteVersions.curriculumVersionId],
    references: [curriculumVersions.id],
  }),
  createdByUser: one(users, {
    fields: [participantNoteVersions.createdBy],
    references: [users.id],
  }),
  finalizedByUser: one(users, {
    fields: [participantNoteVersions.finalizedBy],
    references: [users.id],
  }),
}));
