import { pgTable, pgEnum, uuid, timestamp, unique } from 'drizzle-orm/pg-core';
import { subjects } from './subjects';
import { users } from './users';

export const enrollmentStatusEnum = pgEnum('enrollment_status', [
  'ACTIVE',
  'DROPPED',
  'COMPLETED',
]);

export const enrollments = pgTable(
  'enrollments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    participantId: uuid('participant_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: enrollmentStatusEnum('status').notNull().default('ACTIVE'),
    enrolledAt: timestamp('enrolled_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_enrollment_participant_subject').on(table.subjectId, table.participantId),
  ]
);

export type Enrollment = typeof enrollments.$inferSelect;
export type NewEnrollment = typeof enrollments.$inferInsert;
