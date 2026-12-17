/**
 * Form Dependency Engine for Subject Configuration (Fields A through K & Practical Technology)
 * Single source of truth for:
 * - Field visibility
 * - Field requirement
 * - Conditional stale data cleanup
 * - Consistency verification
 * - Session capacity preservation
 * Specification: docs/01_product_requirements.md Section 3.1 & Phase 1 Readiness Review
 */

export type PracticalAssessmentType = 'PROGRAMMING' | 'NON_PROGRAMMING' | 'MIXED';

export interface SubjectConfigState {
  name: string;
  code: string;
  theoryRequired: boolean; // B
  practicalRequired: boolean; // C
  theoryCurriculumReady?: boolean | null; // D
  practicalCurriculumReady?: boolean | null; // E
  theorySessionsCount?: number | null; // F
  theoryHoursPerSession?: number | null; // G
  practicalSessionsCount?: number | null; // H
  practicalHoursPerSession?: number | null; // I
  theoryTopicsAvailable?: boolean | null; // J
  practicalTopicsAvailable?: boolean | null; // K

  // Practical Assessment Track & Technology Model
  practicalAssessmentType?: PracticalAssessmentType | null;
  programmingLanguage?: string | null;
  languageVersion?: string | null;
  frameworkLibrary?: string | null;
  runtimeCompiler?: string | null;
  devEnvironment?: string | null;
  toolPlatform?: string | null;
  toolVersion?: string | null;
  environmentRequirements?: string | null;
}

export type SubjectConfigField =
  | 'name'
  | 'code'
  | 'theoryRequired' // B
  | 'practicalRequired' // C
  | 'theoryCurriculumReady' // D
  | 'practicalCurriculumReady' // E
  | 'theorySessionsCount' // F
  | 'theoryHoursPerSession' // G
  | 'practicalSessionsCount' // H
  | 'practicalHoursPerSession' // I
  | 'theoryTopicsAvailable' // J
  | 'practicalTopicsAvailable' // K
  | 'practicalAssessmentType'
  | 'programmingLanguage'
  | 'languageVersion'
  | 'frameworkLibrary'
  | 'runtimeCompiler'
  | 'devEnvironment'
  | 'toolPlatform'
  | 'toolVersion'
  | 'environmentRequirements';

export interface FieldVisibilityMatrix {
  name: boolean;
  code: boolean;
  theoryRequired: boolean;
  practicalRequired: boolean;
  theoryCurriculumReady: boolean;
  practicalCurriculumReady: boolean;
  theorySessionsCount: boolean;
  theoryHoursPerSession: boolean;
  practicalSessionsCount: boolean;
  practicalHoursPerSession: boolean;
  theoryTopicsAvailable: boolean;
  practicalTopicsAvailable: boolean;
  practicalAssessmentType: boolean;
  programmingLanguage: boolean;
  languageVersion: boolean;
  frameworkLibrary: boolean;
  runtimeCompiler: boolean;
  devEnvironment: boolean;
  toolPlatform: boolean;
  toolVersion: boolean;
  environmentRequirements: boolean;
  technologySection: boolean;
}

/**
 * Computes visibility for all configuration fields based on current state.
 */
export function computeFieldVisibility(state: Partial<SubjectConfigState>): FieldVisibilityMatrix {
  const bTheoryRequired = Boolean(state.theoryRequired);
  const cPracticalRequired = Boolean(state.practicalRequired);
  const dTheoryCurriculumReady = state.theoryCurriculumReady === true;
  const ePracticalCurriculumReady = state.practicalCurriculumReady === true;

  const assessmentType = state.practicalAssessmentType || 'PROGRAMMING';
  const showProgramming = cPracticalRequired && (assessmentType === 'PROGRAMMING' || assessmentType === 'MIXED');
  const showNonProgramming = cPracticalRequired && (assessmentType === 'NON_PROGRAMMING' || assessmentType === 'MIXED');

  return {
    // Fields A, B, C are always visible
    name: true,
    code: true,
    theoryRequired: true,
    practicalRequired: true,

    // D is visible only when B = Yes
    theoryCurriculumReady: bTheoryRequired,

    // E is visible only when C = Yes
    practicalCurriculumReady: cPracticalRequired,

    // F and G represent planned session capacity budget - visible whenever B = Yes
    theorySessionsCount: bTheoryRequired,
    theoryHoursPerSession: bTheoryRequired,

    // H and I represent planned practical session capacity budget - visible whenever C = Yes
    practicalSessionsCount: cPracticalRequired,
    practicalHoursPerSession: cPracticalRequired,

    // J is visible only when D = Yes
    theoryTopicsAvailable: bTheoryRequired && dTheoryCurriculumReady,

    // K is visible only when E = Yes
    practicalTopicsAvailable: cPracticalRequired && ePracticalCurriculumReady,

    // Practical assessment track selector
    practicalAssessmentType: cPracticalRequired,

    // Programming track fields
    programmingLanguage: showProgramming,
    languageVersion: showProgramming,
    frameworkLibrary: showProgramming,
    runtimeCompiler: showProgramming,

    // Non-programming track fields
    toolPlatform: showNonProgramming,
    toolVersion: showNonProgramming,
    environmentRequirements: showNonProgramming,

    // Development environment is useful for both tracks
    devEnvironment: cPracticalRequired,

    // Technology section is visible when C = Yes
    technologySection: cPracticalRequired,
  };
}

