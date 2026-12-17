import { describe, it, expect } from 'vitest';
import {
  computeFieldVisibility,
  isFieldVisible,
  isFieldRequired,
  cleanupStaleValues,
  validateModuleSelection,
  type SubjectConfigState,
} from '@/lib/subject-config/dependencies';

describe('Subject Dependency Engine (src/lib/subject-config/dependencies.ts)', () => {
  describe('computeFieldVisibility & isFieldVisible', () => {
    it('always shows Fields A, Code, B, and C', () => {
      const visibility = computeFieldVisibility({});
      expect(visibility.name).toBe(true);
      expect(visibility.code).toBe(true);
      expect(visibility.theoryRequired).toBe(true);
      expect(visibility.practicalRequired).toBe(true);

      expect(isFieldVisible('name', {})).toBe(true);
      expect(isFieldVisible('code', {})).toBe(true);
      expect(isFieldVisible('theoryRequired', {})).toBe(true);
      expect(isFieldVisible('practicalRequired', {})).toBe(true);
    });

    it('hides all Theory dependent fields (D, F, G, J) when Theory is not required (B = No)', () => {
      const state: Partial<SubjectConfigState> = {
        theoryRequired: false,
        practicalRequired: true,
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.theoryCurriculumReady).toBe(false);
      expect(visibility.theorySessionsCount).toBe(false);
      expect(visibility.theoryHoursPerSession).toBe(false);
      expect(visibility.theoryTopicsAvailable).toBe(false);

      expect(isFieldVisible('theoryCurriculumReady', state)).toBe(false);
      expect(isFieldVisible('theorySessionsCount', state)).toBe(false);
      expect(isFieldVisible('theoryHoursPerSession', state)).toBe(false);
      expect(isFieldVisible('theoryTopicsAvailable', state)).toBe(false);
    });

    it('shows Field D and session capacity fields (F & G) when Theory is required (B = Yes)', () => {
      const state: Partial<SubjectConfigState> = { theoryRequired: true };
      const visibility = computeFieldVisibility(state);
      expect(visibility.theoryCurriculumReady).toBe(true);
      expect(visibility.theorySessionsCount).toBe(true);
      expect(visibility.theoryHoursPerSession).toBe(true);
    });

    it('shows J (topics available) when Theory = Yes AND Curriculum Ready = Yes (B=Yes, D=Yes)', () => {
      const state: Partial<SubjectConfigState> = {
        theoryRequired: true,
        theoryCurriculumReady: true,
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.theoryTopicsAvailable).toBe(true);
      expect(visibility.theorySessionsCount).toBe(true);
      expect(visibility.theoryHoursPerSession).toBe(true);
    });

    it('hides all Practical dependent fields (E, H, I, K, Tech) when Practical is not required (C = No)', () => {
      const state: Partial<SubjectConfigState> = {
        theoryRequired: true,
        practicalRequired: false,
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.practicalCurriculumReady).toBe(false);
      expect(visibility.practicalSessionsCount).toBe(false);
      expect(visibility.practicalHoursPerSession).toBe(false);
      expect(visibility.practicalTopicsAvailable).toBe(false);
      expect(visibility.practicalAssessmentType).toBe(false);
      expect(visibility.technologySection).toBe(false);

      expect(isFieldVisible('practicalCurriculumReady', state)).toBe(false);
      expect(isFieldVisible('practicalSessionsCount', state)).toBe(false);
      expect(isFieldVisible('practicalHoursPerSession', state)).toBe(false);
      expect(isFieldVisible('practicalTopicsAvailable', state)).toBe(false);
      expect(isFieldVisible('programmingLanguage', state)).toBe(false);
      expect(isFieldVisible('toolPlatform', state)).toBe(false);
    });

    it('shows E, H, I, and Practical Assessment Track when Practical is required (C = Yes)', () => {
      const state: Partial<SubjectConfigState> = { practicalRequired: true };
      const visibility = computeFieldVisibility(state);
      expect(visibility.practicalCurriculumReady).toBe(true);
      expect(visibility.practicalSessionsCount).toBe(true);
      expect(visibility.practicalHoursPerSession).toBe(true);
      expect(visibility.practicalAssessmentType).toBe(true);
      expect(visibility.technologySection).toBe(true);
    });

    it('shows programming fields and hides tool fields when track is PROGRAMMING', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalAssessmentType: 'PROGRAMMING',
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.programmingLanguage).toBe(true);
      expect(visibility.languageVersion).toBe(true);
      expect(visibility.frameworkLibrary).toBe(true);
      expect(visibility.runtimeCompiler).toBe(true);
      expect(visibility.toolPlatform).toBe(false);
      expect(visibility.toolVersion).toBe(false);
    });

    it('shows tool fields and hides programming fields when track is NON_PROGRAMMING', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalAssessmentType: 'NON_PROGRAMMING',
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.toolPlatform).toBe(true);
      expect(visibility.toolVersion).toBe(true);
      expect(visibility.environmentRequirements).toBe(true);
      expect(visibility.programmingLanguage).toBe(false);
      expect(visibility.languageVersion).toBe(false);
    });

    it('shows both programming and tool fields when track is MIXED', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalAssessmentType: 'MIXED',
      };
      const visibility = computeFieldVisibility(state);

      expect(visibility.programmingLanguage).toBe(true);
      expect(visibility.languageVersion).toBe(true);
      expect(visibility.toolPlatform).toBe(true);
      expect(visibility.toolVersion).toBe(true);
    });
  });

  describe('isFieldRequired', () => {
    it('requires basic fields name, code, theoryRequired, practicalRequired', () => {
      expect(isFieldRequired('name', {})).toBe(true);
      expect(isFieldRequired('code', {})).toBe(true);
      expect(isFieldRequired('theoryRequired', {})).toBe(true);
      expect(isFieldRequired('practicalRequired', {})).toBe(true);
    });

    it('requires theory session capacity (F & G) whenever Theory is enabled', () => {
      expect(
        isFieldRequired('theorySessionsCount', {
          theoryRequired: true,
        })
      ).toBe(true);

      expect(
        isFieldRequired('theoryHoursPerSession', {
          theoryRequired: true,
        })
      ).toBe(true);

      expect(
        isFieldRequired('theorySessionsCount', {
          theoryRequired: false,
        })
      ).toBe(false);
    });

    it('requires practical session capacity (H & I) whenever Practical is enabled', () => {
      expect(
        isFieldRequired('practicalSessionsCount', {
          practicalRequired: true,
        })
      ).toBe(true);

      expect(
        isFieldRequired('practicalHoursPerSession', {
          practicalRequired: true,
        })
      ).toBe(true);
    });

    it('requires programming language and version for PROGRAMMING track', () => {
      expect(
        isFieldRequired('programmingLanguage', {
          practicalRequired: true,
          practicalAssessmentType: 'PROGRAMMING',
        })
      ).toBe(true);
      expect(
        isFieldRequired('languageVersion', {
          practicalRequired: true,
          practicalAssessmentType: 'PROGRAMMING',
        })
      ).toBe(true);
      expect(
        isFieldRequired('toolPlatform', {
          practicalRequired: true,
          practicalAssessmentType: 'PROGRAMMING',
        })
      ).toBe(false);
    });

    it('requires tool platform and version for NON_PROGRAMMING track', () => {
      expect(
        isFieldRequired('toolPlatform', {
          practicalRequired: true,
          practicalAssessmentType: 'NON_PROGRAMMING',
        })
      ).toBe(true);
      expect(
        isFieldRequired('toolVersion', {
          practicalRequired: true,
          practicalAssessmentType: 'NON_PROGRAMMING',
        })
      ).toBe(true);
      expect(
        isFieldRequired('programmingLanguage', {
          practicalRequired: true,
          practicalAssessmentType: 'NON_PROGRAMMING',
        })
      ).toBe(false);
    });
  });

  describe('cleanupStaleValues & Session Capacity Preservation', () => {
    it('clears all theory fields when theoryRequired is toggled to false', () => {
      const state: Partial<SubjectConfigState> = {
        name: 'Distributed Systems',
        code: 'CS-501',
        theoryRequired: false,
        theoryCurriculumReady: true,
        theorySessionsCount: 20,
        theoryHoursPerSession: 1.5,
        theoryTopicsAvailable: true,
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.theoryCurriculumReady).toBe(false);
      expect(cleaned.theorySessionsCount).toBeNull();
      expect(cleaned.theoryHoursPerSession).toBeNull();
      expect(cleaned.theoryTopicsAvailable).toBe(false);
    });

    it('PRESERVES planned session capacity (F & G) when theoryCurriculumReady is toggled to true', () => {
      const state: Partial<SubjectConfigState> = {
        theoryRequired: true,
        theoryCurriculumReady: true,
        theorySessionsCount: 24,
        theoryHoursPerSession: 1.5,
        theoryTopicsAvailable: true,
      };

      const cleaned = cleanupStaleValues(state);
      // Capacity budget is preserved for Phase 2 validation!
      expect(cleaned.theorySessionsCount).toBe(24);
      expect(cleaned.theoryHoursPerSession).toBe(1.5);
      expect(cleaned.theoryTopicsAvailable).toBe(true);
    });

    it('clears J when theoryCurriculumReady is toggled to false', () => {
      const state: Partial<SubjectConfigState> = {
        theoryRequired: true,
        theoryCurriculumReady: false,
        theorySessionsCount: 15,
        theoryHoursPerSession: 1.0,
        theoryTopicsAvailable: true,
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.theorySessionsCount).toBe(15);
      expect(cleaned.theoryHoursPerSession).toBe(1.0);
      expect(cleaned.theoryTopicsAvailable).toBe(false);
    });

    it('clears all practical fields and tech stack when practicalRequired is toggled to false', () => {
      const state: Partial<SubjectConfigState> = {
        name: 'Web Engineering',
        code: 'CS-204',
        practicalRequired: false,
        practicalCurriculumReady: true,
        practicalSessionsCount: 12,
        practicalHoursPerSession: 2.0,
        practicalTopicsAvailable: true,
        practicalAssessmentType: 'PROGRAMMING',
        programmingLanguage: 'TypeScript',
        languageVersion: '5.4',
        frameworkLibrary: 'Next.js',
        runtimeCompiler: 'Node.js',
        devEnvironment: 'VS Code',
        toolPlatform: 'StarUML',
        toolVersion: '5.0',
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.practicalCurriculumReady).toBe(false);
      expect(cleaned.practicalSessionsCount).toBeNull();
      expect(cleaned.practicalHoursPerSession).toBeNull();
      expect(cleaned.practicalTopicsAvailable).toBe(false);
      expect(cleaned.practicalAssessmentType).toBeNull();
      expect(cleaned.programmingLanguage).toBeNull();
      expect(cleaned.languageVersion).toBeNull();
      expect(cleaned.toolPlatform).toBeNull();
      expect(cleaned.toolVersion).toBeNull();
    });

    it('PRESERVES planned practical session capacity (H & I) when practicalCurriculumReady is true', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalCurriculumReady: true,
        practicalSessionsCount: 12,
        practicalHoursPerSession: 2.0,
        practicalTopicsAvailable: true,
        practicalAssessmentType: 'NON_PROGRAMMING',
        toolPlatform: 'Cisco Packet Tracer',
        toolVersion: '8.2',
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.practicalSessionsCount).toBe(12);
      expect(cleaned.practicalHoursPerSession).toBe(2.0);
      expect(cleaned.practicalTopicsAvailable).toBe(true);
      expect(cleaned.toolPlatform).toBe('Cisco Packet Tracer');
      expect(cleaned.toolVersion).toBe('8.2');
      expect(cleaned.programmingLanguage).toBeNull();
    });

    it('clears tool fields when switching to PROGRAMMING track', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalAssessmentType: 'PROGRAMMING',
        programmingLanguage: 'Python',
        languageVersion: '3.11',
        toolPlatform: 'Cisco Packet Tracer',
        toolVersion: '8.2',
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.programmingLanguage).toBe('Python');
      expect(cleaned.languageVersion).toBe('3.11');
      expect(cleaned.toolPlatform).toBeNull();
      expect(cleaned.toolVersion).toBeNull();
    });

    it('clears programming fields when switching to NON_PROGRAMMING track', () => {
      const state: Partial<SubjectConfigState> = {
        practicalRequired: true,
        practicalAssessmentType: 'NON_PROGRAMMING',
        programmingLanguage: 'Python',
        languageVersion: '3.11',
        toolPlatform: 'StarUML',
        toolVersion: '5.0',
      };

      const cleaned = cleanupStaleValues(state);
      expect(cleaned.toolPlatform).toBe('StarUML');
      expect(cleaned.toolVersion).toBe('5.0');
      expect(cleaned.programmingLanguage).toBeNull();
      expect(cleaned.languageVersion).toBeNull();
    });
  });

  describe('validateModuleSelection', () => {
    it('returns false when neither module is selected', () => {
      expect(validateModuleSelection(false, false)).toBe(false);
    });

    it('returns true when Theory is enabled', () => {
      expect(validateModuleSelection(true, false)).toBe(true);
    });

    it('returns true when Practical is enabled', () => {
      expect(validateModuleSelection(false, true)).toBe(true);
    });

    it('returns true when both modules are enabled', () => {
      expect(validateModuleSelection(true, true)).toBe(true);
    });
  });
});
