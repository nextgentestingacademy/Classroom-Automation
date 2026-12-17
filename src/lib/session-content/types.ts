import { z } from 'zod';
import type {
  SessionContentStatus,
  ContentReviewStatus,
  SessionSectionType,
  PracticalActivityType,
  ProblemDifficulty,
} from '../db/schema/session_contents';

export type {
  SessionContentStatus,
  ContentReviewStatus,
  SessionSectionType,
  PracticalActivityType,
  ProblemDifficulty,
};

// ---------------------------------------------------------------------------
// 1. Theory Content Structures
// ---------------------------------------------------------------------------

export interface TheoryMisconceptionItem {
  misconception: string;
  correction: string;
}

export interface TheoryContentSectionItem {
  sectionNumber: number;
  sectionType: SessionSectionType;
  title: string;
  estimatedMinutes: number;
  spokenScript: string;
  instructorPrompts: string[];
  expectedResponses: string[];
  misconceptions: TheoryMisconceptionItem[];
  boardWork?: string | null;
  sequenceOrder: number;
}

export interface TheorySessionContentTree {
  sessionType: 'THEORY';
  sessionNumber: number;
  sessionTitle: string;
  durationHours: number;
  totalPlannedMinutes: number;
  targetWordCount: number;
  learningObjectivesCovered: string[];
  topicsCovered: string[];
  sections: TheoryContentSectionItem[];
}

// ---------------------------------------------------------------------------
// 2. Practical Content Structures
// ---------------------------------------------------------------------------

export interface CodeWalkthroughStep {
  lines: string;
  explanation: string;
}

export interface CommonErrorItem {
  mistake: string;
  explanation: string;
  fix: string;
}

export interface TroubleshootingItem {
  problem: string;
  solution: string;
}

export interface ProgrammingProblemItem {
  problemNumber: number;
  difficulty: ProblemDifficulty;
  title: string;
  problemStatement: string;
  learningObjective: string;
  inputSpecification?: string | null;
  expectedOutput: string;
  constraints?: string | null;
  instructorApproach?: string | null;
  code: string;
  lineByLineWalkthrough: CodeWalkthroughStep[];
  commonErrors: CommonErrorItem[];
  debuggingGuidance?: string | null;
  challengeExtension?: string | null;
  instructorNotes?: string | null;
}

export interface PracticalActivityItem {
  activityNumber: number;
  activityType: PracticalActivityType;
  title: string;
  objective: string;
  estimatedMinutes: number;
  sequenceOrder: number;
  toolName?: string | null;
  toolVersion?: string | null;
  setupInstructions?: string | null;
  stepByStepProcedure?: string[];
  expectedResults?: string | null;
  troubleshootingGuide?: TroubleshootingItem[];
  validationChecklist?: string[];
  completionCriteria?: string | null;
  instructorNotes?: string | null;
  problems?: ProgrammingProblemItem[];
}

export interface PracticalSessionContentTree {
  sessionType: 'PRACTICAL';
  sessionNumber: number;
  sessionTitle: string;
  practicalType: 'PROGRAMMING' | 'NON_PROGRAMMING' | 'MIXED';
  durationHours: number;
  totalPlannedMinutes: number;
  learningObjectivesCovered: string[];
  topicsCovered: string[];
  toolPlatform?: string | null;
  toolVersion?: string | null;
  programmingLanguage?: string | null;
  languageVersion?: string | null;
  activities: PracticalActivityItem[];
}

export type SessionContentTree = TheorySessionContentTree | PracticalSessionContentTree;

// ---------------------------------------------------------------------------
// 3. Validation Findings & Summary
// ---------------------------------------------------------------------------

export type FindingSeverity = 'INFO' | 'WARNING' | 'ERROR';

export interface SessionQualityFinding {
  severity: FindingSeverity;
  category:
    | 'COVERAGE'
    | 'PACING'
    | 'CLARITY'
    | 'CODE_QUALITY'
    | 'PEDAGOGY'
    | 'TOOL_ALIGNMENT';
  sectionNumber?: number;
  message: string;
  recommendation?: string;
}

export interface SessionDeterministicResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface SessionValidationSummary {
  deterministicValid: boolean;
  errors: string[];
  warnings: string[];
  qualityFindings: SessionQualityFinding[];
  canFinalize: boolean;
  qualityScore: number;
}

// ---------------------------------------------------------------------------
// 4. Zod Schemas for Structured AI Generation & Serialization
// ---------------------------------------------------------------------------

export const theoryMisconceptionSchema = z.object({
  misconception: z.string().min(1),
  correction: z.string().min(1),
});

