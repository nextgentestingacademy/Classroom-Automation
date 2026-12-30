import { validateRegenerationInstruction } from '../curriculum/regeneration-validator';
import { SelectiveRegenerationEngine } from '../curriculum/selective-regeneration-engine';
import {
  DEMO_IDS,
  demoSubjects,
  demoCurriculum,
  demoCurriculumVersion,
  demoCurriculumModules,
  demoCurriculumSessions,
  demoCurriculumTopics,
  demoCurriculumLearningOutcomes,
  demoSessionContent,
  demoSessionContentVersion,
  demoTheoryContentSections,
  demoSessionCompletion,
  demoParticipantNote,
  demoParticipantNoteVersion,
  demoParticipantNotesMarkdown,
  demoParticipantNotesHtml,
  demoParticipantNotesChecksum,
} from './demo-data';
import type {
  CurriculumTrackType,
  CurriculumModuleItem,
  CurriculumSessionItem,
  StructuredCurriculumTree,
  CurriculumQualityReviewRecord,
  ValidationSummary,
} from '../curriculum/types';
import { analyzeSubjectDomain } from '../curriculum/domain-analyzer';
import { validateCurriculumDeterministically } from '../curriculum/deterministic-validator';
import {
  computeCurriculumContentHash,
  markFindingsStale,
} from '../curriculum/quality-review-service';

// Use global singleton across development HMR reloads
const g = global as unknown as {
  _devSubjects?: Map<string, any>;
  _devCurricula?: Map<string, any>;
  _devDocuments?: Map<string, any[]>;
  _devQualityReviews?: Map<string, CurriculumQualityReviewRecord[]>;
};

if (!g._devQualityReviews) {
  g._devQualityReviews = new Map<string, CurriculumQualityReviewRecord[]>();
}

