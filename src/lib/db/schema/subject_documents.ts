import { pgTable, pgEnum, uuid, varchar, integer, text, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { institutes } from './institutes';
import { subjects } from './subjects';
import { users } from './users';

export const docParseStatusEnum = pgEnum('doc_parse_status', [
  'UPLOADED',
  'VALIDATING',
  'PROCESSING',
  'PROCESSED',
  'FAILED',
]);

export const curriculumModuleTypeEnum = pgEnum('curriculum_module_type', [
  'THEORY',
  'PRACTICAL',
]);

export const subjectDocuments = pgTable('subject_documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  instituteId: uuid('institute_id')
    .notNull()
    .references(() => institutes.id, { onDelete: 'cascade' }),
  subjectId: uuid('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  uploadedBy: uuid('uploaded_by')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  moduleType: curriculumModuleTypeEnum('module_type').notNull().default('THEORY'),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileType: varchar('file_type', { length: 100 }).notNull(),
  fileSizeBytes: integer('file_size_bytes').notNull(),
  storagePath: text('storage_path').notNull(),
  parseStatus: docParseStatusEnum('parse_status').notNull().default('UPLOADED'),
  extractedText: text('extracted_text'),
  parsedMetadata: jsonb('parsed_metadata').default({}),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type SubjectDocument = typeof subjectDocuments.$inferSelect;
export type NewSubjectDocument = typeof subjectDocuments.$inferInsert;
