import { z } from 'zod';
import type { PromptDefinition } from '../types';
import {
  sectionRegenerationSchema,
  type SectionRegenerationOutput,
} from '../../session-content/types';

export const selectiveSectionRegenInputSchema = z.object({
  subjectName: z.string().min(1),
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  sectionNumber: z.number().int().positive(),
  sectionTitle: z.string().min(1),
  sectionType: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  previousSectionTitle: z.string().optional().nullable(),
  nextSectionTitle: z.string().optional().nullable(),
  facultyInstructions: z.string().optional().nullable(),
});

export type SelectiveSectionRegenInput = z.infer<typeof selectiveSectionRegenInputSchema>;

export const selectiveSectionRegenPrompt: PromptDefinition<
  SelectiveSectionRegenInput,
  SectionRegenerationOutput
> = {
  id: 'SELECTIVE_SECTION_REGEN_V1',
  version: '1.0.0',
  model: 'gemini-2.5-pro',
  temperature: 0.3,
  systemInstruction: `You are an expert instructional designer and lecture coach.
Your task is to regenerate a single specific section of a theory presenter script based on faculty feedback, while strictly maintaining seamless flow with surrounding sections and adhering to the exact allocated minutes.

RULES:
1. PRESERVE SECTION DURATION:
   - The regenerated section's estimatedMinutes MUST exactly equal the requested estimatedMinutes.
2. VERBATIM SCRIPT:
   - Provide a complete, spoken, word-for-word lecture narration. No lazy bullet points or meta-instructions.
3. ADJACENT CONTEXT:
   - Ensure a natural verbal transition from the previous section and toward the next section.
4. INCORPORATE FACULTY INSTRUCTIONS:
   - If faculty specified custom instructions or revisions, prioritize those changes.
5. EMBEDDED CUES:
   - Include instructorPrompts, expectedResponses, misconceptions, and boardWork.`,

  inputSchema: selectiveSectionRegenInputSchema,
  outputSchema: sectionRegenerationSchema,

  buildPrompt: (input) => {
    return `Regenerate Section ${input.sectionNumber} for:

Subject: ${input.subjectName}
Session ${input.sessionNumber}: ${input.sessionTitle}
Target Section: Section ${input.sectionNumber} — ${input.sectionTitle} (${input.sectionType})
Allocated Time: ${input.estimatedMinutes} Minutes

Surrounding Context:
- Previous Section: ${input.previousSectionTitle || 'Session Opening'}
- Next Section: ${input.nextSectionTitle || 'Session Closing'}

${input.facultyInstructions ? `Faculty Instructions:\n${input.facultyInstructions}\n` : ''}

Generate a fresh, word-for-word spoken presenter script adhering to the schema.`;
  },
};