const seededCSubject = {
  id: 'sub-dev-c',
  instituteId: DEMO_IDS.INSTITUTE,
  facultyId: DEMO_IDS.FACULTY_USER,
  name: 'Art of Programming using C',
  code: 'CS-101',
  theoryRequired: true,
  practicalRequired: false,
  theoryCurriculumReady: false,
  practicalCurriculumReady: false,
  theorySessionsCount: 15,
  theoryHoursPerSession: '1.0',
  practicalSessionsCount: 0,
  practicalHoursPerSession: '0.0',
  theoryTopicsAvailable: false,
  practicalTopicsAvailable: false,
  practicalAssessmentType: 'PROGRAMMING',
  programmingLanguage: 'C',
  languageVersion: 'C17',
  status: 'CONFIGURED',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const seededPhotoSubject = {
  id: 'sub-dev-photo',
  instituteId: DEMO_IDS.INSTITUTE,
  facultyId: DEMO_IDS.FACULTY_USER,
  name: 'Digital Photography and Visual Arts',
  code: 'ART-201',
  theoryRequired: false,
  practicalRequired: true,
  theoryCurriculumReady: false,
  practicalCurriculumReady: false,
  theorySessionsCount: 0,
  theoryHoursPerSession: '0.0',
  practicalSessionsCount: 10,
  practicalHoursPerSession: '2.0',
  theoryTopicsAvailable: false,
  practicalTopicsAvailable: false,
  practicalAssessmentType: 'NON_PROGRAMMING',
  toolPlatform: 'Adobe Lightroom & Camera RAW',
  toolVersion: '2024',
  status: 'CONFIGURED',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const seededFrenchSubject = {
  id: 'sub-dev-french',
  instituteId: DEMO_IDS.INSTITUTE,
  facultyId: DEMO_IDS.FACULTY_USER,
  name: 'French for Beginners',
  code: 'FR-101',
  theoryRequired: true,
  practicalRequired: false,
  theoryCurriculumReady: false,
  practicalCurriculumReady: false,
  theorySessionsCount: 15,
  theoryHoursPerSession: '1.0',
  practicalSessionsCount: 0,
  practicalHoursPerSession: '0.0',
  theoryTopicsAvailable: false,
  practicalTopicsAvailable: false,
  practicalAssessmentType: null,
  status: 'CONFIGURED',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const seededJavaSubject = {
  id: 'sub-dev-java',
  instituteId: DEMO_IDS.INSTITUTE,
  facultyId: DEMO_IDS.FACULTY_USER,
  name: 'Java for Beginners',
  code: 'JAVA-101',
  theoryRequired: true,
  practicalRequired: true,
  theoryCurriculumReady: false,
  practicalCurriculumReady: false,
  theorySessionsCount: 15,
  theoryHoursPerSession: '2.0',
  practicalSessionsCount: 10,
  practicalHoursPerSession: '2.0',
  theoryTopicsAvailable: false,
  practicalTopicsAvailable: false,
  practicalAssessmentType: 'PROGRAMMING',
  programmingLanguage: 'Java',
  languageVersion: '21',
  status: 'CONFIGURED',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const seededGibberishSubject = {
  id: 'sub-dev-gibberish',
  instituteId: DEMO_IDS.INSTITUTE,
  facultyId: DEMO_IDS.FACULTY_USER,
  name: 'Rwrerw4t4',
  code: 'GIB-999',
  theoryRequired: true,
  practicalRequired: false,
  theoryCurriculumReady: false,
  practicalCurriculumReady: false,
  theorySessionsCount: 15,
  theoryHoursPerSession: '1.0',
  practicalSessionsCount: 0,
  practicalHoursPerSession: '0.0',
  theoryTopicsAvailable: false,
  practicalTopicsAvailable: false,
  practicalAssessmentType: null,
  status: 'CONFIGURED',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

if (!g._devSubjects) {
  g._devSubjects = new Map<string, any>(demoSubjects.map((s) => [s.id || '', s] as [string, any]));
}
g._devSubjects.set(seededCSubject.id, seededCSubject);
g._devSubjects.set(seededPhotoSubject.id, seededPhotoSubject);
g._devSubjects.set(seededFrenchSubject.id, seededFrenchSubject);
g._devSubjects.set(seededJavaSubject.id, seededJavaSubject);
g._devSubjects.set(seededGibberishSubject.id, seededGibberishSubject);
if (!g._devCurricula) {
  g._devCurricula = new Map<string, any>();
  g._devCurricula.set(`${DEMO_IDS.SUBJECT_DBMS}-THEORY`, {
    curriculum: demoCurriculum,
    currentVersion: demoCurriculumVersion,
    versions: [demoCurriculumVersion],
    decision: {
      scenario: 'SCENARIO_A' as const,
      sessionCount: 15,
      hoursPerSession: 1.0,
      totalAllocatedHours: 15.0,
      hasExistingDocument: false,
      hasAvailableTopics: false,
      rationale: 'Seeded authoritative v1.0 curriculum for Database Management Systems',
    },
  });

  const cTree = generateMockCurriculumTree({
    courseTitle: 'Art of Programming using C',
    trackType: 'THEORY',
    sessionCount: 15,
    hoursPerSession: 1.0,
    technologyContext: { programmingLanguage: 'C', languageVersion: 'C17' },
  });
  const cVersion = {
    id: 'ver-c-draft-1',
    curriculumId: 'curr-dev-c',
    versionNumber: '0.1',
    versionMajor: 0,
    versionMinor: 1,
    status: 'DRAFT' as const,
    isAuthoritative: false,
    structureSnapshot: cTree,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  g._devCurricula.set('sub-dev-c-THEORY', {
    curriculum: { id: 'curr-dev-c', instituteId: DEMO_IDS.INSTITUTE, subjectId: 'sub-dev-c', type: 'THEORY', status: 'DRAFT', currentVersionId: 'ver-c-draft-1' },
    currentVersion: cVersion,
    versions: [cVersion],
    subject: seededCSubject,
  });

  const photoTree = generateMockCurriculumTree({
    courseTitle: 'Digital Photography and Visual Arts',
    trackType: 'PRACTICAL',
    sessionCount: 10,
    hoursPerSession: 2.0,
    technologyContext: { toolPlatform: 'Adobe Lightroom & Camera RAW', toolVersion: '2024' },
  });
  const photoVersion = {
    id: 'ver-photo-draft-1',
    curriculumId: 'curr-dev-photo',
    versionNumber: '0.1',
    versionMajor: 0,
    versionMinor: 1,
    status: 'DRAFT' as const,
    isAuthoritative: false,
    structureSnapshot: photoTree,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  g._devCurricula.set('sub-dev-photo-PRACTICAL', {
    curriculum: { id: 'curr-dev-photo', instituteId: DEMO_IDS.INSTITUTE, subjectId: 'sub-dev-photo', type: 'PRACTICAL', status: 'DRAFT', currentVersionId: 'ver-photo-draft-1' },
    currentVersion: photoVersion,
    versions: [photoVersion],
    subject: seededPhotoSubject,
  });

  const frenchTree = generateMockCurriculumTree({
    courseTitle: 'French for Beginners',
    trackType: 'THEORY',
    sessionCount: 15,
    hoursPerSession: 1.0,
  });
  const frenchVersion = {
    id: 'ver-french-draft-1',
    curriculumId: 'curr-dev-french',
    versionNumber: '0.1',
    versionMajor: 0,
    versionMinor: 1,
    status: 'DRAFT' as const,
    isAuthoritative: false,
    structureSnapshot: frenchTree,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  g._devCurricula.set('sub-dev-french-THEORY', {
    curriculum: { id: 'curr-dev-french', instituteId: DEMO_IDS.INSTITUTE, subjectId: 'sub-dev-french', type: 'THEORY', status: 'DRAFT', currentVersionId: 'ver-french-draft-1' },
    currentVersion: frenchVersion,
    versions: [frenchVersion],
    subject: seededFrenchSubject,
  });
}
if (!g._devDocuments) {
  g._devDocuments = new Map<string, any[]>();
}

export function getDevSubjects(role: string, userId: string) {
  const all = Array.from(g._devSubjects!.values());
  if (role === 'SUPER_ADMIN' || role === 'INSTITUTE_ADMIN') {
    return all;
  }
  if (role === 'FACULTY') {
    return all.filter((s) => s.facultyId === userId);
  }
  return all;
}

export function getDevSubject(subjectId: string) {
  return g._devSubjects!.get(subjectId) || null;
}

export function saveDevSubject(subject: any) {
  g._devSubjects!.set(subject.id, subject);
  return subject;
}

export function getDevDocuments(subjectId: string) {
  return g._devDocuments!.get(subjectId) || [];
}

export function saveDevDocument(subjectId: string, doc: any) {
  const list = g._devDocuments!.get(subjectId) || [];
  list.push(doc);
  g._devDocuments!.set(subjectId, list);
  return doc;
}

export function getDevCurriculum(subjectId: string, trackType: string) {
  const currData = g._devCurricula!.get(`${subjectId}-${trackType}`) || null;
  if (!currData) return null;
  const reviewHistory = currData.curriculum?.id
    ? getDevQualityReviews(currData.curriculum.id)
    : [];
  return {
    ...currData,
    reviewHistory,
  };
}

export function saveDevCurriculum(subjectId: string, trackType: string, payload: any) {
  g._devCurricula!.set(`${subjectId}-${trackType}`, payload);
  return payload;
}

export function appendDevQualityReview(record: CurriculumQualityReviewRecord): CurriculumQualityReviewRecord {
  if (!g._devQualityReviews) {
    g._devQualityReviews = new Map<string, CurriculumQualityReviewRecord[]>();
  }
  const existing = g._devQualityReviews.get(record.curriculumId) || [];
  // Store immutable cloned snapshot (append-only, never overwrite existing records)
  const frozenCopy: CurriculumQualityReviewRecord = JSON.parse(JSON.stringify(record));
  g._devQualityReviews.set(record.curriculumId, [...existing, frozenCopy]);
  return JSON.parse(JSON.stringify(frozenCopy));
}

export function getDevQualityReviews(curriculumId: string): CurriculumQualityReviewRecord[] {
  if (!g._devQualityReviews) return [];
  const list = g._devQualityReviews.get(curriculumId) || [];
  // Return clones ordered newest-first so callers cannot mutate history
  return [...list]
    .sort((a, b) => new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime())
    .map((item) => JSON.parse(JSON.stringify(item)));
}

export function getDevCurriculumVersionById(versionId: string): {
  curriculum: any;
  version: any;
  subject: any;
  storageKey: string;
} | null {
  for (const [key, currData] of g._devCurricula!.entries()) {
    const v =
      currData.versions?.find((item: any) => item.id === versionId) ||
      (currData.currentVersion?.id === versionId ? currData.currentVersion : null);
    if (v) {
      const subjectId = currData.curriculum?.subjectId;
      const subject = subjectId ? g._devSubjects?.get(subjectId) || null : null;
      return {
        curriculum: currData.curriculum,
        version: v,
        subject,
        storageKey: key,
      };
    }
  }
  return null;
}

export function updateDevCurriculumValidationSummary(
  versionId: string,
  summary: ValidationSummary
): boolean {
  for (const [key, currData] of g._devCurricula!.entries()) {
    const v =
      currData.versions?.find((item: any) => item.id === versionId) ||
      (currData.currentVersion?.id === versionId ? currData.currentVersion : null);
    if (v) {
      v.validationFindings = summary;
      v.updatedAt = new Date().toISOString();
      if (currData.currentVersion?.id === versionId) {
        currData.currentVersion = v;
      }
      g._devCurricula!.set(key, currData);
      return true;
    }
  }
  return false;
}

export function approveDevCurriculum(versionId: string) {
  for (const [key, currData] of g._devCurricula!.entries()) {
    const v = currData.versions?.find((item: any) => item.id === versionId) ||
      (currData.currentVersion?.id === versionId ? currData.currentVersion : null);
    if (v) {
      const approvedVersionNumber = `${(v.versionMajor || 0) + 1}.0`;
      v.status = 'APPROVED';
      v.isAuthoritative = true;
      v.versionNumber = approvedVersionNumber;
      v.versionMajor = (v.versionMajor || 0) + 1;
      v.versionMinor = 0;
      v.approvedAt = new Date().toISOString();
      v.lockedAt = new Date().toISOString();
      v.updatedAt = new Date().toISOString();
      currData.currentVersion = v;
      if (currData.curriculum) {
        currData.curriculum.status = 'APPROVED';
        currData.curriculum.approvedVersionId = v.id;
        currData.curriculum.currentVersionId = v.id;
        currData.curriculum.updatedAt = new Date();
      }
      g._devCurricula!.set(key, currData);
      return { success: true, approvedVersionNumber };
    }
  }
  return { success: false, error: 'Version not found in dev store', approvedVersionNumber: '' };
}

export function updateDevCurriculumDraft(versionId: string, updatedTree: StructuredCurriculumTree) {
  if (!updatedTree || !updatedTree.modules || updatedTree.modules.length === 0) {
    return { success: false, error: 'Validation failed: Curriculum tree must contain at least one module.' };
  }

  for (const mod of updatedTree.modules) {
    if (!mod.sessions || mod.sessions.length === 0) {
      return { success: false, error: `Validation failed: Module "${mod.title || 'Untitled'}" must contain at least one session.` };
    }
    for (const s of mod.sessions) {
      if (!s.title || s.title.trim().length === 0) {
        return { success: false, error: `Validation failed: Session ${s.sessionNumber} title cannot be empty.` };
      }
      const validObjectives = (s.learningObjectives || []).filter((o: any) => typeof o === 'string' && o.trim().length > 0);
      if (validObjectives.length === 0) {
        return { success: false, error: `Validation failed: Session ${s.sessionNumber} ("${s.title}") must have at least one learning objective.` };
      }
      const validTopics = (s.topics || []).filter((t: any) => t && t.title && t.title.trim().length > 0);
      if (validTopics.length === 0) {
        return { success: false, error: `Validation failed: Session ${s.sessionNumber} ("${s.title}") must contain at least one topic.` };
      }
      for (let tIdx = 0; tIdx < validTopics.length; tIdx++) {
        const top = validTopics[tIdx];
        const validSubs = (top.subtopics || []).filter((st: any) =>
          typeof st === 'string' ? st.trim().length > 0 : st && st.title && st.title.trim().length > 0
        );
        if (validSubs.length === 0) {
          return { success: false, error: `Validation failed: Topic ${tIdx + 1} ("${top.title}") in Session ${s.sessionNumber} must contain at least one subtopic.` };
        }
      }
    }
  }

  for (const [key, currData] of g._devCurricula!.entries()) {
    const v = currData.versions?.find((item: any) => item.id === versionId);
    if (v) {
      if (v.status === 'APPROVED' || v.isAuthoritative) {
        throw new Error(`Curriculum version ${v.versionNumber} is immutable and cannot be updated.`);
      }
      const nextMinor = (v.versionMinor || 1) + 1;
      const nextVersionNumber = `${v.versionMajor || 0}.${nextMinor}`;
      v.versionMinor = nextMinor;
      v.versionNumber = nextVersionNumber;
      v.structureSnapshot = updatedTree;
      v.updatedAt = new Date().toISOString();

      const currSubjectId = currData.curriculum?.subjectId;
      const subject = currSubjectId ? g._devSubjects?.get(currSubjectId) || null : null;
      const trackType = (currData.curriculum?.type || updatedTree.trackType || 'THEORY') as CurriculumTrackType;
      const expectedSessions =
        subject
          ? trackType === 'THEORY'
            ? subject.theorySessionsCount ?? updatedTree.totalSessions
            : subject.practicalSessionsCount ?? updatedTree.totalSessions
          : updatedTree.totalSessions;
      const expectedHours =
        subject
          ? trackType === 'THEORY'
            ? Number(subject.theoryHoursPerSession ?? updatedTree.hoursPerSession)
            : Number(subject.practicalHoursPerSession ?? updatedTree.hoursPerSession)
          : Number(updatedTree.hoursPerSession);

      const deterministicResult = validateCurriculumDeterministically({
        curriculum: updatedTree,
        expectedSessionCount: expectedSessions,
        expectedHoursPerSession: expectedHours,
        expectedTotalHours: expectedSessions * expectedHours,
        trackType,
      });

      const prevSummary = (v.validationFindings || {}) as ValidationSummary;
      const prevFindings = prevSummary.qualityFindings || [];
      const currentContentHash = computeCurriculumContentHash(updatedTree);
      const staleFindings = markFindingsStale(prevFindings);
      const historyCount = currData.curriculum?.id
        ? getDevQualityReviews(currData.curriculum.id).length
        : prevSummary.reviewHistoryCount ?? 0;

      const validationSummary: ValidationSummary = {
        deterministicValid: deterministicResult.valid,
        errors: deterministicResult.errors,
        warnings: deterministicResult.warnings,
        qualityFindings: staleFindings,
        canApprove:
          deterministicResult.valid &&
          deterministicResult.errors.length === 0 &&
          !staleFindings.some((f) => f.severity === 'ERROR' && f.category !== 'ENVIRONMENT'),
        aiAuditStatus: prevSummary.aiAuditStatus,
        lastReviewedAt: prevSummary.lastReviewedAt ?? null,
        lastReviewId: prevSummary.lastReviewId ?? null,
        lastReviewTrigger: prevSummary.lastReviewTrigger ?? null,
        lastReviewStatus: 'PENDING_REVALIDATION',
        lastReviewContentHash: prevSummary.lastReviewContentHash ?? null,
        lastFailedReviewAt: prevSummary.lastFailedReviewAt ?? null,
        lastFailedReviewError: prevSummary.lastFailedReviewError ?? null,
        currentContentHash,
        isStale: true,
        reviewHistoryCount: historyCount,
      };

      v.validationFindings = validationSummary;
      currData.currentVersion = v;
      g._devCurricula!.set(key, currData);

      return {
        success: true,
        versionNumber: nextVersionNumber,
        summary: validationSummary,
        curriculumId: currData.curriculum?.id,
        subjectId: currSubjectId,
        trackType,
        previousFindings: prevFindings,
      };
    }
  }
  return { success: false, error: 'Version not found in dev store' };
}

export function getDevCurriculumTree() {
  return {
    curriculum: demoCurriculum,
    currentVersion: demoCurriculumVersion,
    modules: demoCurriculumModules.map((m) => ({
      ...m,
      units: [],
      sessions: demoCurriculumSessions
        .filter((s) => s.moduleId === m.id)
        .map((s) => ({
          ...s,
          topics: demoCurriculumTopics.filter((t) => t.sessionId === s.id),
          learningOutcomes: demoCurriculumLearningOutcomes.filter((lo) => lo.sessionId === s.id),
        })),
    })),
  };
}

interface SubjectTemplate {
  modules: {
    title: string;
    description: string;
    sessions: {
      title: string;
      topics: { title: string; description: string; subtopics: string[] }[];
      objectives: string[];
      cloCode: string;
    }[];
  }[];
  clos: { outcomeCode: string; description: string; bloomLevel: 'REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE' }[];
}

function getStqaTheoryTemplate(): SubjectTemplate {
  return {
    modules: [
      {
        title: 'Fundamentals of Software Testing & Quality Principles',
        description: 'Core concepts of software quality, verification versus validation, defect lifecycles, and testing economics.',
        sessions: [
          {
            title: 'Software Quality Concepts, Verification vs Validation & Economics of Testing',
            topics: [{ title: 'Quality Assurance vs Quality Control', description: 'Definitions, ISO 25010 quality model, cost of defect discovery across lifecycle phases.', subtopics: ['Cost of Quality (CoQ)', 'Verification vs Validation', 'Defect Prevention Mechanisms'] }],
            objectives: ['Differentiate between software quality assurance, quality control, and testing.', 'Quantify the economic impact of early versus late defect detection.'],
            cloCode: 'CLO-1',
          },
          {
            title: 'Fundamental Test Process, Strategy Formulation & Test Planning Essentials',
            topics: [{ title: 'Test Process Activities', description: 'Planning, monitoring, test analysis, test design, implementation, execution, and completion.', subtopics: ['Master Test Plan Components', 'Entry and Exit Criteria', 'Traceability Matrix Construction'] }],
            objectives: ['Formulate a structured test plan including scope, risk mitigation, and exit criteria.', 'Establish bidirectional traceability between software requirements and test cases.'],
            cloCode: 'CLO-1',
          },
          {
            title: 'Instructional Test Levels: Unit, Integration, System & Acceptance (UAT)',
            topics: [{ title: 'V-Model and Agile Test Hierarchy', description: 'Testing objectives, environments, and responsibilities at each progressive test level.', subtopics: ['Component vs Component Integration Testing', 'System End-to-End Validation', 'User Acceptance Testing (UAT) Sign-off'] }],
            objectives: ['Compare objectives, entry conditions, and defect targets across unit, integration, system, and acceptance levels.', 'Design acceptance criteria and test setups appropriate for each stage.'],
            cloCode: 'CLO-1',
          },
          {
            title: 'Defect Life Cycle, Severity/Priority Classification & Incident Tracking',
            topics: [{ title: 'Defect Management Workflow', description: 'Anomalies, incident logging, triage protocols, lifecycle states, and resolution verification.', subtopics: ['Severity vs Priority Matrices', 'Reproducibility & Defect Metrics', 'Root Cause Analysis (RCA)'] }],
            objectives: ['Track and triage software anomalies through the standard defect lifecycle.', 'Conduct root cause analysis to eliminate recurrent defect patterns.'],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Black-Box & White-Box Test Design Methodologies',
        description: 'Systematic specification-based and structure-based test design techniques and coverage criteria.',
        sessions: [
          {
            title: 'Black-Box Test Design: Equivalence Partitioning & Boundary Value Analysis',
            topics: [{ title: 'Equivalence Classes & Boundary Analysis', description: 'Valid and invalid partitioning, 2-value and 3-value boundary exploration.', subtopics: ['Single-Fault vs Multi-Fault Assumptions', 'Boundary Value Test Derivation', 'Robustness Testing Criteria'] }],
            objectives: ['Decompose input domains into robust equivalence partitions.', 'Calculate exact boundary test values to detect edge-condition defects.'],
            cloCode: 'CLO-2',
          },
          {
            title: 'Black-Box Test Design: Decision Tables, State Transitions & Use Case Testing',
            topics: [{ title: 'Logic and Behavioral Testing', description: 'Cause-effect modeling, truth table minimization, finite state machines, and actor journey paths.', subtopics: ['Decision Table Construction & Reduction', 'State Transition Matrices', 'Use Case Operational Scenarios'] }],
            objectives: ['Construct decision tables for complex business logic combinations.', 'Design state transition test sequences traversing valid and invalid operational states.'],
            cloCode: 'CLO-2',
          },
          {
            title: 'White-Box Testing: Statement, Branch & Condition Coverage Criteria',
            topics: [{ title: 'Structural Code Coverage', description: 'Control flow structures, instrumentation, statement coverage, branch coverage, and MC/DC criteria.', subtopics: ['Control Flow Graph Construction', 'Branch vs Condition Coverage', 'Modified Condition/Decision Coverage (MC/DC)'] }],
            objectives: ['Construct control flow graphs from programmatic source code.', 'Evaluate test suite completeness against statement, branch, and condition coverage metrics.'],
            cloCode: 'CLO-2',
          },
          {
            title: 'White-Box Testing: Path Testing, Cyclomatic Complexity & Data Flow Analysis',
            topics: [{ title: 'Complexity & Path Analysis', description: "McCabe's cyclomatic complexity, basis path selection, definition-use (DU) pairs, and anomaly detection.", subtopics: ['Independent Path Calculation', 'DU-Path Tracking', 'Data Flow Anomaly Identification'] }],
            objectives: ['Compute cyclomatic complexity to determine the upper bound of independent test paths.', 'Detect data flow anomalies including uninitialized variables and dead stores.'],
            cloCode: 'CLO-2',
          },
        ],
      },
      {
        title: 'Integration, Regression & Automated Test Execution',
        description: 'System integration methodologies, regression prioritization, test double design, and automation architectures.',
        sessions: [
          {
            title: 'Integration Testing Strategies, Stubs, Drivers & Mock Objects',
            topics: [{ title: 'Component Integration Patterns', description: 'Top-down, bottom-up, big-bang, and sandwich integration; mocking and stubbing dependencies.', subtopics: ['Stub and Driver Construction', 'Mock Objects vs Spies vs Fakes', 'Interface Contract Validation'] }],
            objectives: ['Synthesize integration test sequences using stubs and drivers for partial system builds.', 'Implement test doubles to isolate components under test from external side-effects.'],
            cloCode: 'CLO-3',
          },
          {
            title: 'Regression Test Suite Selection, Minimization & Prioritization',
            topics: [{ title: 'Regression Testing Economics', description: 'Change impact analysis, test suite minimization algorithms, risk-based execution prioritization.', subtopics: ['Impact Analysis Heuristics', 'Test Case Prioritization Metrics', 'Flaky Test Detection and Remediation'] }],
            objectives: ['Perform change impact analysis to identify regression test suites for code modifications.', 'Prioritize test execution orders to maximize early fault detection rates.'],
            cloCode: 'CLO-3',
          },
          {
            title: 'Test Automation Fundamentals: Framework Architecture, Testability & Tool Selection',
            topics: [{ title: 'Automation Engineering Principles', description: 'Pyramid of test automation, maintainability, Page Object Model (POM), data-driven testing.', subtopics: ['Test Pyramid vs Ice Cream Cone Anti-pattern', 'Page Object Model Design', 'Data-Driven & Keyword-Driven Frameworks'] }],
            objectives: ['Design maintainable automation architectures following the test pyramid paradigm.', 'Implement the Page Object Model pattern to decouple test scripts from UI layout changes.'],
            cloCode: 'CLO-3',
          },
          {
            title: 'Automated API Testing: REST Endpoints, Payload Validation & Contract Testing',
            topics: [{ title: 'Service-Level Automation', description: 'HTTP verbs, status code assertions, JSON schema validation, idempotency testing, and contract verification.', subtopics: ['RESTful Endpoint Assertions', 'JSON Schema Structural Validation', 'Consumer-Driven Contract Testing (Pact)'] }],
            objectives: ['Automate functional API test suites validating status codes, payloads, and latency.', 'Verify service boundary contracts between microservices without end-to-end coupling.'],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Non-Functional Testing, Security & Modern QA DevOps',
        description: 'Performance benchmarking, security testing fundamentals, CI/CD automated test gates, and quality metrics.',
        sessions: [
          {
            title: 'Non-Functional Quality: Performance, Load, Stress & Scalability Testing',
            topics: [{ title: 'Performance Engineering', description: 'Throughput, response time latency percentiles, load generation, stress thresholds, and endurance testing.', subtopics: ['Latency Percentiles (p95, p99)', 'Bottleneck Identification & Resource Saturation', 'Spike and Soak Test Scenarios'] }],
            objectives: ['Formulate load, stress, and endurance test profiles for high-throughput software.', 'Analyze server telemetry to pinpoint CPU, memory, and database connection bottlenecks.'],
            cloCode: 'CLO-4',
          },
          {
            title: 'Security Testing Fundamentals: OWASP Top 10 Vulnerabilities & Static Analysis',
            topics: [{ title: 'Application Security Testing', description: 'Static application security testing (SAST), injection flaws, broken auth, cross-site scripting (XSS).', subtopics: ['OWASP Top 10 Attack Vectors', 'SAST vs DAST Integration', 'Vulnerability Remediation Verification'] }],
            objectives: ['Execute security test cases targeting injection, authentication, and access control flaws.', 'Interpret SAST scanner outputs to identify critical codebase vulnerabilities.'],
            cloCode: 'CLO-4',
          },
          {
            title: 'Continuous Testing in CI/CD Pipelines, Quality Gates & Release Certification',
            topics: [{ title: 'DevOps QA Automation', description: 'Pipeline stages, automated test execution triggers, quality gate policies, and release certification.', subtopics: ['GitHub Actions / CI Test Integration', 'Automated Pass/Fail Thresholds', 'Release Readiness Documentation'] }],
            objectives: ['Integrate automated test suites into continuous integration deployment pipelines.', 'Establish quantifiable quality gate criteria for authoritative release sign-off.'],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: 'Explain core software testing principles, defect economics, and verify quality criteria across the software lifecycle.', bloomLevel: 'UNDERSTAND' },
      { outcomeCode: 'CLO-2', description: 'Design comprehensive black-box and white-box test suites using formal boundary, structural, and logic coverage criteria.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-3', description: 'Construct maintainable automated integration and API test frameworks utilizing appropriate test doubles.', bloomLevel: 'ANALYZE' },
      { outcomeCode: 'CLO-4', description: 'Evaluate non-functional performance benchmarks, security vulnerabilities, and enforce automated CI/CD quality gates.', bloomLevel: 'EVALUATE' },
    ],
  };
}

function getStqaPracticalTemplate(tech: string, isJava = true): SubjectTemplate {
  const coverageTool = isJava ? 'JaCoCo (Java Code Coverage)' : 'Code Coverage Tools';
  const mockTool = isJava ? 'Mockito' : 'In-Memory Test Doubles';
  const uiTool = isJava ? 'Selenium WebDriver / Playwright Java SDK' : `${tech} Web Automation`;
  const perfTool = isJava ? 'Apache JMeter / k6' : 'Load Testing Tools';

  return {
    modules: [
      {
        title: 'Test Environment Configuration & Unit Testing Automation',
        description: 'Hands-on unit test harness setup, assertions, and test runner configurations.',
        sessions: [
          {
            title: isJava
              ? `Test Environment Setup & Automated Test Runner Configuration with JUnit 5 in ${tech}`
              : `Test Environment Setup & Automated Test Runner Configuration with ${tech}`,
            topics: [{
              title: 'Test Harness Configuration',
              description: isJava
                ? `Initializing project build tool (Maven/Gradle), configuring JUnit 5 Jupiter engine, assertion libraries and environment scripts for ${tech}.`
                : `Initializing project test runner, configuring assertion libraries and environment scripts for ${tech}.`,
              subtopics: isJava
                ? ['JUnit 5 & Build Tool Setup', 'pom.xml / build.gradle Test Configuration', 'First Passing Test Suite']
                : ['Test Runner Setup', 'Configuration Files & Scripts', 'First Passing Test Suite'],
            }],
            objectives: [
              isJava
                ? `Configure and verify an automated JUnit 5 test harness using ${tech}.`
                : `Configure and verify an automated test harness using ${tech}.`,
              'Execute initial test runs and analyze console test execution reporters.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: isJava
              ? `Unit Test Suite Implementation with AssertJ & Parameterized Tests in ${tech}`
              : `Unit Test Suite Implementation with Assertions & Parameterized Tests in ${tech}`,
            topics: [{
              title: 'Unit Test Construction',
              description: isJava
                ? `Writing fluent AssertJ assertions, exception testing with assertThrows, and parameterized data-driven test cases in ${tech}.`
                : 'Writing deterministic assertions, exceptions testing, and parameterized data-driven test cases.',
              subtopics: isJava
                ? ['AssertJ Fluent Matchers', 'assertThrows Exception Verification', 'JUnit 5 @ParameterizedTest Tables']
                : ['Assertion Matchers', 'Exception Handling Assertions', 'Parameterized Test Tables'],
            }],
            objectives: [
              'Implement parameterized unit tests covering positive and negative edge cases.',
              'Verify exception throwing behavior under invalid operational inputs.',
            ],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Boundary Value Analysis & Structural Coverage Verification',
        description: 'Specification-based and white-box coverage implementation.',
        sessions: [
          {
            title: `Implementing Boundary Value Analysis & Equivalence Partitioning Test Suites in ${tech}`,
            topics: [{
              title: 'Black-Box Test Implementation',
              description: isJava
                ? `Translating business rules into equivalence class and boundary test suites using JUnit 5 in ${tech}.`
                : 'Translating business rules into equivalence class and boundary test suites.',
              subtopics: ['Partition Boundary Implementation', 'Off-by-One Detection Tests', 'Boundary Data-Driven Test Tables'],
            }],
            objectives: [
              'Construct automated test suites testing exact boundary conditions and partition boundaries.',
              'Validate input validation logic against edge condition defect scenarios.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: isJava
              ? `Code Coverage Instrumentation & Branch Coverage Analysis with JaCoCo in ${tech}`
              : `Code Coverage Instrumentation & Branch Coverage Analysis with ${coverageTool} in ${tech}`,
            topics: [{
              title: 'Coverage Instrumentation',
              description: isJava
                ? `Configuring JaCoCo (Java Code Coverage) Maven/Gradle plugin, analyzing line, branch, and instruction coverage reports for ${tech}.`
                : 'Configuring language code coverage tools, analyzing line, branch, and function reports.',
              subtopics: isJava
                ? ['JaCoCo Plugin Configuration', 'JaCoCo HTML & XML Report Analysis', 'Uncovered Branch Remediation']
                : ['Coverage Collector Setup', 'HTML Coverage Report Analysis', 'Uncovered Branch Remediation'],
            }],
            objectives: [
              isJava
                ? 'Generate detailed JaCoCo HTML code coverage reports and identify uncovered logical branches.'
                : 'Generate detailed HTML code coverage reports and identify uncovered logical branches.',
              'Expand unit test suites to achieve target line and branch coverage benchmarks.',
            ],
            cloCode: 'CLO-2',
          },
        ],
      },
      {
        title: 'Test Doubles, Component Integration & Web Automation',
        description: 'Mocking dependencies, service integration, and automated end-to-end interactions.',
        sessions: [
          {
            title: isJava
              ? `Integration Testing with Mockito Mocks, Stubs & In-Memory Service Doubles in ${tech}`
              : `Integration Testing with Mocks, Stubs & In-Memory Service Doubles in ${tech}`,
            topics: [{
              title: 'Mocking External Dependencies',
              description: isJava
                ? `Replacing external database, repository, and HTTP dependencies with Mockito in-memory test doubles in ${tech}.`
                : 'Replacing HTTP APIs and databases with deterministic in-memory test doubles.',
              subtopics: isJava
                ? ['Mockito @Mock and @InjectMocks', 'when(...).thenReturn(...) Stubbing', 'verify(...) Call Count & Argument Captor']
                : ['Mock Function Spies', 'Stubbing Network Calls', 'Verification of Mock Invocations'],
            }],
            objectives: [
              isJava
                ? 'Construct Mockito test doubles to isolate units from external database and network dependencies.'
                : 'Construct test doubles to isolate units from external database and network dependencies.',
              'Assert interaction contracts, call counts, and argument payloads passed to mocks.',
            ],
            cloCode: 'CLO-3',
          },
          {
            title: isJava
              ? `End-to-End User Interaction Automation using Page Object Model with ${uiTool}`
              : `End-to-End User Interaction Automation using Page Object Model with ${tech}`,
            topics: [{
              title: 'UI Automation Architecture',
              description: isJava
                ? `Implementing resilient locator strategies and Page Object Model classes with Selenium WebDriver / Playwright Java SDK in ${tech}.`
                : 'Implementing resilient locator strategies and Page Object Model classes.',
              subtopics: ['Page Object Class Design', 'Selector Robustness & Wait Strategies', 'User Workflow Assertions'],
            }],
            objectives: [
              'Implement the Page Object Model pattern for resilient web user interface testing.',
              'Automate end-to-end user navigation flows without relying on brittle timing sleeps.',
            ],
            cloCode: 'CLO-3',
          },
          {
            title: isJava
              ? `Automated REST API Verification with REST-assured in ${tech}`
              : `Automated REST API Verification, Payload Schema Checks & Mock Servers with ${tech}`,
            topics: [{
              title: 'API Integration Testing',
              description: isJava
                ? `Testing RESTful HTTP endpoints, verifying JSON schemas and status code contracts using REST-assured in ${tech}.`
                : 'Testing RESTful HTTP endpoints, verifying JSON schemas and status code contracts.',
              subtopics: isJava
                ? ['REST-assured given/when/then Setup', 'JSON Schema Validator Assertions', 'Response Time Threshold Assertions']
                : ['HTTP Request Client Setup', 'JSON Schema Validator Assertions', 'Response Time Threshold Assertions'],
            }],
            objectives: [
              'Automate comprehensive REST API test suites verifying response payloads and headers.',
              'Enforce JSON schema conformity across all microservice API responses.',
            ],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Performance Profiling, Security Scanning & CI/CD Pipeline Automation',
        description: 'Load profiling, security static analysis, and automated CI test gates.',
        sessions: [
          {
            title: isJava
              ? `Performance Load Simulation & Latency Profiling with JMeter in ${tech}`
              : `Performance Load Simulation & Latency Profiling with ${tech}`,
            topics: [{
              title: 'Performance Testing Lab',
              description: isJava
                ? `Simulating concurrent virtual users, measuring p95 and p99 latencies, and profiling JVM throughput bottlenecks with Apache JMeter.`
                : 'Simulating concurrent virtual users, measuring p95 and p99 latencies, identifying bottlenecks.',
              subtopics: isJava
                ? ['Virtual User Thread Group Scripting', 'Latency Percentile Graphing', 'JVM Garbage Collection & Throughput Profiling']
                : ['Virtual User Scripting', 'Latency Percentile Graphing', 'Throughput Degradation Detection'],
            }],
            objectives: [
              'Execute automated load test scripts simulating concurrent user traffic.',
              'Identify latency degradation curves and memory utilization spikes under sustained load.',
            ],
            cloCode: 'CLO-4',
          },
          {
            title: isJava
              ? `Static Application Security Testing (SAST) & Dependency Auditing with SpotBugs & OWASP in ${tech}`
              : `Static Application Security Testing (SAST) & Dependency Vulnerability Auditing with ${tech}`,
            topics: [{
              title: 'Security Scanning Lab',
              description: isJava
                ? `Running SpotBugs static analysis, Checkstyle rule auditing, and OWASP Dependency-Check in ${tech}.`
                : 'Running automated vulnerability linters, dependency auditing, and remediating high-risk findings.',
              subtopics: isJava
                ? ['OWASP Dependency-Check Setup', 'SpotBugs & Checkstyle Rule Configuration', 'Vulnerability Mitigation Reporting']
                : ['Dependency Audit Tools', 'SAST Rule Configuration', 'Vulnerability Mitigation Reporting'],
            }],
            objectives: [
              'Execute automated SAST scanners and dependency vulnerability audits.',
              'Remediate detected high-severity code vulnerabilities and verify clean scan reports.',
            ],
            cloCode: 'CLO-4',
          },
          {
            title: `CI/CD Automated Test Pipeline Integration & Quality Gate Enforcement with ${tech}`,
            topics: [{
              title: 'Continuous Integration Automation',
              description: isJava
                ? `Building automated workflow YAML pipelines, Maven/Gradle test execution, JaCoCo coverage quality gates, and pull request gating.`
                : 'Building automated workflow YAML pipelines, artifact generation, and pull request gating.',
              subtopics: ['CI Workflow Configuration', 'Test Result Artifact Publishing', 'Automated Branch Quality Gates'],
            }],
            objectives: [
              'Integrate the full test suite into an automated continuous integration pipeline.',
              'Enforce quality gates that block pull request merges upon any test failure or coverage drop.',
            ],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: 'Construct and configure robust unit test harnesses using standard testing frameworks.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-2', description: 'Implement boundary and white-box test suites to achieve verified code coverage targets.', bloomLevel: 'CREATE' },
      { outcomeCode: 'CLO-3', description: 'Engineer maintainable Page Object Model UI and REST API automation suites.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-4', description: 'Deploy automated test suites into CI/CD pipelines with enforceable quality gates.', bloomLevel: 'EVALUATE' },
    ],
  };
}

function getDbmsTemplate(): SubjectTemplate {
  return {
    modules: [
      {
        title: 'Relational Data Modeling & ER Architecture',
        description: 'Conceptual data modeling, entity-relationship diagrams, and relational schema mapping.',
        sessions: [
          {
            title: 'Data Models, Database Architecture & Conceptual ER Modeling',
            topics: [{ title: 'Conceptual Data Design', description: 'Three-schema architecture, entity sets, relationship constraints, and cardinalities.', subtopics: ['Entity-Relationship Diagrams', 'Participation Constraints', 'Weak Entity Sets'] }],
            objectives: ['Design conceptual ER diagrams capturing complex enterprise business constraints.', 'Differentiate physical, logical, and external schema architectural tiers.'],
            cloCode: 'CLO-1',
          },
          {
            title: 'Relational Model Constraints, Keys & ER-to-Relational Mapping',
            topics: [{ title: 'Relational Translation', description: 'Primary keys, foreign keys, referential integrity, and translation algorithms.', subtopics: ['Integrity Constraints', 'Foreign Key Cascades', 'Schema Mapping Rules'] }],
            objectives: ['Translate ER models into valid relational schemas enforcing referential integrity.', 'Select appropriate primary, candidate, and foreign key structures.'],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Relational Algebra & Advanced SQL Query Optimization',
        description: 'Formal relational algebra operations and declarative SQL querying.',
        sessions: [
          {
            title: 'Relational Algebra Operators: Selection, Projection, Joins & Set Operations',
            topics: [{ title: 'Formal Query Languages', description: 'Relational operators, Cartesian product, theta-joins, and relational completeness.', subtopics: ['Selection and Projection', 'Natural Joins and Outer Joins', 'Relational Calculus Equivalence'] }],
            objectives: ['Formulate formal relational algebra expressions for complex data queries.', 'Evaluate relational operator equivalences for query optimization.'],
            cloCode: 'CLO-2',
          },
          {
            title: 'Declarative SQL: Complex Joins, Subqueries, Aggregations & Window Functions',
            topics: [{ title: 'Advanced SQL Querying', description: 'Correlated subqueries, grouping sets, analytical window functions, and CTEs.', subtopics: ['Common Table Expressions (CTEs)', 'Windowing and Partitioning', 'HAVING vs WHERE Semantics'] }],
            objectives: ['Construct advanced SQL queries utilizing analytical window functions and CTEs.', 'Optimize multi-table join sequences for predictable query response times.'],
            cloCode: 'CLO-2',
          },
        ],
      },
      {
        title: 'Schema Decomposition, Functional Dependencies & Normalization',
        description: 'Redundancy elimination, functional dependency theory, and normal forms up to BCNF.',
        sessions: [
          {
            title: 'Functional Dependencies, Attribute Closure & Minimal Covers',
            topics: [{ title: 'Dependency Theory', description: "Armstrong's axioms, attribute closure computation, and canonical covers.", subtopics: ["Armstrong's Axioms", 'Attribute Closure Algorithm', 'Minimal Dependency Covers'] }],
            objectives: ["Compute attribute closures using Armstrong's inference rules.", 'Derive minimal canonical covers for relational functional dependency sets.'],
            cloCode: 'CLO-3',
          },
          {
            title: 'Normalization Algorithms: 1NF, 2NF, 3NF & Boyce-Codd Normal Form (BCNF)',
            topics: [{ title: 'Decomposition Algorithms', description: 'Lossless join decomposition, dependency preservation, and normal form tests.', subtopics: ['First through Third Normal Form', 'Boyce-Codd Normal Form (BCNF)', 'Lossless Join Verification'] }],
            objectives: ['Decompose unnormalized relation schemas into lossless, dependency-preserving 3NF relations.', 'Evaluate schemas for BCNF compliance and eliminate update/delete anomalies.'],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Transaction Processing, ACID Guarantees & Concurrency Control',
        description: 'Transaction management, isolation levels, serializability, and recovery.',
        sessions: [
          {
            title: 'Transaction Concepts, ACID Properties & Serializability Schedules',
            topics: [{ title: 'Transaction Foundations', description: 'Atomicity, consistency, isolation, durability, conflict and view serializability.', subtopics: ['ACID Guarantees', 'Conflict Serializability Precedence Graphs', 'Recoverable Schedules'] }],
            objectives: ['Construct conflict serializability precedence graphs to detect non-serializable schedules.', 'Analyze anomalous transactional execution histories.'],
            cloCode: 'CLO-4',
          },
          {
            title: 'Concurrency Control Protocols: Two-Phase Locking (2PL), Deadlocks & Recovery',
            topics: [{ title: 'Concurrency & Recovery', description: 'Strict 2PL, deadlock prevention/detection, write-ahead logging (WAL), and checkpoints.', subtopics: ['Two-Phase Locking (2PL)', 'Wait-Die vs Wound-Wait Protocols', 'ARIES Recovery & WAL'] }],
            objectives: ['Evaluate two-phase locking protocols for deadlock vulnerability and concurrency throughput.', 'Explain write-ahead logging and checkpoint mechanisms during crash recovery.'],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: 'Design conceptual ER and logical relational schemas enforcing domain integrity constraints.', bloomLevel: 'CREATE' },
      { outcomeCode: 'CLO-2', description: 'Construct optimized declarative SQL and formal relational algebra queries.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-3', description: 'Decompose relation schemas to eliminate data redundancy using normalization theory up to BCNF.', bloomLevel: 'ANALYZE' },
      { outcomeCode: 'CLO-4', description: 'Evaluate transaction schedules for serializability and implement concurrency control protocols.', bloomLevel: 'EVALUATE' },
    ],
  };
}

function getPythonTemplate(): SubjectTemplate {
  return {
    modules: [
      {
        title: 'Core Python Foundations & Idiomatic Data Structures',
        description: 'Advanced Python idioms, functional constructs, and memory management.',
        sessions: [
          {
            title: 'Python Execution Model, Dynamic Typing & Idiomatic Data Structures',
            topics: [{ title: 'Python Internals', description: 'CPython bytecode, reference counting, mutable vs immutable structures, and comprehensions.', subtopics: ['Object Identity vs Equality', 'Dictionary Hash Maps Internals', 'Generator Expressions'] }],
            objectives: ['Explain CPython memory management and reference counting semantics.', 'Implement memory-efficient data structures using generators and comprehensions.'],
            cloCode: 'CLO-1',
          },
          {
            title: 'Functional Programming Idioms, First-Class Functions & Decorator Patterns',
            topics: [{ title: 'Functional Python', description: 'Higher-order functions, closures, functools, and parameterized decorators.', subtopics: ['Closures and Scope (LEGB)', 'Function Decorators with Arguments', 'functools.wraps & Memoization'] }],
            objectives: ['Construct reusable function and class decorators preserving function metadata.', 'Apply functional programming idioms using map, filter, and functools.'],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Object-Oriented Architecture, Protocols & Metaprogramming',
        description: 'Dunder methods, descriptor protocol, and clean OOP architecture.',
        sessions: [
          {
            title: 'Object-Oriented Design: Inheritance, Dunder Methods & Protocol Interfaces',
            topics: [{ title: 'Advanced OOP', description: 'Method Resolution Order (MRO), abstract base classes (ABCs), and operator overloading.', subtopics: ['C3 Linearization (MRO)', 'Abstract Base Classes & Protocols', 'Custom Sequence Protocols'] }],
            objectives: ['Design extensible object hierarchies using abstract base classes and protocols.', 'Trace method resolution order in multiple inheritance structures.'],
            cloCode: 'CLO-2',
          },
          {
            title: 'Python Descriptors, Properties & Dynamic Attribute Management',
            topics: [{ title: 'Descriptor Protocol', description: '__get__, __set__, data vs non-data descriptors, and custom property implementations.', subtopics: ['Descriptor Protocol Mechanics', 'Validation Descriptors', 'Metaclass Basics'] }],
            objectives: ['Implement custom descriptor classes for automated data validation.', 'Explain how Python properties and method binding leverage descriptors.'],
            cloCode: 'CLO-2',
          },
        ],
      },
      {
        title: 'Asynchronous Concurrency, Network I/O & REST API Client Integration',
        description: 'Asyncio event loops, coroutines, and distributed network automation.',
        sessions: [
          {
            title: 'Asynchronous Concurrency: The Asyncio Event Loop, Coroutines & Tasks',
            topics: [{ title: 'Asyncio Fundamentals', description: 'Event loop architecture, async/await syntax, asyncio.gather, and cancellation.', subtopics: ['Coroutines vs Generators', 'Task Scheduling and Concurrency', 'Handling Async Timeouts'] }],
            objectives: ['Construct concurrent I/O pipelines using asyncio coroutines and task groups.', 'Manage asynchronous error handling and graceful task cancellation.'],
            cloCode: 'CLO-3',
          },
          {
            title: 'Network Automation & Resilient REST API Client Implementation',
            topics: [{ title: 'HTTP & Network Clients', description: 'Connection pooling, exponential backoff retries, rate limiting, and structured logging.', subtopics: ['Aiohttp / Requests Sessions', 'Exponential Backoff Algorithms', 'JSON Payload Serialization'] }],
            objectives: ['Implement robust, rate-limited HTTP client architectures with retry policies.', 'Serialize and deserialize structured schema models using modern libraries.'],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Cloud Infrastructure Automation, SDKs & Deployment Pipelines',
        description: 'Automating cloud services, infrastructure scripting, and CI/CD packaging.',
        sessions: [
          {
            title: 'Cloud SDK Integration, Storage Automation & Serverless Execution',
            topics: [{ title: 'Cloud Automation', description: 'Cloud API authentication, automated bucket provisioning, and serverless function triggers.', subtopics: ['IAM and Service Credentials', 'Object Storage Automation', 'Serverless Handler Design'] }],
            objectives: ['Automate cloud resource provisioning using official cloud provider SDKs.', 'Implement secure credential handling and identity-based access control.'],
            cloCode: 'CLO-4',
          },
          {
            title: 'Package Distribution, CI/CD Pipeline Automation & Production Observability',
            topics: [{ title: 'Production Engineering', description: 'Pyproject.toml packaging, automated testing in CI, telemetry, and structured log rotation.', subtopics: ['Modern Packaging with Hatch/Flit', 'Automated GitHub Actions Workflows', 'Structured Logging & Metrics'] }],
            objectives: ['Package Python libraries following modern pyproject.toml packaging standards.', 'Deploy automated testing and linting pipelines inside CI/CD environments.'],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: 'Implement idiomatic, memory-efficient Python software utilizing advanced data structures and functional patterns.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-2', description: 'Design extensible object-oriented architectures leveraging descriptors, protocols, and abstract base classes.', bloomLevel: 'CREATE' },
      { outcomeCode: 'CLO-3', description: 'Construct high-throughput concurrent network automation clients using asyncio and resilient retry strategies.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-4', description: 'Automate cloud infrastructure provisioning and continuous integration deployment workflows.', bloomLevel: 'ANALYZE' },
    ],
  };
}

function getDsaTheoryTemplate(): SubjectTemplate {
  return {
    modules: [
      {
        title: 'Complexity Analysis & Elementary Linear Data Structures',
        description: 'Asymptotic notation, amortized analysis, contiguous dynamic arrays, pointer-based linked lists, and restricted collections.',
        sessions: [
          {
            title: 'Algorithmic Complexity, Asymptotic Notations (Big-O, Big-Omega, Big-Theta) & Space Complexity',
            topics: [{
              title: 'Asymptotic Analysis & Resource Bounds',
              description: 'Worst-case, best-case, and average-case analysis; formal definitions of Big-O, Big-Omega, and Big-Theta; space-time tradeoffs.',
              subtopics: ['Worst vs Best vs Average Case', 'Big-O Formal Upper Bounds', 'Space-Time Complexity Tradeoffs'],
            }],
            objectives: [
              'Analyze worst-case and amortized algorithmic time complexities using formal Big-O notation.',
              'Calculate memory allocation footprints across primitive and composite reference structures.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: 'Contiguous Memory Structures: Arrays, Dynamic Array Resizing & Amortized Analysis',
            topics: [{
              title: 'Array Memory Layout & Geometric Resizing',
              description: 'Contiguous pointer arithmetic, geometric doubling resizing strategy, cache line locality benefits, and memory management.',
              subtopics: ['Contiguous Memory & Cache Locality', 'Dynamic Array Doubling Proof', 'Amortized Constant-Time Insertions'],
            }],
            objectives: [
              'Compare contiguous array cache performance against pointer-based heap alternatives.',
              'Derive mathematical proof for amortized constant-time dynamic array growth.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: 'Node-Based Structures: Singly & Doubly Linked Lists and Pointer Manipulation',
            topics: [{
              title: 'Linked Node Topologies',
              description: 'Singly linked list insertion and deletion, doubly linked node predecessor pointers, sentinel nodes, and circular lists.',
              subtopics: ['Singly Linked List Manipulation', 'Doubly Linked Sentinel Nodes', 'Circular List Topologies'],
            }],
            objectives: [
              'Implement node pointer manipulations without creating memory leaks or dereference faults.',
              'Evaluate trade-offs between contiguous arrays and pointer-chained linear lists.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: 'Stacks, Queues, and Double-Ended Queues (Deque) Architectures',
            topics: [{
              title: 'Restricted Access Linear Collections',
              description: 'LIFO stack invariants and call-stack simulation, FIFO queue circular ring buffers, and ArrayDeque performance.',
              subtopics: ['LIFO Stack Call-Frame Simulation', 'FIFO Circular Ring Buffer Queues', 'Double-Ended Queue (Deque) Invariants'],
            }],
            objectives: [
              'Design array-backed ring buffers supporting O(1) queue enqueue and dequeue operations.',
              'Apply stack data structures to parenthesis matching and arithmetic expression evaluation.',
            ],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Hierarchical Tree Structures & Balanced Search Trees',
        description: 'Binary trees, recursive and iterative traversals, binary search tree invariants, self-balancing rotations, and heaps.',
        sessions: [
          {
            title: 'Hierarchical Structures: Binary Trees, Recursive & Iterative Traversals',
            topics: [{
              title: 'Binary Tree Topologies & Traversal Orders',
              description: 'Recursive inorder, preorder, and postorder traversals; iterative stack-based traversal; breadth-first level-order exploration.',
              subtopics: ['Depth-First Tree Traversals', 'Breadth-First Level-Order Queue', 'Tree Height & Balance Metrics'],
            }],
            objectives: [
              'Implement recursive and iterative stack-based binary tree traversal algorithms.',
              'Compute tree height, node balance factors, and diameter metrics.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: 'Binary Search Trees (BST): Insertion, Deletion, Search & Inorder Successors',
            topics: [{
              title: 'Binary Search Invariants & Node Removal',
              description: 'BST search and insertion invariants, Hibbard two-child deletion replacement, and degenerate tree worst-case analysis.',
              subtopics: ['BST Ordering Property & Search', 'Hibbard Deletion via Inorder Successor', 'Degenerate Unbalanced Tree Analysis'],
            }],
            objectives: [
              'Implement Hibbard deletion algorithm for two-child BST node removal.',
              'Formulate proof of BST search complexity degradation in unrandomized input sequences.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: 'Self-Balancing Search Trees: AVL Tree Rotations & Red-Black Tree Invariants',
            topics: [{
              title: 'Height Balance & Tree Rotations',
              description: 'Single and double AVL rotations (LL, RR, LR, RL), balance factor maintenance, Red-Black color invariants, and black-height.',
              subtopics: ['AVL Single & Double Rotations', 'Red-Black Tree Color Invariants', 'Guaranteed O(log N) Search Bounds'],
            }],
            objectives: [
              'Execute left and right tree rotations to restore height balance invariants upon node insertion.',
              'Compare AVL strict balance factor overhead with Red-Black tree insertion performance.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: 'Priority Queues, Binary Heaps & Heapify Algorithms',
            topics: [{
              title: 'Complete Binary Trees & Array-Mapped Heaps',
              description: 'Min-heap and max-heap ordering properties, sift-up and sift-down operations, and linear-time Floyd heap construction.',
              subtopics: ['Array Representation of Heaps', 'Sift-Up and Sift-Down Invariants', "Floyd's O(N) Linear Build-Heap"],
            }],
            objectives: [
              'Implement array-backed binary heaps with logarithmic sift-up and sift-down operations.',
              'Construct priority queues with logarithmic insertion and constant-time peak retrieval.',
            ],
            cloCode: 'CLO-2',
          },
        ],
      },
      {
        title: 'Hashing, Collision Resolution & Divide-and-Conquer Sorting',
        description: 'Uniform hashing, separate chaining, open addressing, comparison sorting lower bounds, and linear-time distribution sorts.',
        sessions: [
          {
            title: 'Hashing Foundations: Hash Functions, Uniform Distribution & Collision Resolution',
            topics: [{
              title: 'Hash Table Architectures & Collision Strategies',
              description: 'Modular and polynomial hash codes, load factors, separate chaining linked buckets, and open addressing probing.',
              subtopics: ['Uniform Hash Distribution', 'Separate Chaining Bucket Chains', 'Open Addressing & Linear Probing'],
            }],
            objectives: [
              'Design uniform hash distribution functions minimizing collision clustering.',
              'Implement separate chaining and open-addressing collision resolution routines.',
            ],
            cloCode: 'CLO-3',
          },
          {
            title: 'Comparison Sorting: MergeSort, QuickSort Partitioning & Lower Bound Theorem',
            topics: [{
              title: 'Divide-and-Conquer Sorting & Complexity Lower Bound',
              description: 'Lomuto vs Hoare partitioning schemes, recursive MergeSort inversion counting, and Omega(N log N) comparison lower bound proof.',
              subtopics: ['Hoare vs Lomuto QuickSort Partition', 'MergeSort Inversion Counting', 'Omega(N log N) Decision Tree Lower Bound'],
            }],
            objectives: [
              'Formulate divide-and-conquer recurrences using the Master Theorem.',
              'Implement recursive MergeSort and in-place QuickSort with randomized pivot selection.',
            ],
            cloCode: 'CLO-3',
          },
          {
            title: 'Non-Comparison Sorting & Order Statistics: QuickSelect and RadixSort',
            topics: [{
              title: 'Linear-Time Sorting & Median Selection',
              description: 'Counting sort stability, digit-by-digit RadixSort, and average linear-time QuickSelect for kth order statistics.',
              subtopics: ['Counting Sort & Stable RadixSort', 'QuickSelect Kth Element Partitioning', 'Linear-Time Integer Sorting Criteria'],
            }],
            objectives: [
              'Implement non-comparison linear-time sorting algorithms for constrained integer domains.',
              'Retrieve the Kth smallest element in expected linear time using QuickSelect.',
            ],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Graph Algorithms, Shortest Paths & Dynamic Programming',
        description: 'Graph representations, breadth-first and depth-first searches, minimum spanning trees, shortest paths, and dynamic programming.',
        sessions: [
          {
            title: 'Graph Representations, Breadth-First Search (BFS) & Depth-First Search (DFS)',
            topics: [{
              title: 'Graph Topologies & Systematic Exploration',
              description: 'Adjacency matrix vs adjacency list space-time tradeoffs, BFS queue shortest unweighted paths, and DFS recursive cycle detection.',
              subtopics: ['Adjacency Matrix vs List Tradeoffs', 'BFS Shortest Path in Unweighted Graphs', 'DFS Three-Color Cycle Detection'],
            }],
            objectives: [
              'Traverse cyclic directed and undirected graphs using BFS and DFS without infinite loops.',
              'Detect cycles in directed graphs using three-color DFS recursion stacks.',
            ],
            cloCode: 'CLO-4',
          },
          {
            title: 'Topological Sorting & Minimum Spanning Trees (Kruskal & Prim Algorithms)',
            topics: [{
              title: 'Directed Acyclic Graphs (DAG) & Greedy Edge Selection',
              description: "Kahn's in-degree topological sort, Disjoint-Set Union (Union-Find) with path compression, Kruskal and Prim MST algorithms.",
              subtopics: ["Kahn's Topological Sort on DAGs", 'Disjoint-Set Union with Rank & Path Compression', "Kruskal's vs Prim's Greedy Spanning Trees"],
            }],
            objectives: [
              'Schedule dependency tasks using topological sorting on directed acyclic graphs.',
              "Compute minimum spanning trees using Kruskal's algorithm with optimized Union-Find.",
            ],
            cloCode: 'CLO-4',
          },
          {
            title: "Single-Source Shortest Paths: Dijkstra's Algorithm & Bellman-Ford",
            topics: [{
              title: 'Weighted Shortest Paths & Negative Edge Handling',
              description: "Dijkstra's greedy edge relaxation using min-heaps, Bellman-Ford dynamic programming, and negative cycle detection.",
              subtopics: ["Dijkstra's Min-Heap Path Relaxation", 'Bellman-Ford Negative Cycle Detection', 'Shortest Path Tree Reconstruction'],
            }],
            objectives: [
              "Implement Dijkstra's shortest path algorithm using a min-heap priority queue.",
              'Detect negative weight cycles in graphs using the Bellman-Ford algorithm.',
            ],
            cloCode: 'CLO-4',
          },
          {
            title: 'Dynamic Programming Fundamentals: Memoization, Tabulation & Classic Problems',
            topics: [{
              title: 'Overlapping Subproblems & Optimal Substructure',
              description: 'Top-down memoization vs bottom-up tabulation, 0/1 knapsack problem, and longest common subsequence (LCS) state recurrence.',
              subtopics: ['Top-Down Memoization vs Bottom-Up Tabulation', '0/1 Knapsack State Space Optimization', 'Longest Common Subsequence (LCS) Transitions'],
            }],
            objectives: [
              'Identify optimal substructure and overlapping subproblems in computational problems.',
              'Construct two-dimensional and space-optimized dynamic programming recurrence tables.',
            ],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: 'Analyze computational complexity of algorithms using formal asymptotic notations and evaluate space-time tradeoffs.', bloomLevel: 'ANALYZE' },
      { outcomeCode: 'CLO-2', description: 'Implement and evaluate fundamental linear data structures and hierarchical tree architectures.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-3', description: 'Construct optimized hashing mechanisms and efficient divide-and-conquer sorting algorithms.', bloomLevel: 'CREATE' },
      { outcomeCode: 'CLO-4', description: 'Formulate graph traversal, shortest path, and dynamic programming solutions for complex algorithmic problems.', bloomLevel: 'EVALUATE' },
    ],
  };
}

function getDsaPracticalTemplate(tech: string, isJava = true): SubjectTemplate {
  return {
    modules: [
      {
        title: 'Linear Data Structures, Benchmarking & Custom Collections',
        description: `Hands-on implementation of dynamic arrays, linked lists, stacks, and circular queues in ${tech}.`,
        sessions: [
          {
            title: `Benchmark Time Complexity & Implement Resizable Dynamic Array in ${tech}`,
            topics: [{
              title: 'Generic Dynamic Array Implementation',
              description: `Constructing a generic dynamic array in ${tech} with geometric capacity doubling, System.arraycopy, and benchmarking amortized insertions against standard library collections.`,
              subtopics: ['GenericArray<T> Resizing Mechanics', 'Amortized Insertion Benchmarking', 'JUnit 5 Capacity Expansion Tests'],
            }],
            objectives: [
              `Implement a generic resizable dynamic array with automated capacity doubling in ${tech}.`,
              'Benchmark insertion throughput against standard library collections and verify O(1) amortized growth.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: `Implement Generic Singly & Doubly Linked Lists with Iterable Interface in ${tech}`,
            topics: [{
              title: 'Pointer-Linked Linear Structures',
              description: `Building node-based singly and doubly linked lists implementing java.lang.Iterable, bidirectional navigation, and head/tail sentinel nodes in ${tech}.`,
              subtopics: ['SinglyLinkedList<T> Node Chaining', 'DoublyLinkedList<T> Sentinel Boundaries', 'Custom Iterator and ListIterator Implementation'],
            }],
            objectives: [
              `Construct pointer-safe singly and doubly linked list data structures implementing java.lang.Iterable in ${tech}.`,
              'Verify boundary edge cases (empty list, single element, head/tail deletions) using automated tests.',
            ],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Restricted Collections, Expression Parsing & Ring Buffers',
        description: `Implementing stack and queue variants for real-world expression parsing and stream processing in ${tech}.`,
        sessions: [
          {
            title: `Build Stack & Queue Implementations with Balanced Symbol Parser in ${tech}`,
            topics: [{
              title: 'LIFO & FIFO Collections and Parsing',
              description: `Developing array-backed and node-backed Stack<T> and Queue<T> classes in ${tech}, followed by a syntax compiler validator for nested parentheses and arithmetic operators.`,
              subtopics: ['Custom Stack<T> & Queue<T> Classes', 'Expression Parenthesis Matcher', 'Infix to Postfix RPN Conversion'],
            }],
            objectives: [
              `Develop custom Stack and Queue data structures adhering to rigorous LIFO and FIFO contracts in ${tech}.`,
              'Build an expression validator detecting unbalanced brackets and evaluating Reverse Polish Notation.',
            ],
            cloCode: 'CLO-1',
          },
          {
            title: `Design Circular Buffer & Monotonic Deque for Sliding Window Maximum in ${tech}`,
            topics: [{
              title: 'Ring Buffers & Monotonic Sliding Windows',
              description: `Implementing an array-backed CircularBuffer<T> with modular index arithmetic, and a monotonic double-ended queue to solve the sliding window maximum problem in O(N).`,
              subtopics: ['Circular Ring Buffer Array Indexing', 'Monotonic Deque Invariant Maintenance', 'Sliding Window Maximum O(N) Implementation'],
            }],
            objectives: [
              `Engineer a fixed-capacity circular ring buffer without array re-allocation in ${tech}.`,
              'Apply a monotonic deque to solve sliding window streaming telemetry problems in linear time.',
            ],
            cloCode: 'CLO-1',
          },
        ],
      },
      {
        title: 'Hierarchical Trees, Search Dictionaries & Priority Queues',
        description: `Hands-on construction of binary search trees, collision-handling hash tables, and priority queues in ${tech}.`,
        sessions: [
          {
            title: `Construct Binary Tree with Recursive and Non-Recursive Traversals in ${tech}`,
            topics: [{
              title: 'Binary Tree Construction & Exploration',
              description: `Building a hierarchical BinaryTree<T> using Java records for nodes, implementing recursive and explicit stack-based iterative traversals, and level-order BFS exploration.`,
              subtopics: ['Binary Node Records & Construction', 'Iterative Inorder/Preorder with Explicit Stacks', 'Queue-Based Level-Order Breadth Exploration'],
            }],
            objectives: [
              `Construct a binary tree data structure with recursive and non-recursive traversal algorithms in ${tech}.`,
              'Serialize and deserialize binary tree topologies to and from string representations.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: `Implement Binary Search Tree with Hibbard Deletion & Floor/Ceiling Lookups in ${tech}`,
            topics: [{
              title: 'Ordered BST Dictionary',
              description: `Implementing a generic BinarySearchTree<K extends Comparable<K>, V> in ${tech} featuring recursive search, insertion, Hibbard node deletion with inorder successors, and floor/ceiling range queries.`,
              subtopics: ['Comparable Key Insertion & Search Invariant', 'Hibbard Deletion Two-Child Successor Swap', 'Rank, Floor, and Ceiling Dictionary Methods'],
            }],
            objectives: [
              `Implement a complete generic Binary Search Tree with Hibbard deletion in ${tech}.`,
              'Validate binary search tree invariants across 10,000 randomized insertion and deletion operations.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: `Engineer Min/Max Binary Heap and Priority Task Scheduler in ${tech}`,
            topics: [{
              title: 'Array-Backed Binary Heap & Priority Queue',
              description: `Developing an array-indexed BinaryHeap<T> in ${tech} with sift-up and sift-down methods, Floyd's O(N) build-heap, and building a priority task scheduler engine.`,
              subtopics: ['Complete Binary Tree Array Mapping', 'Sift-Up and Sift-Down Heap Maintenance', 'Priority Task Scheduler Dispatch Engine'],
            }],
            objectives: [
              `Construct an array-backed binary heap supporting logarithmic insertion and deletion in ${tech}.`,
              'Build an event-driven task scheduler utilizing the priority heap for deadline-based execution.',
            ],
            cloCode: 'CLO-2',
          },
          {
            title: `Develop Hash Table with Separate Chaining & Open Addressing in ${tech}`,
            topics: [{
              title: 'Collision-Resistant Hash Table Design',
              description: `Building custom ChainedHashMap<K, V> and ProbingHashMap<K, V> in ${tech} with hash code scrambling, collision resolution, dynamic load factor resizing, and tombstone markers.`,
              subtopics: ['HashCode Bit Scrambling & Modulo Indexing', 'Separate Chaining Bucket Chains', 'Linear Probing with Tombstone Markers'],
            }],
            objectives: [
              `Build separate chaining and open addressing hash table implementations in ${tech}.`,
              'Benchmark collision resistance and load-factor-triggered resizing under heavy key collision loads.',
            ],
            cloCode: 'CLO-3',
          },
        ],
      },
      {
        title: 'Graph Exploration, Shortest Paths & Combinatorial Optimization',
        description: `Implementing adjacency structures, BFS/DFS traversal, Dijkstra routing, and minimum spanning trees in ${tech}.`,
        sessions: [
          {
            title: `Implement Graph Adjacency Structures with BFS & DFS Cycle Detection in ${tech}`,
            topics: [{
              title: 'Adjacency Representations & Cycle Exploration',
              description: `Constructing a generic Graph<V> using adjacency lists in ${tech}, implementing breadth-first search for unweighted shortest paths and depth-first search for cycle detection.`,
              subtopics: ['Generic Adjacency List Representation', 'BFS Shortest Path Discovery', 'DFS Three-Color Directed Cycle Detection'],
            }],
            objectives: [
              `Construct a versatile directed and undirected graph data structure using adjacency lists in ${tech}.`,
              'Detect circular dependencies and compute shortest unweighted hops using BFS and DFS algorithms.',
            ],
            cloCode: 'CLO-4',
          },
          {
            title: `Implement Dijkstra's Shortest Path & Prim's Minimum Spanning Tree in ${tech}`,
            topics: [{
              title: 'Weighted Graph Routing & Spanning Trees',
              description: `Building a WeightedGraph<V> in ${tech} and implementing Dijkstra's single-source shortest path algorithm and Prim's algorithm using priority queues for optimal network cabling.`,
              subtopics: ['Weighted Edge Adjacency Structure', "Dijkstra's Priority-Queue Path Relaxation", "Prim's Minimum Spanning Tree Construction"],
            }],
            objectives: [
              `Implement Dijkstra's algorithm for single-source shortest path routing with non-negative weights in ${tech}.`,
              "Construct Prim's algorithm to compute minimum spanning trees for connected weighted networks.",
            ],
            cloCode: 'CLO-4',
          },
        ],
      },
    ],
    clos: [
      { outcomeCode: 'CLO-1', description: `Implement robust, memory-efficient linear collections (arrays, linked lists, stacks, queues) in ${tech}.`, bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-2', description: 'Construct and evaluate hierarchical trees, binary search trees, and priority heap structures.', bloomLevel: 'CREATE' },
      { outcomeCode: 'CLO-3', description: 'Engineer resilient collision-handling hash tables and search algorithms.', bloomLevel: 'APPLY' },
      { outcomeCode: 'CLO-4', description: 'Formulate and benchmark weighted graph algorithms for real-world network optimization problems.', bloomLevel: 'EVALUATE' },
    ],
  };
}

export function generateMockCurriculumTree(
  paramsOrTitle:
    | {
        courseTitle: string;
        trackType: CurriculumTrackType;
        sessionCount: number;
        hoursPerSession: number;
        technologyContext?: {
          assessmentType?: string | null;
          programmingLanguage?: string | null;
          languageVersion?: string | null;
          toolPlatform?: string | null;
          toolVersion?: string | null;
          frameworkLibrary?: string | null;
          runtimeCompiler?: string | null;
          devEnvironment?: string | null;
          environmentRequirements?: string | null;
        } | null;
      }
    | string,
  posSessionCount?: number,
  posHoursPerSession?: number,
  posTrackType?: CurriculumTrackType,
  posTechContext?: {
    assessmentType?: string | null;
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    toolPlatform?: string | null;
    toolVersion?: string | null;
    frameworkLibrary?: string | null;
    runtimeCompiler?: string | null;
    devEnvironment?: string | null;
    environmentRequirements?: string | null;
  } | null
): StructuredCurriculumTree {
  let courseTitle: string;
  let trackType: CurriculumTrackType;
  let sessionCount: number;
  let hoursPerSession: number;
  let technologyContext: any;

  if (typeof paramsOrTitle === 'string') {
    courseTitle = paramsOrTitle;
    sessionCount = posSessionCount ?? 10;
    hoursPerSession = posHoursPerSession ?? 1.5;
    trackType = posTrackType ?? 'THEORY';
    technologyContext = posTechContext ?? null;
  } else {
    courseTitle = paramsOrTitle.courseTitle;
    trackType = paramsOrTitle.trackType;
    sessionCount = paramsOrTitle.sessionCount;
    hoursPerSession = paramsOrTitle.hoursPerSession;
    technologyContext = paramsOrTitle.technologyContext ?? null;
  }

  const totalHours = Number((sessionCount * hoursPerSession).toFixed(1));
  const lowerTitle = courseTitle.toLowerCase();
  const lang = technologyContext?.programmingLanguage?.trim();
  const langVer = technologyContext?.languageVersion?.trim();
  const langWithVer = lang ? (langVer ? `${lang} ${langVer}` : lang) : null;
  const tool = technologyContext?.toolPlatform?.trim();
  const toolVer = technologyContext?.toolVersion?.trim();
  const toolWithVer = tool ? (toolVer ? `${tool} ${toolVer}` : tool) : null;
  const tech = langWithVer || toolWithVer || 'Standard Industry Toolset';

  const isJava = Boolean(
    (lang && /java\b/i.test(lang)) ||
    (/java\b/i.test(tech)) ||
    (lowerTitle.includes('java'))
  );

  // Analyze subject dynamically using SubjectDomainBlueprint
  const blueprint = analyzeSubjectDomain({
    subjectName: courseTitle,
    technologyContext,
  });

  // Select appropriate template based on subject name & track
  let template: SubjectTemplate;
  if (lowerTitle.includes('test') || lowerTitle.includes('qa') || lowerTitle.includes('quality assurance')) {
    template = trackType === 'PRACTICAL' ? getStqaPracticalTemplate(tech, isJava) : getStqaTheoryTemplate();
  } else if (lowerTitle.includes('data structure') || lowerTitle.includes('algorithm') || lowerTitle.includes('dsa')) {
    template = trackType === 'PRACTICAL' ? getDsaPracticalTemplate(tech, isJava) : getDsaTheoryTemplate();
  } else if (lowerTitle.includes('database') || lowerTitle.includes('dbms') || lowerTitle.includes('sql')) {
    template = getDbmsTemplate();
  } else if (lowerTitle.includes('python') || lowerTitle.includes('cloud') || lowerTitle.includes('automation')) {
    template = getPythonTemplate();
  } else {
    // Dynamic domain synthesis from SubjectDomainBlueprint for arbitrary courses
    template = {
      modules: blueprint.theoryModuleBlueprints.map((m) => ({
        title: m.title,
        description: m.description,
        sessions: m.sessionBlueprints.map((s) => ({
          title: s.title,
          cloCode: s.cloCode,
          objectives: s.objectives,
          topics: s.topics,
        })),
      })),
      clos: blueprint.courseLearningOutcomes.map((c) => ({
        outcomeCode: c.outcomeCode,
        description: c.description,
        bloomLevel: c.bloomLevel,
      })),
    };
  }

  // If PRACTICAL track for non-STQA/DSA, synthesize directly from practicalLabBlueprints
  if (
    trackType === 'PRACTICAL' &&
    !lowerTitle.includes('test') &&
    !lowerTitle.includes('qa') &&
    !lowerTitle.includes('data structure') &&
    !lowerTitle.includes('algorithm') &&
    !lowerTitle.includes('dsa')
  ) {
    const labBlueprints = blueprint.practicalLabBlueprints;
    const numModules = Math.min(Math.max(sessionCount >= 8 ? 4 : 2, 2), 4);
    const labsPerMod = Math.floor(sessionCount / numModules);
    const remainder = sessionCount % numModules;

    const modules: CurriculumModuleItem[] = [];
    let currentLabNum = 1;

    const dynamicStages = (blueprint.understanding?.pedagogicalStages && blueprint.understanding.pedagogicalStages.length > 0)
      ? blueprint.understanding.pedagogicalStages.map((s: any) => s.title)
      : (blueprint.pedagogicalProgression && blueprint.pedagogicalProgression.length > 0)
        ? blueprint.pedagogicalProgression.map((s: any) => s.stageName)
        : [];

    const modTitles = [
      dynamicStages[0] || `${blueprint.courseTitle} Foundations & Studio Practice`,
      dynamicStages[1] || `${blueprint.courseTitle} Applied Techniques & Core Practice`,
      dynamicStages[2] || `${blueprint.courseTitle} Advanced Methods & Analysis`,
      dynamicStages[3] || `${blueprint.courseTitle} Integrated Capstone & Portfolio`,
    ];

    for (let m = 0; m < numModules; m++) {
      const modNum = m + 1;
      const labsInThisMod = labsPerMod + (m < remainder ? 1 : 0);
      const modHours = Number((labsInThisMod * hoursPerSession).toFixed(1));
      const moduleSessions: CurriculumSessionItem[] = [];

      for (let s = 0; s < labsInThisMod; s++) {
        const lNum = currentLabNum++;
        const labBlueprint = labBlueprints[(lNum - 1) % labBlueprints.length];
        const cleanTitle = labBlueprint.labTitle.replace(/^(Lab\s+\d+:\s*)+/i, '').trim();
        const labTitle = `Lab ${lNum}: ${cleanTitle}`;
        const cloCode = `CLO-${Math.min(modNum, blueprint.courseLearningOutcomes.length)}`;

        moduleSessions.push({
          sessionNumber: lNum,
          title: labTitle,
          sessionType: 'PRACTICAL',
          durationHours: hoursPerSession,
          sequenceOrder: lNum,
          prerequisites: lNum === 1 ? (blueprint.isProgramming ? ['Configured development environment'] : ['Course baseline equipment & studio setup']) : [`Lab ${lNum - 1}`],
          pedagogicalNotes: `Implementation focus: ${labBlueprint.implementationFocus}`,
          learningObjectives: [labBlueprint.practicalObjective, ...labBlueprint.practicalActivities],
          cloAlignment: [cloCode],
          topics: [
            {
              topicNumber: 1,
              title: cleanTitle,
              description: labBlueprint.implementationFocus,
              sequenceOrder: 1,
              subtopics: labBlueprint.exerciseFocus.map((ex, exIdx) => ({
                title: ex,
                sequence: exIdx + 1,
              })),
            },
          ],
        });
      }

      modules.push({
        moduleNumber: modNum,
        title: modTitles[m % modTitles.length],
        description: `Hands-on laboratory sessions focusing on practical execution and skill mastery.`,
        estimatedHours: modHours,
        sequenceOrder: modNum,
        sessions: moduleSessions,
      });
    }

    return {
      courseTitle,
      trackType,
      totalSessions: sessionCount,
      totalHours,
      hoursPerSession,
      courseLearningOutcomes: blueprint.courseLearningOutcomes.map((c, i) => ({
        outcomeCode: c.outcomeCode,
        description: c.description,
        bloomLevel: c.bloomLevel,
        sequenceOrder: i + 1,
      })),
      modules,
    };
  }

  // Flatten template sessions for theory (or specialized practicals)
  const availableTemplateSessions: {
    modIndex: number;
    modTitle: string;
    modDesc: string;
    session: SubjectTemplate['modules'][0]['sessions'][0];
  }[] = [];

  template.modules.forEach((mod, modIdx) => {
    mod.sessions.forEach((s) => {
      availableTemplateSessions.push({
        modIndex: modIdx,
        modTitle: mod.title,
        modDesc: mod.description,
        session: s,
      });
    });
  });

  // Determine number of modules: 3 to 5 modules
  const numModules = Math.min(
    Math.max(sessionCount >= 8 ? 4 : sessionCount >= 6 ? 3 : 2, 2),
    template.modules.length
  );
  const baseSessionsPerModule = Math.floor(sessionCount / numModules);
  const remainder = sessionCount % numModules;

  const modules: CurriculumModuleItem[] = [];
  let currentSessionNum = 1;

  const totalTemplateSessions = template.modules.reduce((sum, mod) => sum + mod.sessions.length, 0);

  for (let m = 0; m < numModules; m++) {
    const modNum = m + 1;
    const sessionsInThisMod =
      sessionCount === totalTemplateSessions && numModules === template.modules.length
        ? template.modules[m].sessions.length
        : baseSessionsPerModule + (m < remainder ? 1 : 0);
    const modEstimatedHours = Number((sessionsInThisMod * hoursPerSession).toFixed(1));
    const modTemplate = template.modules[m % template.modules.length];

    const moduleSessions: CurriculumSessionItem[] = [];

    for (let s = 0; s < sessionsInThisMod; s++) {
      const sNum = currentSessionNum++;
      // Pick template session cyclically or derive progressively
      const templateSession =
        modTemplate.sessions[s % modTemplate.sessions.length] ||
        availableTemplateSessions[(sNum - 1) % availableTemplateSessions.length].session;

      // Clean template session title of any existing "Lab X:" or "Session Y:" prefix
      const cleanSessionTitle = templateSession.title
        .replace(/^((Lab|Session)\s+\d+:\s*)+/i, '')
        .trim();

      // Ensure session title has progressive context if repeating within a module
      const isDuplicateInMod = s >= modTemplate.sessions.length;
      let baseTitle = cleanSessionTitle;
      if (isDuplicateInMod) {
        const stage = s === modTemplate.sessions.length ? 'Advanced Topics & Case Studies' : 'Applied Synthesis & Optimization';
        baseTitle = `${cleanSessionTitle} — Part ${Math.floor(s / modTemplate.sessions.length) + 1} (${stage})`;
      }

      // Strictly single prefix: "Lab N: <Title>" for practicals, "<Title>" for theory
      const sessionTitle = trackType === 'PRACTICAL' ? `Lab ${sNum}: ${baseTitle}` : baseTitle;

      const cloCode = templateSession.cloCode || `CLO-${modNum}`;

      moduleSessions.push({
        sessionNumber: sNum,
        title: sessionTitle,
        sessionType: trackType,
        durationHours: hoursPerSession,
        sequenceOrder: sNum,
        prerequisites: sNum === 1 ? ['Foundational course entry prerequisites'] : [`Session ${sNum - 1}`],
        pedagogicalNotes: `Focus on progressive instructional mastery of ${templateSession.topics[0]?.title || 'session concepts'}.`,
        learningObjectives: templateSession.objectives.map((obj, oIdx) =>
          isDuplicateInMod ? `${obj} in advanced context (Part ${Math.floor(s / modTemplate.sessions.length) + 1}).` : obj
        ),
        cloAlignment: [cloCode],
        topics: templateSession.topics.map((t, tIdx) => ({
          topicNumber: tIdx + 1,
          title: isDuplicateInMod ? `${t.title} (Advanced Depth)` : t.title,
          description: t.description,
          sequenceOrder: tIdx + 1,
          subtopics: t.subtopics.map((st, stIdx) => ({
            title: st,
            sequence: stIdx + 1,
          })),
        })),
      });
    }

    const cleanModTitle = modTemplate.title.replace(/^(Module\s+\d+:\s*)+/i, '').trim();

    modules.push({
      moduleNumber: modNum,
      title: cleanModTitle,
      description: modTemplate.description,
      estimatedHours: modEstimatedHours,
      sequenceOrder: modNum,
      sessions: moduleSessions,
    });
  }

  return {
    courseTitle,
    trackType,
    totalSessions: sessionCount,
    totalHours,
    hoursPerSession,
    courseLearningOutcomes: template.clos.map((c, i) => ({
      outcomeCode: c.outcomeCode,
      description: c.description,
      bloomLevel: c.bloomLevel,
      sequenceOrder: i + 1,
    })),
    modules,
  };
}

export function getDevSessionContent(sessionId: string) {
  if (sessionId === DEMO_IDS.SESSION_DBMS_1) {
    return {
      sessionContent: demoSessionContent,
      currentVersion: demoSessionContentVersion,
      versions: [demoSessionContentVersion],
      theorySections: demoTheoryContentSections,
      practicalActivities: [],
    };
  }
  return null;
}

export function getDevParticipantNotes(sessionId: string) {
  if (sessionId === DEMO_IDS.SESSION_DBMS_1) {
    return {
      participantNote: demoParticipantNote,
      currentVersion: demoParticipantNoteVersion,
      finalizedVersion: demoParticipantNoteVersion,
      versions: [demoParticipantNoteVersion],
      completion: demoSessionCompletion,
    };
  }
  return null;
}

export function getDevPackagedDocument(sessionId: string, format: string) {
  if (sessionId === DEMO_IDS.SESSION_DBMS_1) {
    const isHtml = format === 'HTML_PRINTABLE' || format === 'HTML';
    const content = isHtml ? demoParticipantNotesHtml : demoParticipantNotesMarkdown;
    return {
      content,
      metadata: {
        format,
        mimeType: isHtml ? 'text/html' : 'text/markdown',
        sizeBytes: Buffer.byteLength(content, 'utf8'),
        checksum: demoParticipantNotesChecksum,
        compiledAt: '2026-01-01T00:00:00Z',
        versionNumber: '1.0',
        sourceContentVersionNumber: '1.0',
      },
    };
  }
  return null;
}

export function createDevDraftFromApproved(curriculumId: string) {
  for (const [key, currData] of g._devCurricula!.entries()) {
    if (currData.curriculum?.id === curriculumId) {
      const approvedVersion = currData.versions?.find(
        (v: any) => v.status === 'APPROVED' || v.isAuthoritative
      );
      if (!approvedVersion) {
        return { success: false, error: 'No approved curriculum version found to branch from.' };
      }
      const nextDraftVersion = `${approvedVersion.versionMajor || 1}.1`;
      const draftVersion = {
        ...approvedVersion,
        id: `dev-ver-${Date.now()}`,
        versionNumber: nextDraftVersion,
        versionMajor: approvedVersion.versionMajor || 1,
        versionMinor: 1,
        status: 'DRAFT',
        isAuthoritative: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      currData.curriculum.status = 'DRAFT';
      currData.curriculum.currentVersionId = draftVersion.id;
      currData.currentVersion = draftVersion;
      currData.versions = [draftVersion, ...(currData.versions || [])];
      g._devCurricula!.set(key, currData);
      return {
        success: true,
        newVersionId: draftVersion.id,
        versionNumber: nextDraftVersion,
      };
    }
  }
  return { success: false, error: 'Curriculum not found in dev store', newVersionId: '', versionNumber: '' };
}

export function deriveRegeneratedSessionContent(
  instructions: string,
  sessionNumber: number,
  sessionType: 'THEORY' | 'PRACTICAL',
  currentTitle: string,
  subjectName: string = 'C Programming'
) {
  const dummySession: CurriculumSessionItem = {
    sessionNumber,
    title: currentTitle,
    sessionType,
    durationHours: 1,
    sequenceOrder: sessionNumber,
    prerequisites: ['Basic introductory knowledge.'],
    learningObjectives: ['Foundational concepts and principles.'],
    topics: [
      {
        topicNumber: 1,
        title: 'Foundational Concepts',
        description: 'Core principles and formal models.',
        sequenceOrder: 1,
        subtopics: [{ title: 'Overview', sequence: 1 }],
      },
    ],
  };

  const regResult = SelectiveRegenerationEngine.regenerateSession({
    instruction: instructions,
    subjectName,
    technologyContext: {
      programmingLanguage: 'C',
    },
    existingSession: dummySession,
  });

  if (regResult.success && regResult.regeneratedSession) {
    return {
      title: regResult.regeneratedSession.title,
      objectives: regResult.regeneratedSession.learningObjectives,
      topics: regResult.regeneratedSession.topics,
    };
  }

  return {
    title: currentTitle,
    objectives: dummySession.learningObjectives,
    topics: dummySession.topics,
  };
}

export function regenerateDevSession(
  versionId: string,
  sessionNumber: number,
  facultyInstructions: string
) {
  for (const [key, currData] of g._devCurricula!.entries()) {
    const v = currData.versions?.find((item: any) => item.id === versionId);
    if (v) {
      const tree = v.structureSnapshot as StructuredCurriculumTree;
      if (!tree || !tree.modules) continue;
      for (const mod of tree.modules) {
        for (let sIdx = 0; sIdx < mod.sessions.length; sIdx++) {
          const s = mod.sessions[sIdx];
          if (s.sessionNumber === sessionNumber) {
            const subjectId = currData.curriculum?.subjectId || key.split('-')[0];
            const subject = getDevSubject(subjectId);
            const subjectName = subject?.name || currData.subject?.name || tree.courseTitle || 'Subject';

            const priorSessionTitle = sIdx > 0 ? mod.sessions[sIdx - 1].title : null;
            const nextSessionTitle = sIdx < mod.sessions.length - 1 ? mod.sessions[sIdx + 1].title : null;

            const regResult = SelectiveRegenerationEngine.regenerateSession({
              instruction: facultyInstructions,
              subjectName,
              subjectCode: subject?.code,
              department: subject?.department,
              degree: subject?.degree,
              academicYear: subject?.academicYear,
              semester: subject?.semester,
              technologyContext: {
                programmingLanguage: subject?.programmingLanguage,
                languageVersion: subject?.languageVersion,
                toolPlatform: subject?.toolPlatform,
                toolVersion: subject?.toolVersion,
              },
              existingSession: s,
              priorSessionTitle,
              nextSessionTitle,
            });

            if (!regResult.success || !regResult.regeneratedSession) {
              return {
                success: false,
                error:
                  regResult.error ||
                  `Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content. Please provide a clearer instruction related to ${subjectName}.`,
                regeneratedSession: null,
              };
            }

            const candidate = regResult.regeneratedSession;
            s.title = candidate.title;
            s.learningObjectives = candidate.learningObjectives;
            s.topics = candidate.topics;
            s.prerequisites = candidate.prerequisites;
            s.pedagogicalNotes = candidate.pedagogicalNotes;

            v.structureSnapshot = { ...tree };
            v.updatedAt = new Date().toISOString();
            currData.currentVersion = v;
            g._devCurricula!.set(key, currData);
            return {
              success: true,
              regeneratedSession: s,
            };
          }
        }
      }
    }
  }
  return { success: false, error: 'Session not found in dev store', regeneratedSession: null };
}

export function findDevSession(sessionIdOrNum: string | number, targetSubjectId?: string) {
  for (const [key, currData] of g._devCurricula!.entries()) {
    const subjectId = currData.curriculum?.subjectId || key.split('-')[0];
    if (targetSubjectId && subjectId !== targetSubjectId) {
      continue;
    }
    const tree = currData.currentVersion?.structureSnapshot as StructuredCurriculumTree;
    if (tree && tree.modules) {
      for (const mod of tree.modules) {
        for (const s of mod.sessions) {
          if (
            s.sessionNumber === Number(sessionIdOrNum) ||
            (s as any).id === sessionIdOrNum ||
            `session-${s.sessionNumber}` === sessionIdOrNum ||
            `dev-session-${s.sessionNumber}` === sessionIdOrNum
          ) {
            const subject = getDevSubject(subjectId);
            const isApproved =
              currData.curriculum?.status === 'APPROVED' ||
              Boolean(currData.curriculum?.approvedVersionId) ||
              Boolean(currData.currentVersion?.isAuthoritative);
            return {
              session: {
                id: (s as any).id || `dev-session-${s.sessionNumber}`,
                sessionNumber: s.sessionNumber,
                sessionType: s.sessionType || (key.endsWith('-PRACTICAL') ? 'PRACTICAL' : 'THEORY'),
                title: s.title,
                durationHours: s.durationHours,
                learningObjectives: s.learningObjectives || [],
                topics: s.topics || [],
              },
              subject: subject || {
                id: subjectId,
                name: tree.courseTitle || 'Subject',
                code: 'COURSE',
              },
              curriculumApproved: isApproved,
            };
          }
        }
      }
    }
  }
  return null;
}
