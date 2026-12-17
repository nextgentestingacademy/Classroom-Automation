import { describe, it, expect } from 'vitest';
import { determineCurriculumScenario } from '@/lib/curriculum/decision';
import type { Subject } from '@/lib/db/schema/subjects';

describe('Curriculum Decision Engine (src/lib/curriculum/decision.ts)', () => {
  const baseSubject: Subject = {
    id: 'subj-1111-2222-3333',
    instituteId: 'inst-1111-2222-3333',
    facultyId: 'fac-1111-2222-3333',
    name: 'Operating Systems & System Architecture',
    code: 'CS-301',
    theoryRequired: true,
    practicalRequired: true,
    theoryCurriculumReady: false,
    practicalCurriculumReady: false,
    theorySessionsCount: 20,
    theoryHoursPerSession: '1.5',
    practicalSessionsCount: 10,
    practicalHoursPerSession: '2.0',
    theoryTopicsAvailable: false,
    practicalTopicsAvailable: false,
    practicalAssessmentType: 'PROGRAMMING',
    programmingLanguage: 'C',
    languageVersion: 'C17',
    frameworkLibrary: 'POSIX Threads',
    runtimeCompiler: 'GCC',
    devEnvironment: 'Linux Terminal / GDB',
    toolPlatform: null,
    toolVersion: null,
    environmentRequirements: null,
    technologyConfig: {},
    status: 'CONFIGURED',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  describe('Scenario Routing', () => {
    it('routes to Scenario A (Generative Synthesis) when curriculum is not ready', () => {
      const decision = determineCurriculumScenario(baseSubject, 'THEORY');
      expect(decision.enabled).toBe(true);
      expect(decision.scenario).toBe('SCENARIO_A');
      expect(decision.sessionCount).toBe(20);
      expect(decision.hoursPerSession).toBe(1.5);
      expect(decision.totalAllocatedHours).toBe(30.0);
      expect(decision.rationale).toContain('Scenario A');
    });

    it('routes to Scenario B (Document Transformation) when curriculum exists but session topics do not', () => {
      const subject: Subject = {
        ...baseSubject,
        theoryCurriculumReady: true,
        theoryTopicsAvailable: false,
      };
      const decision = determineCurriculumScenario(subject, 'THEORY');
      expect(decision.enabled).toBe(true);
      expect(decision.scenario).toBe('SCENARIO_B');
      expect(decision.sessionCount).toBe(20);
      expect(decision.hoursPerSession).toBe(1.5);
      expect(decision.totalAllocatedHours).toBe(30.0);
      expect(decision.rationale).toContain('Scenario B');
    });

    it('routes to Scenario C (Session Normalization) when curriculum and session topics are both available', () => {
      const subject: Subject = {
        ...baseSubject,
        theoryCurriculumReady: true,
        theoryTopicsAvailable: true,
      };
      const decision = determineCurriculumScenario(subject, 'THEORY');
      expect(decision.enabled).toBe(true);
      expect(decision.scenario).toBe('SCENARIO_C');
      expect(decision.sessionCount).toBe(20);
      expect(decision.hoursPerSession).toBe(1.5);
      expect(decision.totalAllocatedHours).toBe(30.0);
      expect(decision.rationale).toContain('Scenario C');
    });
  });

  describe('Multi-Track Practical Technology Context', () => {
    it('routes programming practical track with language metadata', () => {
      const decision = determineCurriculumScenario(baseSubject, 'PRACTICAL');
      expect(decision.enabled).toBe(true);
      expect(decision.scenario).toBe('SCENARIO_A');
      expect(decision.sessionCount).toBe(10);
      expect(decision.hoursPerSession).toBe(2.0);
      expect(decision.totalAllocatedHours).toBe(20.0);
      expect(decision.technologyContext?.assessmentType).toBe('PROGRAMMING');
      expect(decision.technologyContext?.programmingLanguage).toBe('C');
      expect(decision.technologyContext?.languageVersion).toBe('C17');
    });

    it('routes non-programming practical track with tool platform context (e.g. Cisco Packet Tracer)', () => {
      const netSubject: Subject = {
        ...baseSubject,
        name: 'Computer Networks Lab',
        code: 'NET-201',
        practicalAssessmentType: 'NON_PROGRAMMING',
        toolPlatform: 'Cisco Packet Tracer',
        toolVersion: '8.2',
        programmingLanguage: null,
        languageVersion: null,
        environmentRequirements: 'Windows 11 / Ubuntu 22.04 with GUI desktop',
      };
      const decision = determineCurriculumScenario(netSubject, 'PRACTICAL');
      expect(decision.enabled).toBe(true);
      expect(decision.technologyContext?.assessmentType).toBe('NON_PROGRAMMING');
      expect(decision.technologyContext?.toolPlatform).toBe('Cisco Packet Tracer');
      expect(decision.technologyContext?.toolVersion).toBe('8.2');
      expect(decision.technologyContext?.environmentRequirements).toContain('Ubuntu');
    });

    it('routes mixed practical track with both tools and code', () => {
      const iotSubject: Subject = {
        ...baseSubject,
        practicalAssessmentType: 'MIXED',
        toolPlatform: 'Proteus Design Suite',
        toolVersion: '8.13',
        programmingLanguage: 'C++',
        languageVersion: 'Embedded C++17',
      };
      const decision = determineCurriculumScenario(iotSubject, 'PRACTICAL');
      expect(decision.technologyContext?.assessmentType).toBe('MIXED');
      expect(decision.technologyContext?.toolPlatform).toBe('Proteus Design Suite');
      expect(decision.technologyContext?.programmingLanguage).toBe('C++');
    });
  });

  describe('Disabled Module Protection', () => {
    it('returns enabled = false and 0 sessions for disabled theory module', () => {
      const practicalOnlySubject: Subject = {
        ...baseSubject,
        theoryRequired: false,
        practicalRequired: true,
      };
      const decision = determineCurriculumScenario(practicalOnlySubject, 'THEORY');
      expect(decision.enabled).toBe(false);
      expect(decision.sessionCount).toBe(0);
      expect(decision.totalAllocatedHours).toBe(0);
      expect(decision.rationale).toContain('disabled');
    });

    it('returns enabled = false and 0 sessions for disabled practical module', () => {
      const theoryOnlySubject: Subject = {
        ...baseSubject,
        theoryRequired: true,
        practicalRequired: false,
      };
      const decision = determineCurriculumScenario(theoryOnlySubject, 'PRACTICAL');
      expect(decision.enabled).toBe(false);
      expect(decision.sessionCount).toBe(0);
      expect(decision.totalAllocatedHours).toBe(0);
      expect(decision.rationale).toContain('disabled');
    });
  });
});
