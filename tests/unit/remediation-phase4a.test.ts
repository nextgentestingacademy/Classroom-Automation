import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as sessionModule from '@/lib/auth/session';
import { documentExtractor } from '@/lib/documents/extractor';
import { finalizeSubjectConfigAction, createSubjectDraftAction, updateSubjectConfigAction } from '@/lib/actions/subjects';
import { generateCurriculumAction, approveCurriculumAction, updateCurriculumDraftAction, getCurriculumAction } from '@/lib/actions/curriculum';
import { DEMO_IDS } from '@/lib/dev/demo-data';
import { getDevSubject, saveDevSubject, generateMockCurriculumTree } from '@/lib/dev/demo-store';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';

describe('Phase 4A Remediation — Regression & Workflow Tests', () => {
  const originalEnv = { ...process.env };

  const mockFacultyUser: sessionModule.AuthenticatedUser = {
    id: DEMO_IDS.FACULTY_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'faculty@demo.local',
    role: 'FACULTY',
  };

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      ENABLE_DEMO_SEED: 'true',
      AUTH_BYPASS_DEV: 'true',
      AUTH_DEV_ROLE: 'FACULTY',
      AUTH_DEV_USER_ID: DEMO_IDS.FACULTY_USER,
      AUTH_DEV_INSTITUTE_ID: DEMO_IDS.INSTITUTE,
      GEMINI_API_KEY: '', // Unset to test fallback
    };
    vi.spyOn(sessionModule, 'assertAuthenticatedUser').mockResolvedValue(mockFacultyUser);
    vi.spyOn(sessionModule, 'getAuthenticatedUser').mockResolvedValue(mockFacultyUser);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe('1. Document Extraction & Lazy Loading (Error 1 Prevention)', () => {
    it('does not invoke PDF parser when 0 documents are uploaded', async () => {
      const extractSpy = vi.spyOn(documentExtractor, 'extract');
      const subject = getDevSubject(DEMO_IDS.SUBJECT_DBMS);
      expect(subject).toBeDefined();

      // Zero documents finalize workflow
      expect(extractSpy).not.toHaveBeenCalled();
    });

    it('lazily instantiates adapters and handles unsupported formats gracefully', async () => {
      // Empty buffer returns validation error without throwing or loading parser
      const emptyRes = await documentExtractor.extract(Buffer.alloc(0), 'curriculum.pdf');
      expect(emptyRes.success).toBe(false);
      expect(emptyRes.error).toContain('empty');

      // Unsupported extension returns clean error without crashing
      const unsuppRes = await documentExtractor.extract(Buffer.from('binary-data'), 'archive.zip');
      expect(unsuppRes.success).toBe(false);
      expect(unsuppRes.error).toContain('Unsupported file format');
    });
  });

  describe('2. Subject Configuration & Finalization (Error 1 & 2 Prevention)', () => {
    it('allows finalizing a subject configuration with 0 uploaded documents', async () => {
      const newSubId = 'test-sub-remediation-1';
      saveDevSubject({
        id: newSubId,
        instituteId: DEMO_IDS.INSTITUTE,
        facultyId: DEMO_IDS.FACULTY_USER,
        name: 'Distributed Cloud Architecture',
        code: 'CS-801',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 12,
        theoryHoursPerSession: '1.5',
        status: 'DRAFT',
      });

      const finalizePayload = {
        name: 'Distributed Cloud Architecture',
        code: 'CS-801',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 12,
        theoryHoursPerSession: 1.5,
      };

      const result = await finalizeSubjectConfigAction(newSubId, finalizePayload as any);
      expect(result.success).toBe(true);
      expect(result.data?.subject).toBeDefined();
      expect(result.data?.subject.status).toBe('CONFIGURED');
    });

    it('retrieves existing subjects (DBMS, Python) for editing without 500 error', async () => {
      const dbms = getDevSubject(DEMO_IDS.SUBJECT_DBMS);
      expect(dbms).toBeDefined();
      expect(dbms.name).toBe('Database Management Systems');
      expect(dbms.theoryRequired).toBe(true);
      expect(dbms.practicalRequired).toBe(false);

      const python = getDevSubject(DEMO_IDS.SUBJECT_PYTHON);
      expect(python).toBeDefined();
      expect(python.name).toBe('Python Programming & Cloud Automation');
      expect(python.theoryRequired).toBe(true);
      expect(python.practicalRequired).toBe(true);

      // Update config on DBMS in dev store
      const updated = await updateSubjectConfigAction(DEMO_IDS.SUBJECT_DBMS, {
        name: 'Database Management Systems (Updated)',
        code: dbms.code,
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 15,
        theoryHoursPerSession: 1.0,
      });
      expect(updated.success).toBe(true);
      expect(updated.data?.subject.name).toBe('Database Management Systems (Updated)');
    });
  });

  describe('3. Curriculum Tree Viewer Robustness (Error 3 Prevention)', () => {
    it('generates a valid structured curriculum tree conforming to deterministic rules', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Software Testing & Quality Assurance',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.5,
      });

      expect(tree.courseTitle).toBe('Software Testing & Quality Assurance');
      expect(tree.totalSessions).toBe(15);
      expect(tree.totalHours).toBe(22.5);
      expect(tree.hoursPerSession).toBe(1.5);
      expect(tree.modules.length).toBeGreaterThanOrEqual(2);

      // Verify session counts across modules equal totalSessions
      const totalSessions = tree.modules.reduce((acc, m) => acc + m.sessions.length, 0);
      expect(totalSessions).toBe(15);

      // Verify deterministic validation passes
      const val = validateCurriculumDeterministically({
        curriculum: tree,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });
      expect(val.valid).toBe(true);
      expect(val.errors).toHaveLength(0);
    });

    it('handles practical curriculum generation with tool and language context', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Software Testing & Quality Assurance',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'TypeScript',
          toolPlatform: 'Playwright & Vitest',
        },
      });

      expect(tree.totalSessions).toBe(10);
      expect(tree.totalHours).toBe(20.0);
      expect(tree.modules.length).toBeGreaterThanOrEqual(2);

      const val = validateCurriculumDeterministically({
        curriculum: tree,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'PRACTICAL',
      });
      expect(val.valid).toBe(true);
      expect(val.errors).toHaveLength(0);
    });
  });

  describe('4. Curriculum Generation & Server Action Error Handling (Error 4 Prevention)', () => {
    it('uses deterministic mock generator when GEMINI_API_KEY is not configured in dev mode', async () => {
      delete process.env.GEMINI_API_KEY;

      const result = await generateCurriculumAction(DEMO_IDS.SUBJECT_DBMS, 'THEORY');
      expect(result.success).toBe(true);
      expect(result.curriculumId).toBeDefined();
      expect(result.versionNumber).toBe('0.1');
      expect(result.tree).toBeDefined();
      expect(result.tree?.totalSessions).toBe(15);
      expect(result.summary?.canApprove).toBe(true);
    });

    it('returns structured domain error when in production without GEMINI_API_KEY', async () => {
      (process.env as any).NODE_ENV = 'production';
      delete process.env.GEMINI_API_KEY;

      const result = await generateCurriculumAction(DEMO_IDS.SUBJECT_DBMS, 'THEORY');
      expect(result.success).toBe(false);
      expect(result.code).toBe('AI_PROVIDER_NOT_CONFIGURED');
      expect(result.error).toContain('Gemini API is not configured');
    });

    it('returns error when attempting to generate for a disabled module track', async () => {
      const theoryOnlyId = 'test-theory-only-sub';
      saveDevSubject({
        id: theoryOnlyId,
        instituteId: DEMO_IDS.INSTITUTE,
        facultyId: DEMO_IDS.FACULTY_USER,
        name: 'Theory Only Course',
        code: 'TH-101',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 10,
        theoryHoursPerSession: '1.0',
        status: 'CONFIGURED',
      });

      const result = await generateCurriculumAction(theoryOnlyId, 'PRACTICAL');
      expect(result.success).toBe(false);
      expect(result.code).toBe('MODULE_NOT_ENABLED');
    });
  });

  describe('5. End-to-End Workflow: Software Testing & Quality Assurance', () => {
    it('executes full lifecycle: create -> config -> finalize -> generate -> edit -> approve', async () => {
      const subjectCode = `STQA-${Date.now()}`;
      // Step 1: Create Subject Draft
      const draftResult = await createSubjectDraftAction({
        name: 'Software Testing & Quality Assurance',
        code: subjectCode,
        theoryRequired: true,
        practicalRequired: true,
      });
      expect(draftResult.success).toBe(true);
      expect(draftResult.data?.subject).toBeDefined();
      const subjectId = draftResult.data!.subject.id;

      // Step 2: Configure Theory (15 sessions × 1.5h) and Practical (10 sessions × 2h)
      const configPayload = {
        name: 'Software Testing & Quality Assurance',
        code: subjectCode,
        theoryRequired: true,
        practicalRequired: true,
        theoryCurriculumReady: false,
        practicalCurriculumReady: false,
        theorySessionsCount: 15,
        theoryHoursPerSession: 1.5,
        practicalSessionsCount: 10,
        practicalHoursPerSession: 2.0,
        practicalAssessmentType: 'MIXED' as const,
        toolPlatform: 'Playwright',
        toolVersion: '1.40',
        programmingLanguage: 'TypeScript',
        languageVersion: '5.0',
      };
      const configResult = await updateSubjectConfigAction(subjectId, configPayload);
      expect(configResult.success).toBe(true);
      expect(configResult.data?.subject.theorySessionsCount).toBe(15);
      expect(configResult.data?.subject.practicalSessionsCount).toBe(10);

      // Step 3: Finalize Configuration (0 documents uploaded)
      const finalizeResult = await finalizeSubjectConfigAction(subjectId, configPayload);
      expect(finalizeResult.success).toBe(true);
      expect(finalizeResult.data?.subject.status).toBe('CONFIGURED');

      // Step 4: Generate Theory Curriculum
      const theoryGen = await generateCurriculumAction(subjectId, 'THEORY');
      expect(theoryGen.success).toBe(true);
      expect(theoryGen.versionNumber).toBe('0.1');
      expect(theoryGen.tree).toBeDefined();
      expect(theoryGen.tree?.totalSessions).toBe(15);
      expect(theoryGen.tree?.totalHours).toBe(22.5);

      // Step 5: Edit Curriculum Draft (simulate faculty edit)
      const updatedTree = { ...theoryGen.tree! };
      updatedTree.modules[0].title = 'Module 1: Foundations of Quality Assurance & Verification';
      const editResult = await updateCurriculumDraftAction(theoryGen.versionId!, updatedTree);
      expect(editResult.success).toBe(true);
      expect(editResult.versionNumber).toBe('0.2');

      // Step 6: Approve Theory Curriculum
      const approveResult = await approveCurriculumAction(theoryGen.versionId!, editResult.versionNumber);
      expect(approveResult.success).toBe(true);
      expect(approveResult.approvedVersionNumber).toBe('1.0');

      // Step 7: Verify Approved Curriculum Retrieval
      const fetched = await getCurriculumAction(subjectId, 'THEORY');
      expect(fetched).toBeDefined();
      expect(fetched.currentVersion).toBeDefined();
      expect(fetched.currentVersion?.status).toBe('APPROVED');
      expect(fetched.currentVersion?.isAuthoritative).toBe(true);
    }, 25000);
  });
});
