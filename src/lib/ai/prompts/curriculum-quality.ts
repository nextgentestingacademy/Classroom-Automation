import { z } from 'zod';
import type { PromptDefinition } from '../types';
import type { QualityFinding } from '../../curriculum/types';

export const qualityFindingSchema = z.object({
  severity: z.enum(['INFO', 'WARNING', 'ERROR']),
  category: z.enum([
    'PREREQUISITE',
    'PROGRESSION',
    'DUPLICATION',
    'REPETITION',
    'RELEVANCE',
    'BALANCE',
    'ALIGNMENT',
    'COHERENCE',
    'BLOOM',
    'PEDAGOGY',
    'ENVIRONMENT',
    'TECHNOLOGY',
  ]),
  sessionNumber: z.number().int().positive().optional().nullable(),
  message: z.string().min(1),
  recommendation: z.string().optional().nullable(),
});

export const qualityCheckOutputSchema = z.object({
  overallAssessment: z.string().min(1),
  findings: z.array(qualityFindingSchema),
});

export type QualityCheckOutput = z.infer<typeof qualityCheckOutputSchema>;

export const curriculumQualityInputSchema = z.object({
  subjectName: z.string().min(1),
  trackType: z.enum(['THEORY', 'PRACTICAL']),
  practicalAssessmentType: z.string().optional().nullable(),
  toolPlatform: z.string().optional().nullable(),
  programmingLanguage: z.string().optional().nullable(),
  curriculumSummary: z.string().min(1),
});

export type CurriculumQualityInput = z.infer<typeof curriculumQualityInputSchema>;

export const curriculumQualityPrompt: PromptDefinition<
  CurriculumQualityInput,
  QualityCheckOutput
> = {
  id: 'CURRICULUM_QUALITY_CHECK_V1',
  version: '2.0.0',
  model: 'gemini-2.5-flash',
  temperature: 0.1,
  systemInstruction: `You are an expert university accreditation auditor and academic quality assurance reviewer.
Your responsibility is to inspect a proposed course curriculum and identify pedagogical issues, ordering defects, repetition, or domain misalignments.

EVALUATION CRITERIA:
1. Subject Relevance: Does the curriculum authentically teach the configured subject? Flag generic filler or off-topic domains as RELEVANCE issues.
2. Non-Repetition & Topic Diversity: Are sessions repetitive, near-duplicate, or using copied learning objectives? Flag repeated boilerplate as REPETITION or DUPLICATION.
3. Prerequisite Ordering: Are advanced concepts introduced before foundational topics? (e.g. Test Automation before Testing Fundamentals; Normalization before Relational Algebra).
4. Logical & Difficulty Progression: Does cognitive load scale gracefully according to Bloom's taxonomy from foundational to higher-order competencies?
5. Course Learning Outcome (CLO) Alignment: Do sessions meaningfully contribute to defined course competencies without orphan CLOs?
6. Technology & Practical Realism: For practical tracks, are hands-on labs coherent with the stated tool/language?
7. Session Balance: Are topics evenly distributed across the semester budget?

SEVERITY CLASSIFICATION:
- ERROR: Severe architectural or pedagogical violation that must block approval (e.g. multiple duplicate sessions, curriculum unrelated to subject, inverted prerequisite order).
- WARNING: Pacing imbalance, minor topic overlap, or limited cognitive-level diversity.
- INFO: Intentional revision/reinforcement sessions, enrichment suggestions, or pedagogical tips.

Output MUST strictly adhere to the declared JSON schema.`,

  inputSchema: curriculumQualityInputSchema,
  outputSchema: qualityCheckOutputSchema,

  buildPrompt: (input) => {
    return `Perform a comprehensive quality assurance audit on the following proposed curriculum:

SUBJECT: ${input.subjectName}
TRACK: ${input.trackType}
${input.programmingLanguage ? `PROGRAMMING LANGUAGE: ${input.programmingLanguage}` : ''}
${input.toolPlatform ? `TOOL / PLATFORM: ${input.toolPlatform}` : ''}

PROPOSED CURRICULUM SPECIFICATION:
${input.curriculumSummary}

Provide structured audit findings with severity (INFO, WARNING, ERROR), category, session number (if applicable), clear description of the issue, and actionable remediation recommendation.`;
  },
};
