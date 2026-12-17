import { pgTable, pgEnum, uuid, varchar, boolean, integer, numeric, timestamp, unique, jsonb, text } from 'drizzle-orm/pg-core';
import { institutes } from './institutes';
import { users } from './users';

export const subjectStatusEnum = pgEnum('subject_status', [
  'DRAFT',
  'CONFIGURED',
  'IN_PROGRESS',
  'ARCHIVED',
]);

export const practicalAssessmentTypeEnum = pgEnum('practical_assessment_type', [
  'PROGRAMMING',
  'NON_PROGRAMMING',
  'MIXED',
]);

export const subjects = pgTable(
  'subjects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instituteId: uuid('institute_id')
      .notNull()
      .references(() => institutes.id, { onDelete: 'cascade' }),
    facultyId: uuid('faculty_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 255 }).notNull(),
    code: varchar('code', { length: 50 }).notNull(),

    // Configuration Fields (A through K)
    theoryRequired: boolean('theory_required').notNull().default(true),
    practicalRequired: boolean('practical_required').notNull().default(false),
    theoryCurriculumReady: boolean('theory_curriculum_ready').default(false),
    practicalCurriculumReady: boolean('practical_curriculum_ready').default(false),

    theorySessionsCount: integer('theory_sessions_count').default(15),
    theoryHoursPerSession: numeric('theory_hours_per_session', { precision: 3, scale: 1 }).default('1.0'),
    practicalSessionsCount: integer('practical_sessions_count').default(10),
    practicalHoursPerSession: numeric('practical_hours_per_session', { precision: 3, scale: 1 }).default('2.0'),

    theoryTopicsAvailable: boolean('theory_topics_available').default(false),
    practicalTopicsAvailable: boolean('practical_topics_available').default(false),

    // Practical Assessment Track & Technology Model
    practicalAssessmentType: practicalAssessmentTypeEnum('practical_assessment_type').default('PROGRAMMING'),
    programmingLanguage: varchar('programming_language', { length: 50 }),
    languageVersion: varchar('language_version', { length: 20 }),
    frameworkLibrary: varchar('framework_library', { length: 100 }),
    runtimeCompiler: varchar('runtime_compiler', { length: 100 }),
    devEnvironment: varchar('dev_environment', { length: 100 }),
    toolPlatform: varchar('tool_platform', { length: 100 }),
    toolVersion: varchar('tool_version', { length: 50 }),
    environmentRequirements: text('environment_requirements'),
    technologyConfig: jsonb('technology_config').default({}),

    status: subjectStatusEnum('status').notNull().default('DRAFT'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    unique('uq_subject_code_per_institute').on(table.instituteId, table.code),
  ]
);

export type Subject = typeof subjects.$inferSelect;
export type NewSubject = typeof subjects.$inferInsert;
