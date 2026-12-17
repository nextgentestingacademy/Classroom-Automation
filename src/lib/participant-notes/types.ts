import { z } from 'zod';
import type { FindingSeverity } from '../curriculum/types';

// ---------------------------------------------------------------------------
// Theory Participant Notes Schemas
// ---------------------------------------------------------------------------

export const theoryKeyConceptSchema = z.object({
  concept: z.string().min(1),
  definition: z.string().min(1),
  explanation: z.string().min(1),
  examples: z.array(z.string()).optional(),
  formulas: z.array(z.string()).optional(),
});

export const theoryParticipantSectionSchema = z.object({
  sectionNumber: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  keyConcepts: z.array(theoryKeyConceptSchema).min(1),
  boardWorkSummary: z.string().optional().nullable(),
  commonMisconceptions: z.array(z.string()).optional(),
  takeaways: z.array(z.string()).min(1),
});

export const theoryParticipantNotesSchema = z.object({
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  sessionType: z.literal('THEORY'),
  learningObjectives: z.array(z.string()).min(1),
  sections: z.array(theoryParticipantSectionSchema).min(1),
  sessionRecap: z.string().min(10),
  keyTakeaways: z.array(z.string()).min(1),
});

export type TheoryKeyConcept = z.infer<typeof theoryKeyConceptSchema>;
export type TheoryParticipantSection = z.infer<typeof theoryParticipantSectionSchema>;
export type TheoryParticipantNotesTree = z.infer<typeof theoryParticipantNotesSchema>;

// ---------------------------------------------------------------------------
// Practical Participant Notes Schemas
// ---------------------------------------------------------------------------

export const practicalCommandOrCodeSchema = z.object({
  description: z.string().min(1),
  languageOrTool: z.string().min(1),
  codeOrCommand: z.string().min(1),
  expectedOutput: z.string().min(1),
});

export const practicalToolRequirementSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  purpose: z.string().min(1),
});

export const practicalParticipantActivitySchema = z.object({
  activityNumber: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().optional(),
  activityType: z.enum(['PROGRAMMING', 'TOOL_NON_PROGRAMMING', 'TOOL_COMMAND']),
  stepByStepProcedure: z.array(z.string()).min(1),
  commandsOrCode: z.array(practicalCommandOrCodeSchema).min(1),
  verificationChecklist: z.array(z.string()).min(1),
  troubleshootingTips: z.array(z.string()).optional(),
});

export const practicalParticipantNotesSchema = z.object({
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  sessionType: z.literal('PRACTICAL'),
  practicalType: z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']).optional(),
  practicalAssessmentType: z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']).optional(),
  learningObjectives: z.array(z.string()).min(1),
  requiredToolsAndPlatforms: z.array(practicalToolRequirementSchema).min(1),
  prerequisites: z.array(z.string()).optional(),
  setupInstructions: z.array(z.string()).min(1),
  activities: z.array(practicalParticipantActivitySchema).min(1),
  keyTakeaways: z.array(z.string()).min(1),
});

export type PracticalCommandOrCode = z.infer<typeof practicalCommandOrCodeSchema>;
export type PracticalToolRequirement = z.infer<typeof practicalToolRequirementSchema>;
export type PracticalParticipantActivity = z.infer<typeof practicalParticipantActivitySchema>;
export type PracticalParticipantNotesTree = z.infer<typeof practicalParticipantNotesSchema>;

// ---------------------------------------------------------------------------
// Discriminated Union
// ---------------------------------------------------------------------------

export const participantNotesContentSchema = z.discriminatedUnion('sessionType', [
  theoryParticipantNotesSchema,
  practicalParticipantNotesSchema,
]);

export type ParticipantNotesTree =
  | TheoryParticipantNotesTree
  | PracticalParticipantNotesTree;

// ---------------------------------------------------------------------------
// AI Quality Findings Schemas
// ---------------------------------------------------------------------------

export const notesQualityFindingSchema = z.object({
  severity: z.enum(['INFO', 'WARNING', 'ERROR']),
  category: z.string().min(1),
  message: z.string().min(1),
  sectionNumber: z.number().int().positive().optional(),
});

export const notesQualityOutputSchema = z.object({
  qualityScore: z.number().int().min(0).max(100),
  findings: z.array(notesQualityFindingSchema),
});

export type NotesQualityFinding = z.infer<typeof notesQualityFindingSchema>;
export type NotesQualityOutput = z.infer<typeof notesQualityOutputSchema>;

export interface ParticipantNotesValidationSummary {
  deterministicValid: boolean;
  deterministicErrors: string[];
  deterministicWarnings: string[];
  qualityFindings: NotesQualityFinding[];
  canFinalize: boolean;
}

// ---------------------------------------------------------------------------
// Document Packaging Schemas
// ---------------------------------------------------------------------------

export interface DocumentMetadata {
  format: 'HTML_PRINTABLE' | 'HTML' | 'MARKDOWN';
  mimeType: string;
  sizeBytes: number;
  checksum: string; // SHA-256 hex string
  compiledAt: string;
  versionNumber: string;
  sourceContentVersionNumber?: string;
}

export interface PackagedDocument {
  content: string;
  metadata: DocumentMetadata;
}
