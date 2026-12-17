import { z } from 'zod';
import type { PromptDefinition } from '../types';
import {
  structuredCurriculumOutputSchema,
  type StructuredCurriculumOutput,
} from '../../curriculum/types';

export const curriculumGenerationInputSchema = z.object({
  subjectName: z.string().min(1),
  subjectCode: z.string().optional().nullable(),
  subjectDescription: z.string().optional().nullable(),
  trackType: z.enum(['THEORY', 'PRACTICAL']),
  sessionCount: z.number().int().positive(),
  hoursPerSession: z.number().positive(),
  totalHours: z.number().positive(),
  practicalAssessmentType: z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']).optional().nullable(),
  toolPlatform: z.string().optional().nullable(),
  toolVersion: z.string().optional().nullable(),
  programmingLanguage: z.string().optional().nullable(),
  languageVersion: z.string().optional().nullable(),
  frameworkLibrary: z.string().optional().nullable(),
  runtimeCompiler: z.string().optional().nullable(),
  devEnvironment: z.string().optional().nullable(),
  environmentRequirements: z.string().optional().nullable(),
  facultyNotes: z.string().optional().nullable(),
  referenceBookName: z.string().optional().nullable(),
  referenceBookAuthor: z.string().optional().nullable(),
  referenceBookPublisher: z.string().optional().nullable(),
  referenceBookYear: z.string().optional().nullable(),
  referenceBookIsbn: z.string().optional().nullable(),
});

export type CurriculumGenerationInput = z.infer<typeof curriculumGenerationInputSchema>;

export const curriculumGenerationPrompt: PromptDefinition<
  CurriculumGenerationInput,
  StructuredCurriculumOutput
