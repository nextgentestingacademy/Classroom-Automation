import { describe, it, expect } from 'vitest';
import {
  cleanupStaleValues,
  type SubjectConfigState,
} from '@/lib/subject-config/dependencies';
import {
  subjectDraftSchema,
  subjectFinalizeSchema,
} from '@/lib/validations/subject';

describe('Subject Wizard End-to-End Lifecycle Flow', () => {
  it('navigates complete 5-step wizard flow from blank draft to finalized configuration', () => {
    // Step 1: Faculty initializes course draft with Basic Info
    const step1Input = {
      name: 'Computer Networks & Security',
      code: 'CS-402',
      theoryRequired: true,
      practicalRequired: true,
    };

    const draftParsed = subjectDraftSchema.safeParse(step1Input);
    expect(draftParsed.success).toBe(true);

    let state: Partial<SubjectConfigState> = {
      ...draftParsed.data,
    };

    // Step 2: Configure Theory Parameters (Curriculum Not Ready -> Set F & G)
    state = {
      ...state,
      theoryCurriculumReady: false,
      theorySessionsCount: 24,
      theoryHoursPerSession: 1.5,
    };
    state = cleanupStaleValues(state);
    expect(state.theorySessionsCount).toBe(24);
    expect(state.theoryHoursPerSession).toBe(1.5);
    expect(state.theoryTopicsAvailable).toBe(false);

    // Step 3: Configure Practical Parameters (Lab Manual Not Ready -> Set H, I, & Tech)
    state = {
      ...state,
      practicalCurriculumReady: false,
      practicalSessionsCount: 12,
      practicalHoursPerSession: 2.0,
      programmingLanguage: 'Python',
      languageVersion: '3.12',
      frameworkLibrary: 'Scapy',
      runtimeCompiler: 'CPython',
      devEnvironment: 'VS Code with Wireshark',
    };
    state = cleanupStaleValues(state);
    expect(state.practicalSessionsCount).toBe(12);
    expect(state.practicalHoursPerSession).toBe(2.0);
    expect(state.programmingLanguage).toBe('Python');
    expect(state.languageVersion).toBe('3.12');

    // Step 4: Validate in draft mode (partial state remains valid)
    const draftValidation = subjectDraftSchema.safeParse(state);
    expect(draftValidation.success).toBe(true);

    // Step 5: Finalize Configuration
    const finalizeValidation = subjectFinalizeSchema.safeParse(state);
    expect(finalizeValidation.success).toBe(true);

    if (finalizeValidation.success) {
      const finalized = {
        ...cleanupStaleValues(finalizeValidation.data),
        status: 'CONFIGURED',
      };
      expect(finalized.status).toBe('CONFIGURED');
      expect(finalized.name).toBe('Computer Networks & Security');
      expect(finalized.code).toBe('CS-402');
      expect(finalized.theoryRequired).toBe(true);
      expect(finalized.practicalRequired).toBe(true);
    }
  });

  it('automatically purges stale theory fields if faculty switches Theory toggle to No', () => {
    // Start with fully populated theory and practical state
    let state: Partial<SubjectConfigState> = {
      name: 'Mobile App Development',
      code: 'CS-403',
      theoryRequired: true,
      practicalRequired: true,
      theoryCurriculumReady: false,
      theorySessionsCount: 20,
      theoryHoursPerSession: 1.0,
      practicalCurriculumReady: false,
      practicalSessionsCount: 15,
      practicalHoursPerSession: 2.0,
      programmingLanguage: 'Kotlin',
      languageVersion: '1.9',
    };

    // Faculty toggles Theory Required to False
    state.theoryRequired = false;
    const cleaned = cleanupStaleValues(state);

    expect(cleaned.theoryRequired).toBe(false);
    expect(cleaned.theoryCurriculumReady).toBe(false);
    expect(cleaned.theorySessionsCount).toBeNull();
    expect(cleaned.theoryHoursPerSession).toBeNull();
    expect(cleaned.theoryTopicsAvailable).toBe(false);

    // Practical settings and tech stack remain intact
    expect(cleaned.practicalRequired).toBe(true);
    expect(cleaned.programmingLanguage).toBe('Kotlin');
    expect(cleaned.languageVersion).toBe('1.9');
    expect(cleaned.practicalSessionsCount).toBe(15);

    // Verification: Finalization passes for practical-only course
    const finalizeResult = subjectFinalizeSchema.safeParse(cleaned);
    expect(finalizeResult.success).toBe(true);
  });

  it('navigates complete flow for non-programming practical course (e.g. Cisco Packet Tracer)', () => {
    // Step 1: Basic info with practical required
    const basicInfo = {
      name: 'Computer Networks Simulation Lab',
      code: 'NET-301',
      theoryRequired: false,
      practicalRequired: true,
    };
    expect(subjectDraftSchema.safeParse(basicInfo).success).toBe(true);

    // Step 2: Configure non-programming practical parameters
    let state: Partial<SubjectConfigState> = {
      ...basicInfo,
      practicalCurriculumReady: false,
      practicalSessionsCount: 16,
      practicalHoursPerSession: 2.0,
      practicalAssessmentType: 'NON_PROGRAMMING',
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2.1',
      environmentRequirements: 'Windows 10/11 or Ubuntu 22.04 with GUI desktop and minimum 8GB RAM',
    };

    state = cleanupStaleValues(state);

    // Verify non-programming attributes are preserved and programmingLanguage is cleaned/absent
    expect(state.practicalAssessmentType).toBe('NON_PROGRAMMING');
    expect(state.toolPlatform).toBe('Cisco Packet Tracer');
    expect(state.toolVersion).toBe('8.2.1');
    expect(state.programmingLanguage).toBeNull();
    expect(state.practicalSessionsCount).toBe(16);
    expect(state.practicalHoursPerSession).toBe(2.0);

    // Step 3: Validate draft mode
    const draftValidation = subjectDraftSchema.safeParse(state);
    expect(draftValidation.success).toBe(true);

    // Step 4: Finalize non-programming configuration
    const finalizeValidation = subjectFinalizeSchema.safeParse(state);
    expect(finalizeValidation.success).toBe(true);

    if (finalizeValidation.success) {
      const finalized = {
        ...cleanupStaleValues(finalizeValidation.data),
        status: 'CONFIGURED',
      };
      expect(finalized.status).toBe('CONFIGURED');
      expect(finalized.practicalAssessmentType).toBe('NON_PROGRAMMING');
      expect(finalized.toolPlatform).toBe('Cisco Packet Tracer');
      expect(finalized.programmingLanguage).toBeNull();
    }
  });
});