/**
 * Checks if a specific field is currently visible.
 */
export function isFieldVisible(field: SubjectConfigField, state: Partial<SubjectConfigState>): boolean {
  const visibility = computeFieldVisibility(state);
  return visibility[field] ?? false;
}

/**
 * Checks if a specific field is mandatory for final configuration.
 */
export function isFieldRequired(field: SubjectConfigField, state: Partial<SubjectConfigState>): boolean {
  if (!isFieldVisible(field, state)) {
    return false;
  }

  const assessmentType = state.practicalAssessmentType || 'PROGRAMMING';

  switch (field) {
    case 'name':
    case 'code':
    case 'theoryRequired':
    case 'practicalRequired':
      return true;

    case 'theoryCurriculumReady':
      return Boolean(state.theoryRequired);

    case 'practicalCurriculumReady':
      return Boolean(state.practicalRequired);

    case 'theorySessionsCount':
    case 'theoryHoursPerSession':
      return Boolean(state.theoryRequired);

    case 'practicalSessionsCount':
    case 'practicalHoursPerSession':
      return Boolean(state.practicalRequired);

    case 'theoryTopicsAvailable':
      return Boolean(state.theoryRequired && state.theoryCurriculumReady === true);

    case 'practicalTopicsAvailable':
      return Boolean(state.practicalRequired && state.practicalCurriculumReady === true);

    case 'practicalAssessmentType':
      return Boolean(state.practicalRequired);

    case 'programmingLanguage':
    case 'languageVersion':
      return Boolean(state.practicalRequired && assessmentType === 'PROGRAMMING');

    case 'toolPlatform':
    case 'toolVersion':
      return Boolean(state.practicalRequired && assessmentType === 'NON_PROGRAMMING');

    case 'frameworkLibrary':
    case 'runtimeCompiler':
    case 'devEnvironment':
    case 'environmentRequirements':
      return false; // Optional context
    default:
      return false;
  }
}

/**
 * Cleans up stale dependent values when upstream answers change.
 * Prevents contradictory subject configurations from reaching the database.
 * Preserves session capacity limits (F, G, H, I) for Phase 2 curriculum validation.
 */
export function cleanupStaleValues<T extends Partial<SubjectConfigState>>(state: T): T {
  const cleaned: T = { ...state };

  // 1. If Theory is NOT required, clear all theory-specific fields
  if (!cleaned.theoryRequired) {
    cleaned.theoryCurriculumReady = false;
    cleaned.theorySessionsCount = null;
    cleaned.theoryHoursPerSession = null;
    cleaned.theoryTopicsAvailable = false;
  } else {
    // Theory is required: ensure planned capacity has valid defaults if null/undefined
    if (cleaned.theorySessionsCount === null || cleaned.theorySessionsCount === undefined) {
      cleaned.theorySessionsCount = 15;
    }
    if (cleaned.theoryHoursPerSession === null || cleaned.theoryHoursPerSession === undefined) {
      cleaned.theoryHoursPerSession = 1.0;
    }
    // If Theory Curriculum is NOT ready (D = No), clear session topics flag (J)
    if (cleaned.theoryCurriculumReady === false) {
      cleaned.theoryTopicsAvailable = false;
    }
  }

  // 2. If Practical is NOT required, clear all practical-specific fields & technology
  if (!cleaned.practicalRequired) {
    cleaned.practicalCurriculumReady = false;
    cleaned.practicalSessionsCount = null;
    cleaned.practicalHoursPerSession = null;
    cleaned.practicalTopicsAvailable = false;
    cleaned.practicalAssessmentType = null;
    cleaned.programmingLanguage = null;
    cleaned.languageVersion = null;
    cleaned.frameworkLibrary = null;
    cleaned.runtimeCompiler = null;
    cleaned.devEnvironment = null;
    cleaned.toolPlatform = null;
    cleaned.toolVersion = null;
    cleaned.environmentRequirements = null;
  } else {
    // Practical is required: ensure planned capacity has valid defaults if null/undefined
    if (cleaned.practicalSessionsCount === null || cleaned.practicalSessionsCount === undefined) {
      cleaned.practicalSessionsCount = 10;
    }
    if (cleaned.practicalHoursPerSession === null || cleaned.practicalHoursPerSession === undefined) {
      cleaned.practicalHoursPerSession = 2.0;
    }
    if (!cleaned.practicalAssessmentType) {
      cleaned.practicalAssessmentType = 'PROGRAMMING';
    }

    // If Practical Curriculum is NOT ready (E = No), clear session topics flag (K)
    if (cleaned.practicalCurriculumReady === false) {
      cleaned.practicalTopicsAvailable = false;
    }

    // Clean up cross-track stale fields
    if (cleaned.practicalAssessmentType === 'PROGRAMMING') {
      cleaned.toolPlatform = null;
      cleaned.toolVersion = null;
      cleaned.environmentRequirements = null;
    } else if (cleaned.practicalAssessmentType === 'NON_PROGRAMMING') {
      cleaned.programmingLanguage = null;
      cleaned.languageVersion = null;
      cleaned.frameworkLibrary = null;
      cleaned.runtimeCompiler = null;
    }
  }

  return cleaned;
}

/**
 * Validates that at least one module (Theory or Practical) is enabled.
 */
export function validateModuleSelection(theoryRequired: boolean, practicalRequired: boolean): boolean {
  return theoryRequired || practicalRequired;
}
