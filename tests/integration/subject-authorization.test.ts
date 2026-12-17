import { describe, it, expect } from 'vitest';
import { assertRole, assertTenant, AuthorizationError } from '@/lib/auth/session';

describe('Subject & Curriculum Authorization Boundaries (Phase 1)', () => {
  const superAdmin = {
    id: 'usr_super',
    email: 'super@global.admin',
    role: 'SUPER_ADMIN' as const,
    instituteId: '00000000-0000-0000-0000-000000000000',
  };

  const instituteAdminMit = {
    id: 'usr_admin_mit',
    email: 'admin@mit.edu',
    role: 'INSTITUTE_ADMIN' as const,
    instituteId: 'inst_mit_1111',
  };

  const facultyMitAlice = {
    id: 'usr_fac_alice',
    email: 'alice@mit.edu',
    role: 'FACULTY' as const,
    instituteId: 'inst_mit_1111',
  };

  const facultyMitBob = {
    id: 'usr_fac_bob',
    email: 'bob@mit.edu',
    role: 'FACULTY' as const,
    instituteId: 'inst_mit_1111',
  };

  const participantMitCharlie = {
    id: 'usr_stu_charlie',
    email: 'charlie@mit.edu',
    role: 'PARTICIPANT' as const,
    instituteId: 'inst_mit_1111',
  };

  describe('Subject Configuration Wizard Access Control', () => {
    it('grants access to FACULTY, INSTITUTE_ADMIN, and SUPER_ADMIN', () => {
      expect(() =>
        assertRole(facultyMitAlice, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).not.toThrow();

      expect(() =>
        assertRole(instituteAdminMit, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).not.toThrow();

      expect(() =>
        assertRole(superAdmin, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).not.toThrow();
    });

    it('strictly denies PARTICIPANT role with AuthorizationError (403)', () => {
      expect(() =>
        assertRole(participantMitCharlie, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).toThrow(AuthorizationError);

      try {
        assertRole(participantMitCharlie, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
      } catch (err) {
        expect(err).toBeInstanceOf(AuthorizationError);
        expect((err as AuthorizationError).statusCode).toBe(403);
      }
    });
  });

  describe('Multi-Tenant Subject Boundaries', () => {
    it('blocks faculty from accessing subjects across institutions', () => {
      expect(() =>
        assertTenant(facultyMitAlice, 'inst_stanford_2222')
      ).toThrow(AuthorizationError);
    });

    it('allows SUPER_ADMIN to bypass institute boundary checks', () => {
      expect(() =>
        assertTenant(superAdmin, 'inst_mit_1111')
      ).not.toThrow();

      expect(() =>
        assertTenant(superAdmin, 'inst_stanford_2222')
      ).not.toThrow();
    });
  });

  describe('Subject Document Ingestion Access Control', () => {
    it('allows faculty and admins to upload and view documents', () => {
      expect(() =>
        assertRole(facultyMitAlice, ['FACULTY', 'INSTITUTE_ADMIN'])
      ).not.toThrow();

      expect(() =>
        assertRole(instituteAdminMit, ['FACULTY', 'INSTITUTE_ADMIN'])
      ).not.toThrow();
    });

    it('strictly prevents students from uploading or modifying curriculum documents', () => {
      expect(() =>
        assertRole(participantMitCharlie, ['FACULTY', 'INSTITUTE_ADMIN'])
      ).toThrow(AuthorizationError);
    });
  });
});
