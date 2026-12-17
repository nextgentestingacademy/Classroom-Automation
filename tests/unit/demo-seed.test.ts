import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  DEMO_PASSWORD,
  DEMO_IDS,
  demoInstitute,
  demoUsers,
  demoSubjects,
  demoEnrollments,
  demoCurriculum,
  demoCurriculumVersion,
  demoCurriculumSessions,
  demoSessionContent,
  demoSessionContentVersion,
  demoTheoryContentSections,
  demoSessionCompletion,
  demoParticipantNote,
  demoParticipantNoteVersion,
  demoParticipantNotesChecksum,
} from '@/lib/dev/demo-data';
import {
  assertDemoSeedAllowed,
  seedDemoData,
  resetDemoData,
} from '@/lib/dev/seed-demo';
import { createDevJwt, verifyDevJwt } from '@/lib/dev/dev-jwt';
import {
  assertRole,
  assertTenant,
  AuthorizationError,
  resolveUserFromClaims,
} from '@/lib/auth/session';
import { _resetEnvCacheForTesting } from '@/lib/env';
import crypto from 'crypto';

describe('Local Development Demo Accounts & Seed Engine Unit Tests', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalEnableDemoSeed = process.env.ENABLE_DEMO_SEED;

  beforeEach(() => {
    (process.env as any).NODE_ENV = 'development';
    process.env.ENABLE_DEMO_SEED = 'true';
    _resetEnvCacheForTesting();
  });

  afterEach(() => {
    (process.env as any).NODE_ENV = originalNodeEnv;
    process.env.ENABLE_DEMO_SEED = originalEnableDemoSeed;
    _resetEnvCacheForTesting();
  });

  describe('1. Security & Production Guardrails', () => {
    it('strictly fails closed when NODE_ENV is production', () => {
      (process.env as any).NODE_ENV = 'production';
      process.env.ENABLE_DEMO_SEED = 'true';

      expect(() => assertDemoSeedAllowed()).toThrow(
        /SECURITY VIOLATION: Seeding demo data is strictly prohibited in production/i
      );
    });

    it('strictly fails closed when ENABLE_DEMO_SEED is not "true"', () => {
      (process.env as any).NODE_ENV = 'development';
      process.env.ENABLE_DEMO_SEED = 'false';

      expect(() => assertDemoSeedAllowed()).toThrow(
        /DEMO SEED DISABLED/i
      );

      delete process.env.ENABLE_DEMO_SEED;
      expect(() => assertDemoSeedAllowed()).toThrow(
        /DEMO SEED DISABLED/i
      );
    });
  });

  describe('2. Demo Fixtures & Domain Consistency', () => {
    it('defines demo institute with valid code, domain and UUID', () => {
      expect(demoInstitute.id).toBe(DEMO_IDS.INSTITUTE);
      expect(demoInstitute.code).toBe('NGTA-DEMO');
      expect(demoInstitute.domain).toBe('demo.local');
      expect(demoInstitute.name).toContain('NGTA Demo Institute');
    });

    it('defines 3 standard test accounts with exact roles and shared password', () => {
      expect(DEMO_PASSWORD).toBe('DemoPassword123!');
      expect(demoUsers).toHaveLength(3);

      const admin = demoUsers.find((u) => u.email === 'admin@demo.local');
      const faculty = demoUsers.find((u) => u.email === 'faculty@demo.local');
      const student = demoUsers.find((u) => u.email === 'participant@demo.local');

      expect(admin).toBeDefined();
      expect(admin?.role).toBe('INSTITUTE_ADMIN');
      expect(admin?.instituteId).toBe(DEMO_IDS.INSTITUTE);

      expect(faculty).toBeDefined();
      expect(faculty?.role).toBe('FACULTY');
      expect(faculty?.instituteId).toBe(DEMO_IDS.INSTITUTE);

      expect(student).toBeDefined();
      expect(student?.role).toBe('PARTICIPANT');
      expect(student?.instituteId).toBe(DEMO_IDS.INSTITUTE);
    });

    it('defines realistic Theory and Practical subjects adhering to taxonomy', () => {
      expect(demoSubjects).toHaveLength(2);

      const dbms = demoSubjects.find((s) => s.id === DEMO_IDS.SUBJECT_DBMS);
      expect(dbms).toBeDefined();
      expect(dbms?.code).toBe('CS-301');
      expect(dbms?.theoryRequired).toBe(true);
      expect(dbms?.practicalRequired).toBe(false);
      expect(dbms?.theorySessionsCount).toBe(15);
      expect(dbms?.instituteId).toBe(DEMO_IDS.INSTITUTE);
      expect(dbms?.status).toBe('CONFIGURED');

      const python = demoSubjects.find((s) => s.id === DEMO_IDS.SUBJECT_PYTHON);
      expect(python).toBeDefined();
      expect(python?.code).toBe('CS-201');
      expect(python?.theoryRequired).toBe(true);
      expect(python?.practicalRequired).toBe(true);
      expect(python?.practicalAssessmentType).toBe('PROGRAMMING');
      expect(python?.programmingLanguage).toBe('Python');
      expect(python?.languageVersion).toBe('3.12');
      expect(python?.frameworkLibrary).toContain('FastAPI');
    });

    it('defines active participant enrollments for both subjects', () => {
      expect(demoEnrollments).toHaveLength(2);
      demoEnrollments.forEach((enr) => {
        expect(enr.participantId).toBe(DEMO_IDS.PARTICIPANT_USER);
        expect(enr.status).toBe('ACTIVE');
      });
    });

    it('maintains complete integrity across Curriculum, Session Content, and Participant Notes', () => {
      // 1. Curriculum v1.0 is APPROVED and Authoritative
      expect(demoCurriculum.status).toBe('APPROVED');
      expect(demoCurriculumVersion.versionNumber).toBe('1.0');
      expect(demoCurriculumVersion.status).toBe('APPROVED');
      expect(demoCurriculumVersion.isAuthoritative).toBe(true);
      expect(demoCurriculumVersion.totalSessions).toBe(15);

      // 2. Session 1 belongs to Curriculum v1.0
      const session1 = demoCurriculumSessions.find((s) => s.id === DEMO_IDS.SESSION_DBMS_1);
      expect(session1).toBeDefined();
      expect(session1?.sessionNumber).toBe(1);

      // 3. Session Content v1.0 is FINALIZED for Session 1
      expect(demoSessionContent.curriculumSessionId).toBe(DEMO_IDS.SESSION_DBMS_1);
      expect(demoSessionContent.status).toBe('FINALIZED');
      expect(demoSessionContentVersion.isAuthoritative).toBe(true);
      expect(demoSessionContentVersion.totalPlannedMinutes).toBe(60);

      // 4. Theory Content Sections cover complete pedagogical structure
      expect(demoTheoryContentSections.length).toBeGreaterThanOrEqual(6);
      const sectionTypes = demoTheoryContentSections.map((s) => s.sectionType);
      expect(sectionTypes).toContain('OPENING');
      expect(sectionTypes).toContain('LEARNING_OUTCOMES');
      expect(sectionTypes).toContain('CONCEPT_EXPLANATION');
      expect(sectionTypes).toContain('INTERACTION_QA');
      expect(sectionTypes).toContain('RECAP');
      expect(sectionTypes).toContain('CLOSING');

      // 5. Session Completion is linked to authoritative versions
      expect(demoSessionCompletion.curriculumSessionId).toBe(DEMO_IDS.SESSION_DBMS_1);
      expect(demoSessionCompletion.curriculumVersionId).toBe(DEMO_IDS.CURRICULUM_VERSION_DBMS);
      expect(demoSessionCompletion.finalizedSessionContentVersionId).toBe(
        DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1
      );

      // 6. Participant Notes v1.0 is FINALIZED with valid SHA-256 checksum
      expect(demoParticipantNote.status).toBe('FINALIZED');
      expect(demoParticipantNoteVersion.versionNumber).toBe('1.0');
      expect(demoParticipantNoteVersion.isAuthoritative).toBe(true);
      expect(demoParticipantNoteVersion.checksum).toBe(demoParticipantNotesChecksum);

      const calculatedHash = crypto
        .createHash('sha256')
        .update(demoParticipantNoteVersion.markdownContent, 'utf8')
        .digest('hex');
      expect(calculatedHash).toBe(demoParticipantNoteVersion.checksum);
    });
  });

  describe('3. Local Dev Auth JWT Signing & Claims Resolution', () => {
    it('signs and verifies dev JWT token with accurate claims', () => {
      const payload = {
        sub: DEMO_IDS.FACULTY_USER,
        email: 'faculty@demo.local',
        role: 'authenticated',
        app_metadata: {
          role: 'FACULTY',
          institute_id: DEMO_IDS.INSTITUTE,
        },
        user_metadata: {
          first_name: 'Demo',
          last_name: 'Faculty',
          role: 'FACULTY',
          institute_id: DEMO_IDS.INSTITUTE,
        },
      };

      const token = createDevJwt(payload);
      expect(token).toBeTypeOf('string');
      expect(token.split('.')).toHaveLength(3);

      const verified = verifyDevJwt(token);
      expect(verified).not.toBeNull();
      expect(verified?.sub).toBe(DEMO_IDS.FACULTY_USER);
      expect(verified?.email).toBe('faculty@demo.local');

      const authenticatedUser = resolveUserFromClaims({
        id: verified?.sub as string,
        email: verified?.email as string,
        app_metadata: verified?.app_metadata as any,
        user_metadata: verified?.user_metadata as any,
      });

      expect(authenticatedUser).not.toBeNull();
      expect(authenticatedUser?.role).toBe('FACULTY');
      expect(authenticatedUser?.instituteId).toBe(DEMO_IDS.INSTITUTE);
    });
  });

  describe('4. RBAC & Tenant Isolation Enforcement on Demo Accounts', () => {
    const adminUser = {
      id: DEMO_IDS.ADMIN_USER,
      email: 'admin@demo.local',
      role: 'INSTITUTE_ADMIN' as const,
      instituteId: DEMO_IDS.INSTITUTE,
    };

    const facultyUser = {
      id: DEMO_IDS.FACULTY_USER,
      email: 'faculty@demo.local',
      role: 'FACULTY' as const,
      instituteId: DEMO_IDS.INSTITUTE,
    };

    const participantUser = {
      id: DEMO_IDS.PARTICIPANT_USER,
      email: 'participant@demo.local',
      role: 'PARTICIPANT' as const,
      instituteId: DEMO_IDS.INSTITUTE,
    };

    it('allows Admin to access admin workflows, denies Faculty and Participant', () => {
      expect(() => assertRole(adminUser, ['INSTITUTE_ADMIN'])).not.toThrow();
      expect(() => assertRole(facultyUser, ['INSTITUTE_ADMIN'])).toThrow(AuthorizationError);
      expect(() => assertRole(participantUser, ['INSTITUTE_ADMIN'])).toThrow(AuthorizationError);
    });

    it('allows Faculty and Admin to access curriculum/presenter mode, denies Participant', () => {
      expect(() =>
        assertRole(facultyUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).not.toThrow();
      expect(() =>
        assertRole(adminUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).not.toThrow();
      expect(() =>
        assertRole(participantUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])
      ).toThrow(AuthorizationError);
    });

    it('enforces strict tenant isolation preventing cross-tenant access', () => {
      expect(() => assertTenant(facultyUser, DEMO_IDS.INSTITUTE)).not.toThrow();
      expect(() => assertTenant(facultyUser, '00000000-0000-4000-b000-000000000999')).toThrow(
        AuthorizationError
      );
    });
  });

  describe('5. Seed & Reset Execution & Idempotency', () => {
    it('executes seedDemoData cleanly and writes disk cache', async () => {
      const result = await seedDemoData({ verbose: false, syncSupabaseAuth: false });
      expect(result.success).toBe(true);
      expect(result.usersCreated).toBe(3);
      expect(result.subjectsCreated).toBe(2);
      expect(result.cachedToDisk).toBe(true);
    });

    it('is idempotent: running seedDemoData repeatedly succeeds without error', async () => {
      const res1 = await seedDemoData({ verbose: false, syncSupabaseAuth: false });
      expect(res1.success).toBe(true);

      const res2 = await seedDemoData({ verbose: false, syncSupabaseAuth: false });
      expect(res2.success).toBe(true);
    });

    it('executes resetDemoData cleanly', async () => {
      const res = await resetDemoData({ verbose: false });
      expect(res.success).toBe(true);

      // Re-seed to leave workspace in ready demo state
      await seedDemoData({ verbose: false, syncSupabaseAuth: false });
    });
  });
});
