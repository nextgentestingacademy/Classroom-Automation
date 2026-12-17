import type { Subject } from '../db/schema/subjects';
import type { CurriculumTrackType, CurriculumScenario } from './types';

export interface CurriculumScenarioDecision {
  trackType: CurriculumTrackType;
  enabled: boolean;
  scenario: CurriculumScenario;
  sessionCount: number;
  hoursPerSession: number;
  totalAllocatedHours: number;
  technologyContext?: {
    assessmentType: 'PROGRAMMING' | 'NON_PROGRAMMING' | 'MIXED';
    toolPlatform?: string | null;
    toolVersion?: string | null;
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    frameworkLibrary?: string | null;
    runtimeCompiler?: string | null;
    devEnvironment?: string | null;
    environmentRequirements?: string | null;
  };
  rationale: string;
}

/**
 * Determines the curriculum scenario and capacity parameters for a subject and track.
 * Follows the 3 canonical scenarios defined in project specifications:
 * - Scenario A: No curriculum ready -> Generative AI synthesis
 * - Scenario B: Document exists, no session topics -> Transform existing document
 * - Scenario C: Session topics exist -> Normalize and enhance structure
 */
export function determineCurriculumScenario(
  subject: Subject,
  trackType: CurriculumTrackType
): CurriculumScenarioDecision {
  if (trackType === 'THEORY') {
    if (!subject.theoryRequired) {
      return {
        trackType: 'THEORY',
        enabled: false,
        scenario: 'SCENARIO_A',
        sessionCount: 0,
        hoursPerSession: 0,
        totalAllocatedHours: 0,
        rationale: 'Theory module is disabled for this subject.',
      };
    }

    const sessionCount = subject.theorySessionsCount ?? 15;
    const hoursPerSession = Number(subject.theoryHoursPerSession ?? 1.0);
    const totalAllocatedHours = Number((sessionCount * hoursPerSession).toFixed(1));

    if (!subject.theoryCurriculumReady) {
      return {
        trackType: 'THEORY',
        enabled: true,
        scenario: 'SCENARIO_A',
        sessionCount,
        hoursPerSession,
        totalAllocatedHours,
        rationale:
          'Theory curriculum is not ready (Field D = No). Routing to Scenario A (Generative AI Synthesis from Course Parameters).',
      };
    }

    if (!subject.theoryTopicsAvailable) {
      return {
        trackType: 'THEORY',
        enabled: true,
        scenario: 'SCENARIO_B',
        sessionCount,
        hoursPerSession,
        totalAllocatedHours,
        rationale:
          'Theory curriculum document is available but session-wise breakdown is not provided (Field J = No). Routing to Scenario B (Curriculum Transformation).',
      };
    }

    return {
      trackType: 'THEORY',
      enabled: true,
      scenario: 'SCENARIO_C',
      sessionCount,
      hoursPerSession,
      totalAllocatedHours,
      rationale:
        'Theory curriculum and session-wise topics are already available (Field J = Yes). Routing to Scenario C (Session Normalization & Learning Outcome Enrichment).',
    };
  }

  // Practical Track
  if (!subject.practicalRequired) {
    return {
      trackType: 'PRACTICAL',
      enabled: false,
      scenario: 'SCENARIO_A',
      sessionCount: 0,
      hoursPerSession: 0,
      totalAllocatedHours: 0,
      rationale: 'Practical module is disabled for this subject.',
    };
  }

  const sessionCount = subject.practicalSessionsCount ?? 10;
  const hoursPerSession = Number(subject.practicalHoursPerSession ?? 2.0);
  const totalAllocatedHours = Number((sessionCount * hoursPerSession).toFixed(1));

  const techContext = {
    assessmentType: subject.practicalAssessmentType ?? 'PROGRAMMING',
    toolPlatform: subject.toolPlatform,
    toolVersion: subject.toolVersion,
    programmingLanguage: subject.programmingLanguage,
    languageVersion: subject.languageVersion,
    frameworkLibrary: subject.frameworkLibrary,
    runtimeCompiler: subject.runtimeCompiler,
    devEnvironment: subject.devEnvironment,
    environmentRequirements: subject.environmentRequirements,
  };

  if (!subject.practicalCurriculumReady) {
    return {
      trackType: 'PRACTICAL',
      enabled: true,
      scenario: 'SCENARIO_A',
      sessionCount,
      hoursPerSession,
      totalAllocatedHours,
      technologyContext: techContext,
      rationale:
        'Practical lab curriculum is not ready (Field E = No). Routing to Scenario A (Generative AI Synthesis with Technology Context).',
    };
  }

  if (!subject.practicalTopicsAvailable) {
    return {
      trackType: 'PRACTICAL',
      enabled: true,
      scenario: 'SCENARIO_B',
      sessionCount,
      hoursPerSession,
      totalAllocatedHours,
      technologyContext: techContext,
      rationale:
        'Practical lab document is available but session topics are not provided (Field K = No). Routing to Scenario B (Lab Manual Transformation).',
    };
  }

  return {
    trackType: 'PRACTICAL',
    enabled: true,
    scenario: 'SCENARIO_C',
    sessionCount,
    hoursPerSession,
    totalAllocatedHours,
    technologyContext: techContext,
    rationale:
      'Practical lab exercises and session topics already exist (Field K = Yes). Routing to Scenario C (Lab Normalization & Alignment).',
  };
}
