import { z } from 'zod';
import type { PromptDefinition } from '../types';
import {
  notesQualityOutputSchema,
  type NotesQualityOutput,
} from '../../participant-notes/types';

export const notesQualityInputSchema = z.object({
  subjectName: z.string().min(1),
  sessionNumber: z.number().int().positive(),
  sessionTitle: z.string().min(1),
  sessionType: z.enum(['THEORY', 'PRACTICAL']),
  notesSummary: z.string().min(1),
  sourceTopics: z.array(z.string()).min(1),
});

export type NotesQualityInput = z.input<typeof notesQualityInputSchema>;

export const participantNotesQualityPrompt: PromptDefinition<
  NotesQualityInput,
  NotesQualityOutput
> = {
  id: 'PARTICIPANT_NOTES_QUALITY_V1',
  version: '1.0.0',
  model: 'gemini-2.5-flash',
  temperature: 0.1,
  systemInstruction: `You are an academic quality auditor and instructional material evaluator.
Your task is to audit newly compiled participant study notes for technical accuracy, pedagogical completeness, learner readability, and strict absence of faculty-facing presentation markers.

QUALITY AUDIT CRITERIA:
1. FACULTY MARKER DETECTION (SEVERITY: ERROR):
   - Participant notes must NOT contain presentation cues such as [BOARD_WORK], [ASK_STUDENTS], [EXPECTED_ANSWER], [MISCONCEPTION], or "FACULTY NOTE:".
   - If any such marker is found, flag as ERROR.

2. FIDELITY & INVENTED TOPICS (SEVERITY: ERROR / WARNING):
   - The notes must cover the topics taught in the session.
   - If completely foreign topics are hallucinated or introduced, flag as ERROR.
   - If minor peripheral context is added that enhances understanding, flag as INFO.

3. TECHNICAL RIGOR & EXPLANATORY DEPTH (SEVERITY: WARNING / ERROR):
   - Definitions must be clear and technically sound.
   - Practical commands/code must be complete and free of placeholder markers like "TODO", "FIXME", or "insert code here".
   - Code with placeholders must be flagged as ERROR.

4. REVISION VALUE (SEVERITY: INFO / WARNING):
   - Notes should provide high value for exam preparation and post-class revision.
   - Flag weak recaps or sparse takeaways as WARNING or INFO.

FINDING CLASSIFICATION:
- INFO: Minor formatting or stylistic recommendations.
- WARNING: Pedagogical suggestions or slight omissions that do not invalidate the notes.
- ERROR: Severe violations (faculty cues present, placeholders, hallucinated topics, broken code) that MUST block publication.`,

  inputSchema: notesQualityInputSchema,
  outputSchema: notesQualityOutputSchema,

  buildPrompt: (input) => {
    return `Evaluate the quality of the following participant study notes:

Subject: ${input.subjectName}
Session ${input.sessionNumber}: ${input.sessionTitle} (${input.sessionType})

Source Curriculum Topics:
${input.sourceTopics.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}

Notes Content to Audit:
<NOTES_CONTENT>
${input.notesSummary}
</NOTES_CONTENT>

Audit against the criteria and return valid structured JSON with qualityScore (0-100) and an array of findings with severity, category, and message.`;
  },
};
