import { describe, it, expect } from 'vitest';
import {
  USER_ROLES,
  isValidRole,
  hasMinimumRole,
  isSuperAdmin,
  isInstituteAdmin,
  isFaculty,
  isParticipant,
} from '@/lib/auth/roles';

describe('User Roles & Permission Hierarchy (src/lib/auth/roles.ts)', () => {
  it('recognizes valid roles', () => {
    expect(isValidRole('SUPER_ADMIN')).toBe(true);
    expect(isValidRole('INSTITUTE_ADMIN')).toBe(true);
    expect(isValidRole('FACULTY')).toBe(true);
    expect(isValidRole('PARTICIPANT')).toBe(true);
    expect(isValidRole('INVALID_ROLE')).toBe(false);
    expect(isValidRole(null)).toBe(false);
    expect(isValidRole(123)).toBe(false);
  });

  it('correctly evaluates role hierarchy weightings', () => {
    // SUPER_ADMIN has minimum role for everything
    expect(hasMinimumRole(USER_ROLES.SUPER_ADMIN, USER_ROLES.PARTICIPANT)).toBe(true);
    expect(hasMinimumRole(USER_ROLES.SUPER_ADMIN, USER_ROLES.FACULTY)).toBe(true);
    expect(hasMinimumRole(USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN)).toBe(true);
    expect(hasMinimumRole(USER_ROLES.SUPER_ADMIN, USER_ROLES.SUPER_ADMIN)).toBe(true);

    // INSTITUTE_ADMIN cannot claim SUPER_ADMIN
    expect(hasMinimumRole(USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.SUPER_ADMIN)).toBe(false);
    expect(hasMinimumRole(USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY)).toBe(true);

    // FACULTY cannot claim INSTITUTE_ADMIN
    expect(hasMinimumRole(USER_ROLES.FACULTY, USER_ROLES.INSTITUTE_ADMIN)).toBe(false);
    expect(hasMinimumRole(USER_ROLES.FACULTY, USER_ROLES.PARTICIPANT)).toBe(true);

    // PARTICIPANT is lowest level
    expect(hasMinimumRole(USER_ROLES.PARTICIPANT, USER_ROLES.FACULTY)).toBe(false);
  });

  it('correctly tests role predicate helpers', () => {
    expect(isSuperAdmin('SUPER_ADMIN')).toBe(true);
    expect(isSuperAdmin('INSTITUTE_ADMIN')).toBe(false);

    expect(isInstituteAdmin('INSTITUTE_ADMIN')).toBe(true);
    expect(isInstituteAdmin('SUPER_ADMIN')).toBe(true);
    expect(isInstituteAdmin('FACULTY')).toBe(false);

    expect(isFaculty('FACULTY')).toBe(true);
    expect(isFaculty('INSTITUTE_ADMIN')).toBe(true);
    expect(isFaculty('PARTICIPANT')).toBe(false);

    expect(isParticipant('PARTICIPANT')).toBe(true);
    expect(isParticipant('FACULTY')).toBe(false);
  });
});
