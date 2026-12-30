import { z } from 'zod';

export type CurriculumTrackType = 'THEORY' | 'PRACTICAL';
export type CurriculumScenario = 'SCENARIO_A' | 'SCENARIO_B' | 'SCENARIO_C';
export type CurriculumStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'VALIDATING'
  | 'READY_FOR_REVIEW'
  | 'APPROVED'
  | 'ARCHIVED';

export type FindingSeverity = 'INFO' | 'WARNING' | 'ERROR';

export type FindingLifecycleStatus = 'ACTIVE' | 'RESOLVED' | 'STALE' | 'SUPERSEDED';

export type QualityReviewTrigger = 'AUTOMATIC' | 'MANUAL' | 'INITIAL_GENERATION';

export type QualityReviewStatus =
  | 'COMPLETED'
  | 'FAILED'
  | 'STALE'
  | 'PENDING_REVALIDATION'
  | 'RUNNING'
  | 'NEVER_REVIEWED';

export interface QualityFinding {
  id?: string;
  severity: FindingSeverity;
  category:
    | 'PREREQUISITE'
    | 'PROGRESSION'
    | 'DUPLICATION'
    | 'REPETITION'
    | 'RELEVANCE'
    | 'BALANCE'
    | 'ALIGNMENT'
    | 'COHERENCE'
    | 'BLOOM'
    | 'PEDAGOGY'
    | 'ENVIRONMENT'
    | 'TECHNOLOGY';
  sessionNumber?: number;
  message: string;
  recommendation?: string;
  status?: FindingLifecycleStatus;
  firstDetectedAt?: string;
  resolvedAt?: string;
}

export interface CurriculumQualityReviewRecord {
  id: string;
  instituteId?: string;
  subjectId: string;
  curriculumId: string;
  curriculumVersionId: string;
  curriculumVersionNumber: string;
  contentHash: string;
  reviewedAt: string; // UTC ISO timestamp
  actorId: string;
  trigger: QualityReviewTrigger;
  status: 'COMPLETED' | 'FAILED';
  deterministicValid: boolean;
  deterministicErrors: string[];
  deterministicWarnings: string[];
  errorCount: number;
  warningCount: number;
  infoCount: number;
  aiAuditStatus: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK';
  findings: QualityFinding[];
  resolvedFindings: QualityFinding[];
  errorMessage?: string;
  durationMs?: number;
}

export interface DeterministicValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  qualityFindings?: QualityFinding[];
}

export interface ValidationSummary {
  deterministicValid: boolean;
  errors: string[];
  warnings: string[];
  qualityFindings: QualityFinding[];
  canApprove: boolean;
  aiAuditStatus?: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK';
  lastReviewedAt?: string | null;
  lastReviewId?: string | null;
  lastReviewTrigger?: QualityReviewTrigger | null;
  lastReviewStatus?: QualityReviewStatus;
  lastReviewContentHash?: string | null;
  lastFailedReviewAt?: string | null;
  lastFailedReviewError?: string | null;
  currentContentHash?: string | null;
  isStale?: boolean;
  reviewHistoryCount?: number;
}

// ---------------------------------------------------------------------------
// Curriculum Hierarchical Data Structures
// ---------------------------------------------------------------------------

export interface CurriculumSubtopicItem {
  title: string;
  sequence: number;
}

export interface CurriculumTopicItem {
  topicNumber: number;
  title: string;
  description?: string | null;
  sequenceOrder: number;
  subtopics: CurriculumSubtopicItem[];
}

export interface CurriculumLearningOutcomeItem {
  outcomeCode: string;
  description: string;
  bloomLevel?: 'REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE';
  sequenceOrder: number;
  sessionId?: string;
}

export interface CurriculumSessionItem {
  sessionNumber: number;
  title: string;
  sessionType: CurriculumTrackType;
  durationHours: number;
  sequenceOrder: number;
  prerequisites: string[];
  pedagogicalNotes?: string | null;
  sourceReference?: string | null;
  topics: CurriculumTopicItem[];
  learningObjectives: string[];
  cloAlignment?: string[];
}

export interface CurriculumUnitItem {
  unitNumber: number;
  title: string;
  description?: string | null;
  sequenceOrder: number;
  sessions?: CurriculumSessionItem[];
}

export interface CurriculumModuleItem {
  moduleNumber: number;
  title: string;
  description?: string | null;
  estimatedHours: number;
  sequenceOrder: number;
  units?: CurriculumUnitItem[];
  sessions: CurriculumSessionItem[];
}

export interface StructuredCurriculumTree {
  courseTitle: string;
  trackType: CurriculumTrackType;
  totalSessions: number;
  totalHours: number;
  hoursPerSession: number;
  modules: CurriculumModuleItem[];
  courseLearningOutcomes: CurriculumLearningOutcomeItem[];
}

// ---------------------------------------------------------------------------
// Zod Validation Schemas for AI Responses & Serialization
// ---------------------------------------------------------------------------

export const curriculumSubtopicSchema = z.object({
  title: z.string().min(1, 'Subtopic title is required'),
  sequence: z.number().int().positive(),
});

export const curriculumTopicSchema = z.object({
  topicNumber: z.number().int().positive(),
  title: z.string().min(1, 'Topic title is required'),
  description: z.string().optional().nullable(),
  sequenceOrder: z.number().int().positive(),
  subtopics: z.array(curriculumSubtopicSchema).default([]),
});

export const curriculumSessionSchema = z.object({
  sessionNumber: z.number().int().positive(),
  title: z.string().min(1, 'Session title is required'),
  durationHours: z.number().positive(),
  sequenceOrder: z.number().int().positive(),
  prerequisites: z.array(z.string()).default([]),
  learningObjectives: z.array(z.string()).min(1, 'At least one learning objective is required'),
  keyTopics: z.array(curriculumTopicSchema).default([]),
  pedagogicalNotes: z.string().optional().nullable(),
  sourceReference: z.string().optional().nullable(),
  cloAlignment: z.array(z.string()).default([]).optional(),
});

export const curriculumModuleSchema = z.object({
  moduleNumber: z.number().int().positive(),
  moduleTitle: z.string().min(1, 'Module title is required'),
  moduleDescription: z.string().optional().nullable(),
  estimatedHours: z.number().positive(),
  sessions: z.array(curriculumSessionSchema).min(1, 'Module must contain at least one session'),
});

export const structuredCurriculumOutputSchema = z.object({
  courseTitle: z.string().min(1),
  totalHours: z.number().positive(),
  modules: z.array(curriculumModuleSchema).min(1, 'Curriculum must contain at least one module'),
  courseLearningOutcomes: z
    .array(
      z.object({
        outcomeCode: z.string().min(1),
        description: z.string().min(1),
        bloomLevel: z
          .enum(['REMEMBER', 'UNDERSTAND', 'APPLY', 'ANALYZE', 'EVALUATE', 'CREATE'])
          .default('UNDERSTAND'),
      })
    )
    .default([]),
});

export type StructuredCurriculumOutput = z.infer<typeof structuredCurriculumOutputSchema>;
