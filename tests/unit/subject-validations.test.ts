import { describe, it, expect } from 'vitest';
import {
  subjectDraftSchema,
  subjectFinalizeSchema,
  technologyContextSchema,
} from '@/lib/validations/subject';

describe('Subject Validation Schemas (src/lib/validations/subject.ts)', () => {
  describe('technologyContextSchema', () => {
    it('accepts valid programming track specification', () => {
      const result = technologyContextSchema.safeParse({
        practicalAssessmentType: 'PROGRAMMING',
        programmingLanguage: 'Python',
        languageVersion: '3.11',
        frameworkLibrary: 'FastAPI',
        runtimeCompiler: 'CPython',
        devEnvironment: 'VS Code',
      });
      expect(result.success).toBe(true);
    });

    it('rejects programming track with missing language or version', () => {
      const result = technologyContextSchema.safeParse({
        practicalAssessmentType: 'PROGRAMMING',
        programmingLanguage: '',
        languageVersion: '',
      });
      expect(result.success).toBe(false);
    });

    it('accepts valid non-programming track (e.g. Cisco Packet Tracer)', () => {
      const result = technologyContextSchema.safeParse({
        practicalAssessmentType: 'NON_PROGRAMMING',
        toolPlatform: 'Cisco Packet Tracer',
        toolVersion: '8.2',
        environmentRequirements: 'Ubuntu 22.04 LTS or Windows 11',
      });
      expect(result.success).toBe(true);
    });

    it('rejects non-programming track with missing tool name or version', () => {
      const result = technologyContextSchema.safeParse({
        practicalAssessmentType: 'NON_PROGRAMMING',
        toolPlatform: '',
        toolVersion: '',
      });
      expect(result.success).toBe(false);
    });

    it('accepts mixed track with either programming or tool stack', () => {
      const result1 = technologyContextSchema.safeParse({
        practicalAssessmentType: 'MIXED',
        programmingLanguage: 'SQL',
        languageVersion: 'PostgreSQL 16',
        toolPlatform: 'pgAdmin 4',
        toolVersion: '8.0',
      });
      expect(result1.success).toBe(true);

      const result2 = technologyContextSchema.safeParse({
        practicalAssessmentType: 'MIXED',
        toolPlatform: 'Wireshark',
        toolVersion: '4.2',
      });
      expect(result2.success).toBe(true);
    });

    it('rejects mixed track if neither programming nor tool stack is provided', () => {
      const result = technologyContextSchema.safeParse({
        practicalAssessmentType: 'MIXED',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('subjectDraftSchema', () => {
    it('accepts a minimal draft with name and code', () => {
      const result = subjectDraftSchema.safeParse({
        name: 'Operating Systems',
        code: 'CS301',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.theoryRequired).toBe(true);
        expect(result.data.practicalRequired).toBe(false);
      }
    });

    it('rejects invalid code with lowercase or special punctuation', () => {
      const result = subjectDraftSchema.safeParse({
        name: 'Operating Systems',
        code: 'cs-301 with spaces!',
      });
      expect(result.success).toBe(false);
    });

    it('allows partial configuration in draft mode', () => {
      const result = subjectDraftSchema.safeParse({
        name: 'Algorithms',
        code: 'CS201',
        theoryRequired: true,
        practicalRequired: true,
        // Omitted session counts or tech context are allowed in drafts
      });
      expect(result.success).toBe(true);
    });
  });

  describe('subjectFinalizeSchema', () => {
    it('rejects finalization if neither module is enabled', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Empty Course',
        code: 'CS000',
        theoryRequired: false,
        practicalRequired: false,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const issues = result.error.issues;
        expect(issues.some((i) => i.path.includes('theoryRequired'))).toBe(true);
      }
    });

    it('rejects Theory = Yes, D = No if session count or hours are missing', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Theory Only Course',
        code: 'TH101',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        // missing theorySessionsCount and theoryHoursPerSession
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const issues = result.error.issues;
        expect(issues.some((i) => i.path.includes('theorySessionsCount'))).toBe(true);
        expect(issues.some((i) => i.path.includes('theoryHoursPerSession'))).toBe(true);
      }
    });

    it('rejects Theory sessions count outside [1, 150]', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Theory Course',
        code: 'TH102',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 200, // Invalid: exceeds 150
        theoryHoursPerSession: 1.0,
      });
      expect(result.success).toBe(false);
    });

    it('rejects Practical PROGRAMMING track when programmingLanguage is missing', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Practical Lab Course',
        code: 'PR101',
        theoryRequired: false,
        practicalRequired: true,
        practicalCurriculumReady: false,
        practicalSessionsCount: 10,
        practicalHoursPerSession: 2.0,
        practicalAssessmentType: 'PROGRAMMING',
        // missing programmingLanguage & languageVersion
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const issues = result.error.issues;
        expect(issues.some((i) => i.path.includes('programmingLanguage'))).toBe(true);
        expect(issues.some((i) => i.path.includes('languageVersion'))).toBe(true);
      }
    });

    it('rejects Practical NON_PROGRAMMING track when toolPlatform is missing', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Network Simulation Lab',
        code: 'NET101',
        theoryRequired: false,
        practicalRequired: true,
        practicalCurriculumReady: false,
        practicalSessionsCount: 12,
        practicalHoursPerSession: 2.0,
        practicalAssessmentType: 'NON_PROGRAMMING',
        // missing toolPlatform & toolVersion
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const issues = result.error.issues;
        expect(issues.some((i) => i.path.includes('toolPlatform'))).toBe(true);
        expect(issues.some((i) => i.path.includes('toolVersion'))).toBe(true);
      }
    });

    it('accepts completely valid NON_PROGRAMMING practical configuration (e.g. Packet Tracer)', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Computer Networks Lab',
        code: 'NET201',
        theoryRequired: true,
        practicalRequired: true,
        theoryCurriculumReady: false,
        theorySessionsCount: 20,
        theoryHoursPerSession: 1.5,
        practicalCurriculumReady: false,
        practicalSessionsCount: 10,
        practicalHoursPerSession: 2.0,
        practicalAssessmentType: 'NON_PROGRAMMING',
        toolPlatform: 'Cisco Packet Tracer',
        toolVersion: '8.2.1',
        environmentRequirements: 'Windows 11 / Ubuntu Linux',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.toolPlatform).toBe('Cisco Packet Tracer');
        expect(result.data.programmingLanguage).toBeNull();
      }
    });

    it('accepts completely valid Theory-only final configuration', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Discrete Mathematics',
        code: 'MATH201',
        theoryRequired: true,
        practicalRequired: false,
        theoryCurriculumReady: false,
        theorySessionsCount: 30,
        theoryHoursPerSession: 1.5,
      });
      expect(result.success).toBe(true);
    });

    it('accepts completely valid dual-module configuration with uploaded documents', () => {
      const result = subjectFinalizeSchema.safeParse({
        name: 'Data Structures and Algorithms',
        code: 'CS102',
        theoryRequired: true,
        practicalRequired: true,
        theoryCurriculumReady: true,
        practicalCurriculumReady: true,
        theorySessionsCount: 25,
        theoryHoursPerSession: 1.0,
        practicalSessionsCount: 12,
        practicalHoursPerSession: 2.0,
        theoryTopicsAvailable: true,
        practicalTopicsAvailable: true,
        practicalAssessmentType: 'PROGRAMMING',
        programmingLanguage: 'Java',
        languageVersion: '21',
        devEnvironment: 'IntelliJ IDEA',
      });
      expect(result.success).toBe(true);
    });
  });
});
