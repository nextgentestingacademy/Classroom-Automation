import { z } from 'zod';
import type { PromptDefinition } from '../types';
import {
  sessionQualityValidationSchema,
  type SessionQualityValidationOutput,
} from '../../session-content/types';

export const sessionContentQualityInputSchema = z.object({
  subjectName: z.string().min(1),
  sessionType: z.enum(['THEORY', 'PRACTICAL']),
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  durationHours: z.number().positive(),
  approvedTopics: z.array(z.string()).min(1),
  approvedLearningObjectives: z.array(z.string()).min(1),
  contentSummary: z.string().min(20),
});

export type SessionContentQualityInput = z.infer<typeof sessionContentQualityInputSchema>;

export const sessionContentQualityPrompt: PromptDefinition<
  SessionContentQualityInput,
  SessionQualityValidationOutput
> = {
  id: 'SESSION_CONTENT_QUALITY_V1',
  version: '1.0.0',
  model: 'gemini-2.5-flash',
  temperature: 0.1,
  systemInstruction: `You are an academic quality assurance auditor and instructional design reviewer.
Your responsibility is to critically evaluate generated session presenter content against the approved curriculum specifications.

EVALUATION CRITERIA:
1. TOPIC COVERAGE: Did the content cover ALL approved topics? Are any core topics omitted or glossed over?
2. LEARNING OUTCOME COVERAGE: Do the activities/sections directly fulfill the approved learning objectives?
3. PEDAGOGICAL SEQUENCE: Is the concept progression logical (foundations before advanced concepts)?
4. EXPLANATION CLARITY & DEPTH: Are explanations clear, conversational, and sufficiently detailed?
5. PACING & REALISM: Is the estimated time realistic for human speech and student comprehension?
6. EXAMPLES & INTERACTION: Are there concrete examples, analogies, and active student check-in prompts?
7. PRACTICAL CODE / TOOL QUALITY (if applicable): Is demonstration code complete, idiomatic, and directly aligned with the stated objectives?

SEVERITY CLASSIFICATION:
- 'INFO': Minor stylistic improvement or optional supplementary suggestion.
- 'WARNING': Notable pedagogical caution (e.g. dense conceptual block without enough pauses, or tight timing).
- 'ERROR': Critical failure that prevents publication (e.g. core approved topic missing, incorrect code/explanation, unrealistic timing violating constraints).

SCORING:
Assign a qualityScore from 0 to 100. A score >= 85 with 0 ERROR findings is considered ready for classroom presentation.`,

  inputSchema: sessionContentQualityInputSchema,
  outputSchema: sessionQualityValidationSchema,

  buildPrompt: (input) => {
    return `Evaluate the pedagogical quality of the following generated ${input.sessionType.toLowerCase()} session materials:

Subject: ${input.subjectName}
Session ${input.sessionNumber}: ${input.sessionTitle} (${input.durationHours} Hours)

Approved Topics Required:
${input.approvedTopics.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}

Approved Learning Objectives Required:
${input.approvedLearningObjectives.map((lo, i) => `  ${i + 1}. ${lo}`).join('\n')}

Generated Session Content Outline:
<GENERATED_CONTENT_OUTLINE>
${input.contentSummary}
</GENERATED_CONTENT_OUTLINE>

Perform your audit. Return valid JSON adhering to the schema.`;
  },
};
