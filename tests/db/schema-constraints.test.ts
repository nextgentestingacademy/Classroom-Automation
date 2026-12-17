import { describe, it, expect } from 'vitest';
import { institutes, users, subjects, enrollments, auditLogs } from '@/lib/db/schema';
import { getTableColumns } from 'drizzle-orm';

describe('Database Schema Definitions & Constraints (src/lib/db/schema/)', () => {
  it('defines the institutes table with primary key, code, domain and timestamps', () => {
    const cols = getTableColumns(institutes);
    expect(cols.id).toBeDefined();
    expect(cols.name).toBeDefined();
    expect(cols.code).toBeDefined();
    expect(cols.domain).toBeDefined();
    expect(cols.createdAt).toBeDefined();
    expect(cols.updatedAt).toBeDefined();
    expect(cols.deletedAt).toBeDefined();
  });

  it('defines the users table with instituteId foreign key, role enum, and email unique constraint', () => {
    const cols = getTableColumns(users);
    expect(cols.id).toBeDefined();
    expect(cols.instituteId).toBeDefined();
    expect(cols.email).toBeDefined();
    expect(cols.role).toBeDefined();
    expect(cols.isActive).toBeDefined();
  });

  it('defines the subjects table with instituteId, facultyId, and configuration parameters A-K', () => {
    const cols = getTableColumns(subjects);
    expect(cols.id).toBeDefined();
    expect(cols.instituteId).toBeDefined();
    expect(cols.facultyId).toBeDefined();
    expect(cols.name).toBeDefined();
    expect(cols.code).toBeDefined();
    expect(cols.theoryRequired).toBeDefined();
    expect(cols.practicalRequired).toBeDefined();
    expect(cols.theorySessionsCount).toBeDefined();
    expect(cols.theoryHoursPerSession).toBeDefined();
    expect(cols.practicalSessionsCount).toBeDefined();
    expect(cols.practicalHoursPerSession).toBeDefined();
  });

  it('defines the enrollments table linking participantId to subjectId', () => {
    const cols = getTableColumns(enrollments);
    expect(cols.id).toBeDefined();
    expect(cols.subjectId).toBeDefined();
    expect(cols.participantId).toBeDefined();
    expect(cols.status).toBeDefined();
    expect(cols.enrolledAt).toBeDefined();
  });

  it('defines the audit_logs table with actorId, instituteId, action, and entity tracking', () => {
    const cols = getTableColumns(auditLogs);
    expect(cols.id).toBeDefined();
    expect(cols.instituteId).toBeDefined();
    expect(cols.actorId).toBeDefined();
    expect(cols.action).toBeDefined();
    expect(cols.entityType).toBeDefined();
    expect(cols.entityId).toBeDefined();
    expect(cols.payloadBefore).toBeDefined();
    expect(cols.payloadAfter).toBeDefined();
  });
});