export const theoryContentSectionSchema = z.object({
  sectionNumber: z.number().int().positive(),
  sectionType: z.enum([
    'OPENING',
    'LEARNING_OUTCOMES',
    'TOPIC_INTRO',
    'CONCEPT_EXPLANATION',
    'EXAMPLE',
    'INTERACTION_QA',
    'CLARIFICATION_MISCONCEPTION',
    'PRACTICAL_DEMO',
    'ACTIVITY',
    'RECAP',
    'KNOWLEDGE_CHECK',
    'SUMMARY',
    'CLOSING',
  ]),
  title: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  spokenScript: z.string().min(20, 'Spoken script must be word-for-word and readable'),
  instructorPrompts: z.array(z.string()).default([]),
  expectedResponses: z.array(z.string()).default([]),
  misconceptions: z.array(theoryMisconceptionSchema).default([]),
  boardWork: z.string().optional().nullable(),
  sequenceOrder: z.number().int().positive(),
});

export const theorySessionContentSchema = z.object({
  sessionType: z.literal('THEORY'),
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  durationHours: z.number().positive(),
  totalPlannedMinutes: z.number().int().positive(),
  targetWordCount: z.number().int().positive(),
  learningObjectivesCovered: z.array(z.string()).min(1),
  topicsCovered: z.array(z.string()).min(1),
  sections: z.array(theoryContentSectionSchema).min(3, 'At least 3 structured sections required'),
});

export const codeWalkthroughStepSchema = z.object({
  lines: z.string().min(1),
  explanation: z.string().min(1),
});

export const commonErrorSchema = z.object({
  mistake: z.string().min(1),
  explanation: z.string().min(1),
  fix: z.string().min(1),
});

export const troubleshootingItemSchema = z.object({
  problem: z.string().min(1),
  solution: z.string().min(1),
});

export const programmingProblemSchema = z.object({
  problemNumber: z.number().int().positive(),
  difficulty: z.enum(['VERY_EASY', 'EASY', 'MEDIUM', 'HARD']).default('EASY'),
  title: z.string().min(1),
  problemStatement: z.string().min(10),
  learningObjective: z.string().min(1),
  inputSpecification: z.string().optional().nullable(),
  expectedOutput: z.string().min(1, 'Expected output cannot be empty'),
  constraints: z.string().optional().nullable(),
  instructorApproach: z.string().optional().nullable(),
  code: z.string().min(10, 'Full runnable code is required'),
  lineByLineWalkthrough: z.array(codeWalkthroughStepSchema).default([]),
  commonErrors: z.array(commonErrorSchema).default([]),
  debuggingGuidance: z.string().optional().nullable(),
  challengeExtension: z.string().optional().nullable(),
  instructorNotes: z.string().optional().nullable(),
});

export const practicalActivitySchema = z.object({
  activityNumber: z.number().int().positive(),
  activityType: z.enum(['PROGRAMMING', 'TOOL_NON_PROGRAMMING']),
  title: z.string().min(1),
  objective: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  sequenceOrder: z.number().int().positive(),
  toolName: z.string().optional().nullable(),
  toolVersion: z.string().optional().nullable(),
  setupInstructions: z.string().optional().nullable(),
  stepByStepProcedure: z.array(z.string()).default([]),
  expectedResults: z.string().optional().nullable(),
  troubleshootingGuide: z.array(troubleshootingItemSchema).default([]),
  validationChecklist: z.array(z.string()).default([]),
  completionCriteria: z.string().optional().nullable(),
  instructorNotes: z.string().optional().nullable(),
  problems: z.array(programmingProblemSchema).default([]),
});

export const practicalSessionContentSchema = z.object({
  sessionType: z.literal('PRACTICAL'),
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  practicalType: z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']),
  durationHours: z.number().positive(),
  totalPlannedMinutes: z.number().int().positive(),
  learningObjectivesCovered: z.array(z.string()).min(1),
  topicsCovered: z.array(z.string()).min(1),
  toolPlatform: z.string().optional().nullable(),
  toolVersion: z.string().optional().nullable(),
  programmingLanguage: z.string().optional().nullable(),
  languageVersion: z.string().optional().nullable(),
  activities: z.array(practicalActivitySchema).min(1, 'At least one practical activity required'),
});

export const sessionQualityValidationSchema = z.object({
  qualityScore: z.number().min(0).max(100),
  findings: z
    .array(
      z.object({
        severity: z.enum(['INFO', 'WARNING', 'ERROR']),
        category: z.enum([
          'COVERAGE',
          'PACING',
          'CLARITY',
          'CODE_QUALITY',
          'PEDAGOGY',
          'TOOL_ALIGNMENT',
        ]),
        sectionNumber: z.number().optional(),
        message: z.string(),
        recommendation: z.string().optional(),
      })
    )
    .default([]),
});

export type SessionQualityValidationOutput = z.infer<typeof sessionQualityValidationSchema>;

export const sectionRegenerationSchema = z.object({
  sectionNumber: z.number().int().positive(),
  title: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  spokenScript: z.string().min(20),
  instructorPrompts: z.array(z.string()).default([]),
  expectedResponses: z.array(z.string()).default([]),
  misconceptions: z.array(theoryMisconceptionSchema).default([]),
  boardWork: z.string().optional().nullable(),
});

export type SectionRegenerationOutput = z.infer<typeof sectionRegenerationSchema>;