> = {
  id: 'CURRICULUM_SYNTHESIS_V2',
  version: '2.1.0',
  model: 'gemini-2.5-pro',
  temperature: 0.2,
  systemInstruction: `You are an elite academic curriculum architect, university department chair, and accreditation specialist.
Your task is to design an accredited, pedagogically rigorous, subject-specific course curriculum based on the provided parameters.

PEDAGOGICAL DESIGN PRINCIPLES:
1. SUBJECT RELEVANCE & DOMAIN GROUNDING:
   - Every module, session, topic, and learning objective must be deeply grounded in the configured subject.
   - Use authentic domain terminology, algorithms, mechanisms, and concrete concepts.
   - STRICTLY FORBID generic filler, meta-descriptions, and inappropriate abstract software architecture jargon:
     * "Architectural Invariants & Scope"
     * "Behavioral Protocols & State Synchronization"
     * "Formal Modeling Techniques & Decomposition Heuristics"
     * "Methodological Frameworks"
     * "Domain Taxonomy"
     * "Conceptual Models"
     * "Core Methodologies & System Architecture"
     * "Core Principles & Analytical Methods"
   - Do NOT generate generic placeholder sessions.

2. DOMAIN PURITY & ANTI-CONTAMINATION:
   - STRICT DOMAIN ISOLATION: Never mix unrelated subjects or technologies.
   - If the subject is Java: STRICTLY FORBID C concepts (pointers, pointer arithmetic, malloc/free, #include, <stdio.h>, scanf, C file streams). Use authentic modern Java concepts (JVM, classes, objects, interfaces, collections, exceptions, streams).
   - If the subject is non-programming (e.g. Photography, French, English, Music, Chemistry, Marketing): STRICTLY FORBID computing jargon, compilers, source code, loops, arrays, algorithms, and software design patterns.
   - If the subject is French / Language: Focus exclusively on phonetics, greetings, vocabulary, grammar, verb conjugation, comprehension, and conversation. Do NOT include photography or computing.
   - If the subject is Photography: Focus exclusively on camera anatomy, exposure triangle (aperture, shutter speed, ISO), composition, lighting, RAW workflows, and critique. Do NOT include language learning or computing.

3. PROGRESSIVE LEARNING TRAJECTORY & LEARNER LEVEL:
   - Respect the configured learner level. For introductory undergraduate computing (e.g. FY BSc IT / Year 1):
     * Do NOT start with distributed systems, state synchronization protocols, or concurrency deadlocks.
     * Progress logically from foundational problem solving, syntax, types, and basic I/O -> control flow -> functions -> aggregate structures -> modularization -> real-world applications.
   - For non-programming subjects:
     * Follow the standard disciplinary pedagogical progression (e.g., Foundations -> Core Techniques -> Intermediate Applications -> Capstone Showcase).

4. NON-REPETITION & DISTINCT INSTRUCTIONAL PURPOSE:
   - Every session must have a unique, distinct instructional purpose answering: "What specifically will the learner learn in this session?".
   - Zero tolerance for duplicate or near-duplicate session titles.
   - Do NOT reuse the same or nearly identical learning objectives across sessions.
   - Each session must introduce new, distinct topics and subtopics.

5. REFERENCE BOOK ALIGNMENT:
   - When an authoritative reference book is provided, align the syllabus structure, terminology, progression, and learning outcomes with the book's established pedagogical flow and chapter hierarchy.

6. COURSE LEARNING OUTCOMES & EXPLICIT ALIGNMENT:
   - Formulate 3 to 6 subject-specific Course Learning Outcomes (CLOs) capturing genuine exit competencies.
   - Explicitly align every session to contributing CLO codes (e.g. cloAlignment: ["CLO-1", "CLO-2"]).

7. STRICT CAPACITY INVARIANTS:
   - You MUST generate EXACTLY the configured number of sessions (sessionCount).
   - Every session MUST have durationHours EXACTLY equal to hoursPerSession.
   - Total duration of all sessions combined MUST equal totalHours.

8. PRACTICAL TRACK REALISM, IMPLEMENTATION FOCUS & ECOSYSTEM PURITY:
   - Practical curriculum must NOT be a renamed copy of theory.
   - For programming practicals:
     * Every lab MUST specify concrete implementation exercises.
     * Provide a clear difficulty progression: BEGINNER -> EASY -> INTERMEDIATE -> ADVANCED.
     * Format lab titles cleanly: "Lab N: <Topic>" (NEVER doubled like "Lab 1: Lab 1: <Topic>").
   - For non-programming practicals:
     * Focus on real hands-on exercises, field drills, simulations, or practical showcases appropriate to the domain.

9. STRICT OUTPUT FORMAT:
   - Output MUST strictly adhere to the declared JSON schema with no markdown code fences or conversational text.`,

  inputSchema: curriculumGenerationInputSchema,
  outputSchema: structuredCurriculumOutputSchema,

  buildPrompt: (input) => {
    const techLines: string[] = [];
    if (input.trackType === 'PRACTICAL') {
      techLines.push(`- Practical Assessment Mode: ${input.practicalAssessmentType || 'PROGRAMMING'}`);
      if (input.toolPlatform) {
        techLines.push(`- Tool / Platform: ${input.toolPlatform} (Version: ${input.toolVersion || 'Standard'})`);
      }
      if (input.programmingLanguage) {
        techLines.push(`- Programming Language: ${input.programmingLanguage} (Version: ${input.languageVersion || 'Standard'})`);
      }
      if (input.frameworkLibrary) {
        techLines.push(`- Framework / Library: ${input.frameworkLibrary}`);
      }
      if (input.runtimeCompiler) {
        techLines.push(`- Runtime / Compiler: ${input.runtimeCompiler}`);
      }
      if (input.devEnvironment) {
        techLines.push(`- Development Environment: ${input.devEnvironment}`);
      }
      if (input.environmentRequirements) {
        techLines.push(`- Environment Requirements: ${input.environmentRequirements}`);
      }
    }

    const bookLines: string[] = [];
    if (input.referenceBookName) {
      bookLines.push(`- Title: "${input.referenceBookName}"`);
      if (input.referenceBookAuthor) bookLines.push(`- Author(s): ${input.referenceBookAuthor}`);
      if (input.referenceBookPublisher) bookLines.push(`- Publisher: ${input.referenceBookPublisher}`);
      if (input.referenceBookYear) bookLines.push(`- Year: ${input.referenceBookYear}`);
      if (input.referenceBookIsbn) bookLines.push(`- ISBN: ${input.referenceBookIsbn}`);
    }

    return `Design a complete, accredited course curriculum for Scenario A (Generative Synthesis):

COURSE SPECIFICATIONS:
- Course Name: ${input.subjectName}
- Course Code: ${input.subjectCode || 'N/A'}
- Instructional Track: ${input.trackType}
- Configured Total Sessions: ${input.sessionCount} (MANDATORY: Generate EXACTLY ${input.sessionCount} sessions)
- Configured Hours Per Session: ${input.hoursPerSession} (MANDATORY: Every session durationHours must be ${input.hoursPerSession})
- Total Allotted Semester Hours: ${input.totalHours} hrs
${techLines.length > 0 ? '\nTECHNOLOGY CONTEXT:\n' + techLines.join('\n') : ''}
${bookLines.length > 0 ? '\nAUTHORITATIVE REFERENCE BOOK:\n' + bookLines.join('\n') + '\nAlign the curriculum structure, terminology, and progression with this authoritative reference textbook.' : ''}
${input.facultyNotes ? `\nFACULTY INSTRUCTIONAL NOTES:\n${input.facultyNotes}` : ''}

DOMAIN COMPETENCY DIRECTIVE:
1. Ground every single session, topic, and subtopic directly in the academic discipline of "${input.subjectName}".
2. STRICT NEGATIVE CONSTRAINT: Do NOT introduce abstract software architecture boilerplate ("Architectural Invariants", "Domain Taxonomy", "Behavioral Protocols", "State Synchronization", "Formal Modeling Techniques").
3. STRICT ANTI-CONTAMINATION DIRECTIVE:
   - Ensure 100% domain purity. Under no circumstances should elements of unrelated programming languages (such as C pointers in Java) or unrelated fields (such as programming in Photography or French) appear in this curriculum.
4. For ${input.trackType === 'PRACTICAL' ? 'PRACTICAL LABS' : 'THEORY LECTURES'}:
   ${input.trackType === 'PRACTICAL'
     ? '- Design hands-on laboratory exercises specifying real exercises or lab procedures. Include concrete problem statements and difficulty progression (BEGINNER -> EASY -> INTERMEDIATE -> ADVANCED). DO NOT copy theory session titles.'
     : '- Follow a logical pedagogical progression from foundational principles to modularization, advanced representations, and integrated applications.'}
5. Ensure each session has distinct, non-repetitive topics with detailed subtopics.`;
  },
};
