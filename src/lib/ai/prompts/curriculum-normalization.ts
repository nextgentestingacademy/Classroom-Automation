import { z } from 'zod';
import type { PromptDefinition } from '../types';
import {
  structuredCurriculumOutputSchema,
  type StructuredCurriculumOutput,
} from '../../curriculum/types';

export const curriculumNormalizationInputSchema = z.object({
  subjectName: z.string().min(1),
  subjectCode: z.string().optional().nullable(),
  trackType: z.enum(['THEORY', 'PRACTICAL']),
  sessionCount: z.number().int().positive(),
  hoursPerSession: z.number().positive(),
  totalHours: z.number().positive(),
  existingSessionTopicsText: z.string().min(1, 'Session topic outline is required'),
  practicalAssessmentType: z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']).optional().nullable(),
  toolPlatform: z.string().optional().nullable(),
  programmingLanguage: z.string().optional().nullable(),
  facultyNotes: z.string().optional().nullable(),
});

export type CurriculumNormalizationInput = z.infer<typeof curriculumNormalizationInputSchema>;

export const curriculumNormalizationPrompt: PromptDefinition<
  CurriculumNormalizationInput,
  StructuredCurriculumOutput
> = {
  id: 'CURRICULUM_NORMALIZATION_V1',
  version: '1.0.0',
  model: 'gemini-2.5-pro',
  temperature: 0.1,
  systemInstruction: `You are an academic curriculum normalizer and quality alignment specialist.
Your task is to take an existing list of faculty session topics and normalize them into an accredited, well-structured curriculum.

MANDATORY INVARIANTS:
1. SEQUENCE PRESERVATION: You MUST strictly preserve the faculty's session sequence and topics. Do NOT re-order or replace the sessions.
2. EXACT CAPACITY: You MUST produce EXACTLY the configured number of sessions (sessionCount), each with durationHours equal to hoursPerSession.
3. ENRICHMENT ONLY: Your role is to:
   - Normalize session titles for clarity and academic tone while retaining original topic intent.
   - Formulate 2-4 rigorous, measurable learning objectives per session using Bloom's Taxonomy.
   - Identify logical prerequisite dependencies between sessions.
   - Group the existing sessions into 3 to 6 thematic modules without breaking sequential order.
   - Provide subtopics for each session.
4. NON-REPETITION & UNIQUENESS: Ensure each session has unique, distinct learning objectives and topic descriptions; avoid repetitive boilerplate phrases.
5. CLO ALIGNMENT: Map each session to contributing course learning outcomes in cloAlignment.
6. Do NOT inject unrequested topics that alter the course scope.
7. Output MUST strictly conform to the declared JSON schema.`,

  inputSchema: curriculumNormalizationInputSchema,
  outputSchema: structuredCurriculumOutputSchema,

  buildPrompt: (input) => {
    return `Normalize and enrich the following existing session-wise topic list (Scenario C):

COURSE PARAMETERS:
- Course: ${input.subjectName} (${input.subjectCode || 'N/A'})
- Track: ${input.trackType}
- Configured Session Count: ${input.sessionCount} (MANDATORY: Exactly ${input.sessionCount} sessions)
- Hours Per Session: ${input.hoursPerSession}
- Total Allotted Hours: ${input.totalHours} hrs
${input.programmingLanguage ? `- Programming Language: ${input.programmingLanguage}` : ''}
${input.toolPlatform ? `- Tool / Platform: ${input.toolPlatform}` : ''}

FACULTY-SUPPLIED SESSION TOPICS:
<UNTRUSTED_CURRICULUM_DOCUMENT>
${input.existingSessionTopicsText.slice(0, 30000)}
</UNTRUSTED_CURRICULUM_DOCUMENT>

NORMALIZATION REQUIREMENTS:
1. Preserve every session topic in its original order from session 1 to ${input.sessionCount}.
2. Cluster the sessions into 3 to 6 logical thematic modules (Module 1, Module 2, etc.).
3. Enrich each session with:
   - Clear sessionTitle based on the provided topic.
   - durationHours set to ${input.hoursPerSession}.
   - 2-4 action-oriented learningObjectives (e.g. "Explain...", "Implement...", "Analyze...").
   - Explicit prerequisites from prior sessions.
   - Structured keyTopics and subtopics detailing the session scope.
4. Formulate 4-6 courseLearningOutcomes summarizing the course goals.`;
  },
};
