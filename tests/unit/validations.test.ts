import { describe, it, expect } from 'vitest';
import { loginSchema, userRegistrationSchema } from '@/lib/validations/auth';
import { instituteSchema } from '@/lib/validations/institute';
import { subjectFoundationSchema } from '@/lib/validations/subject';

describe('Zod Validation Schemas (src/lib/validations/)', () => {
  describe('loginSchema', () => {
    it('accepts valid credentials', () => {
      const valid = loginSchema.safeParse({
        email: 'faculty@institution.edu',
        password: 'Password123!',
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid email and short password', () => {
      const invalid = loginSchema.safeParse({
        email: 'not-an-email',
        password: '123',
      });
      expect(invalid.success).toBe(false);
      if (!invalid.success) {
        expect(invalid.error.issues.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe('userRegistrationSchema', () => {
    it('accepts valid user registration with UUID', () => {
      const valid = userRegistrationSchema.safeParse({
        email: 'student@institution.edu',
        password: 'Password123!',
        firstName: 'Alice',
        lastName: 'Smith',
        role: 'PARTICIPANT',
        instituteId: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid role and non-uuid institute ID', () => {
      const invalid = userRegistrationSchema.safeParse({
        email: 'student@institution.edu',
        password: 'Password123!',
        firstName: 'Alice',
        lastName: 'Smith',
        role: 'SUPER_HACKER',
        instituteId: 'not-a-uuid',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('instituteSchema', () => {
    it('accepts valid institute input', () => {
      const valid = instituteSchema.safeParse({
        name: 'Massachusetts Institute of Technology',
        code: 'MIT_CS',
        domain: 'mit.edu',
        brandingConfig: {
          primaryColor: '#1e3a8a',
        },
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid code format and invalid domain', () => {
      const invalid = instituteSchema.safeParse({
        name: 'A',
        code: 'invalid code with spaces!',
        domain: 'not a domain',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('subjectFoundationSchema', () => {
    it('accepts valid subject parameters', () => {
      const valid = subjectFoundationSchema.safeParse({
        instituteId: '123e4567-e89b-12d3-a456-426614174000',
        facultyId: '123e4567-e89b-12d3-a456-426614174001',
        name: 'Database Systems & Architecture',
        code: 'CS_301',
        theoryRequired: true,
        practicalRequired: true,
        theorySessionsCount: 20,
        theoryHoursPerSession: 1.5,
      });
      expect(valid.success).toBe(true);
    });

    it('enforces check constraint bounds (0 to 150 sessions)', () => {
      const invalid = subjectFoundationSchema.safeParse({
        instituteId: '123e4567-e89b-12d3-a456-426614174000',
        facultyId: '123e4567-e89b-12d3-a456-426614174001',
        name: 'Invalid Course',
        code: 'CS_999',
        theorySessionsCount: 200, // Exceeds 150 bound
      });
      expect(invalid.success).toBe(false);
    });
  });
});
