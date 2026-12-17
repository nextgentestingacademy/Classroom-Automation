import { z } from 'zod';
import type { PromptDefinition } from '../types';
import { curriculumSessionSchema } from '../../curriculum/types';

export const selectiveRegenerationInputSchema = z.object({
  subjectName: z.string().min(1),
  trackType: z.enum(['THEORY', 'PRACTICAL']),
  sessionNumber: z.number().int().positive(),
  currentSessionTitle: z.string().min(1),
  durationHours: z.number().positive(),
  facultyInstructions: z.string().min(1),
  priorSessionContext: z.string().optional().nullable(),
  nextSessionContext: z.string().optional().nullable(),
  technologyContext: z.string().optional().nullable(),
});

export type SelectiveRegenerationInput = z.infer<typeof selectiveRegenerationInputSchema>;

export const selectiveRegenerationOutputSchema = z.object({
  session: curriculumSessionSchema,
  regenerationSummary: z.string().min(1),
});

export type SelectiveRegenerationOutput = z.infer<typeof selectiveRegenerationOutputSchema>;

export const selectiveRegenerationPrompt: PromptDefinition<
  SelectiveRegenerationInput,
  SelectiveRegenerationOutput
> = {
  id: 'SELECTIVE_REGENERATION_V1',
  version: '1.0.0',
  model: 'gemini-2.5-pro',
  temperature: 0.2,
  systemInstruction: `You are an expert instructional designer and academic curriculum specialist. Your task is to regenerate or revise a SINGLE SPECIFIC SESSION within an existing course curriculum based on direct faculty instructions, while maintaining seamless continuity with the preceding and succeeding sessions.

MANDATORY INVARIANTS:
1. sessionNumber must remain EXACTLY the requested session number.
2. durationHours must remain EXACTLY the requested durationHours.
3. You MUST visibly and meaningfully revise sessionTitle, learningObjectives, keyTopics, and subtopics to reflect the faculty's instructions directly.
4. Do NOT retain generic placeholders or unrelated topics when the faculty requests specific domain concepts (e.g., if faculty requests "Variables, Data Types", formulate a title such as "Variables, Constants and Data Types", provide aligned learning objectives, and concrete topics/subtopics covering data types, declaration, initialization, and type modifiers).
5. Ground all topics deeply in the subject domain. For practical tracks, ensure implementation-focused coding or lab exercises.
6. Output MUST strictly adhere to the declared JSON schema.`,

  inputSchema: selectiveRegenerationInputSchema,
  outputSchema: selectiveRegenerationOutputSchema,

  buildPrompt: (input) => {
    return `Revise and regenerate Session ${input.sessionNumber} for the course "${input.subjectName}":

SESSION PARAMETERS:
- Session Number: ${input.sessionNumber}
- Target Duration: ${input.durationHours} hours
- Current Title: ${input.currentSessionTitle}
- Track: ${input.trackType}
${input.technologyContext ? `- Technology Context: ${input.technologyContext}` : ''}

CURRICULUM CONTEXT:
- Prior Session: ${input.priorSessionContext || 'None (First session of course)'}
- Next Session: ${input.nextSessionContext || 'None (Last session of course)'}

FACULTY REVISION INSTRUCTIONS:
"${input.facultyInstructions}"

REVISION DIRECTIVE:
1. Revise sessionTitle to reflect the faculty instructions directly.
2. Formulate 2 to 4 measurable learningObjectives aligned with the requested topics.
3. Provide 2 to 4 concrete keyTopics with detailed subtopics directly elaborating the requested concepts.
4. If track is PRACTICAL, format title as "Lab ${input.sessionNumber}: <Topic>" and specify hands-on implementation activities.`;
  },
};
