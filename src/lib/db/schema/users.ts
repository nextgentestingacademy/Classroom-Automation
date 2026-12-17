import { pgTable, pgEnum, uuid, varchar, text, boolean, timestamp, jsonb, unique } from 'drizzle-orm/pg-core';
import { institutes } from './institutes';

export const userRoleEnum = pgEnum('user_role', [
  'SUPER_ADMIN',
  'INSTITUTE_ADMIN',
  'FACULTY',
  'PARTICIPANT',
]);

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey(), // Tied to auth.users.id
    instituteId: uuid('institute_id')
      .notNull()
      .references(() => institutes.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    role: userRoleEnum('role').notNull().default('PARTICIPANT'),
    avatarUrl: text('avatar_url'),
    githubUsername: varchar('github_username', { length: 100 }),
    metadata: jsonb('metadata').default({}),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    unique('uq_user_email_per_institute').on(table.instituteId, table.email),
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserRole = (typeof userRoleEnum.enumValues)[number];
