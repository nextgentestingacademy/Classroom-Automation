import { describe, it, expect } from 'vitest';
import {
  resolveUserFromClaims,
  assertRole,
  assertTenant,
  AuthorizationError,
  AuthenticatedUser,
} from '@/lib/auth/session';

describe('Server-Side Authentication & Authorization Guards (src/lib/auth/session.ts)', () => {
  const mockFacultyUser: AuthenticatedUser = {
    id: 'user_fac_1',
    email: 'prof.smith@mit.edu',
    role: 'FACULTY',
    instituteId: 'inst_mit',
    firstName: 'John',
    lastName: 'Smith',
  };

  const mockAdminUser: AuthenticatedUser = {
    id: 'user_adm_1',
    email: 'admin@mit.edu',
    role: 'INSTITUTE_ADMIN',
    instituteId: 'inst_mit',
  };

  const mockSuperAdminUser: AuthenticatedUser = {
    id: 'user_sup_1',
    email: 'root@platform.io',
    role: 'SUPER_ADMIN',
    instituteId: 'inst_global',
  };

  const mockStudentUser: AuthenticatedUser = {
    id: 'user_stu_1',
    email: 'student@mit.edu',
    role: 'PARTICIPANT',
    instituteId: 'inst_mit',
  };

  describe('resolveUserFromClaims', () => {
    it('resolves valid claims into an AuthenticatedUser', () => {
      const claims = {
        sub: 'usr_abc',
        email: 'test@inst.edu',
        user_metadata: {
          role: 'FACULTY',
          institute_id: 'inst_123',
          first_name: 'Jane',
          last_name: 'Doe',
        },
      };

      const user = resolveUserFromClaims(claims);
      expect(user).not.toBeNull();
      expect(user?.id).toBe('usr_abc');
      expect(user?.email).toBe('test@inst.edu');
      expect(user?.role).toBe('FACULTY');
      expect(user?.instituteId).toBe('inst_123');
      expect(user?.firstName).toBe('Jane');
    });

    it('defaults invalid or missing roles to PARTICIPANT', () => {
      const claims = {
        sub: 'usr_xyz',
        email: 'unknown@inst.edu',
      };

      const user = resolveUserFromClaims(claims);
      expect(user?.role).toBe('PARTICIPANT');
    });

    it('returns null if sub/id or email is missing', () => {
      expect(resolveUserFromClaims({})).toBeNull();
      expect(resolveUserFromClaims({ email: 'no-id@inst.edu' })).toBeNull();
    });
  });

  describe('assertRole', () => {
    it('allows users possessing required roles', () => {
      expect(() => assertRole(mockFacultyUser, ['FACULTY'])).not.toThrow();
      expect(() => assertRole(mockAdminUser, ['INSTITUTE_ADMIN', 'SUPER_ADMIN'])).not.toThrow();
    });

    it('allows SUPER_ADMIN to bypass specific role gates', () => {
      expect(() => assertRole(mockSuperAdminUser, ['FACULTY'])).not.toThrow();
      expect(() => assertRole(mockSuperAdminUser, ['PARTICIPANT'])).not.toThrow();
    });

    it('throws AuthorizationError when participant tries to access faculty role', () => {
      expect(() => assertRole(mockStudentUser, ['FACULTY'])).toThrow(AuthorizationError);
    });

    it('throws AuthorizationError when faculty tries to access admin role', () => {
      expect(() => assertRole(mockFacultyUser, ['INSTITUTE_ADMIN'])).toThrow(AuthorizationError);
    });
  });

  describe('assertTenant', () => {
    it('allows access within the same institute', () => {
      expect(() => assertTenant(mockFacultyUser, 'inst_mit')).not.toThrow();
    });

    it('allows SUPER_ADMIN to access any institute', () => {
      expect(() => assertTenant(mockSuperAdminUser, 'inst_harvard')).not.toThrow();
    });

    it('throws AuthorizationError on cross-tenant access attempt', () => {
      expect(() => assertTenant(mockFacultyUser, 'inst_stanford')).toThrow(AuthorizationError);
    });
  });
});
