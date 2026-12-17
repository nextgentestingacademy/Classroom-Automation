# Phase 4A Remediation 5: Root-Cause Investigation & Analysis

## Universal Subject-Aware Curriculum Engine Failure Analysis

**Author**: Antigravity Quality & Architecture Core  
**Target Milestone**: Phase 4A Final Remediation (P0 Quality Gate)  
**Date**: September 15, 2026  

---

## 1. Executive Summary & Problem Statement

During manual Product Owner and Faculty acceptance testing, the following behavior was observed:
- **C Programming**: Substantially improved, producing domain-authentic procedural C topics (Variables, Operators, Control Flow, Functions, Arrays, Pointers, Memory Layout).
- **French for Beginners**: The system reverted entirely to abstract, generic academic concepts:
  - *Foundations & Core Principles*{}
  - *Definitions and Scope*{}
  - *Theoretical Frameworks*{}J  - *Operating Models*{}
  - *Foundational Concepts*{}
  - *Domain Terminology*{}
  - *Component Classification*{}
  - *Interaction Workflows*{}
  - *Process Models*{}J  - *Baseline Standards*{}

This failure definitively proved that the curriculum engine was **not universal**. It relied on domain-specific hardcoded branches for computing courses while routing all non-computing and unfamiliar subjects into an enterprise software engineering fallback filled with abstract academic jargon.

---

## 2. End-to-End Generation Pipeline Trace

The current production curriculum generation pipeline proceeds as follows:

```
Subject Wizard (Faculty UI)
       q
       v
--------------------------------------
Subject Configuration Record (DB / Dev Store)
       q
       t'
generateCurriculumAction (src/lib/actions/curriculum.ts)
       q
       t--> Evaluates GEMINI_API_KEY & isMockKey
       |     |- If isMockKey & isDevMode --------> generateMockCurriculumTree (demo-store.ts)
       |     ´- If live key -------------------> aiClient.executePrompt(curriculumGenerationPrompt)
       |                                         | (On AI Timeout/Error in Dev)
       |                                          v
       |                                         Fallback to generateMockCurriculumTree
       v
generateMockCurriculumTree (src/lib/dev/demo-store.ts)
       q
       t
analyzeSubjectDomain (src/lib/curriculum/domain-analyzer.ts)
       q
       t- Domain Classification via Keyword Matching
       t- Pedagogical Progression Builder
       ´- Theory Module Blueprint Builder
               q
               t
       switch (domainCategory) ---> default: branch (LINES 1322-1358)
                                      |
                                      v
               GENERIC ENTERPRISE ARCHITECTURE FILLER INJECTED
```

---

## 3. Detailed Investigation of the 11 Required Points

### Point 1: Current Architecture
The application uses Next.js 15 Server Actions (`generateCurriculumAction`) that orchestrate either Google Gemini API (`aiClient.executePrompt`) or the local development mock store (`generateMockCurriculumTree`). Both pathways rely on domain classification and validation schemas to structure modules, sessions, topics, and subtopics.

### Point 2: Actual Generation Path
When "French for Beginners" is submitted:
0. `generateCurriculumAction` detects that `GEMINI_API_KEY` is not present (or in mock dev mode) and invokes `generateMockCurriculumTree`.
1. `generateMockCurriculumTree` calls `analyzeSubjectDomain({subjectName: 'French for Beginners'})`.
2. `analyzeSubjectDomain` classifies the subject by scanning for programming/computing keywords.
3. Because "French" matches zero computing keywords, it defaults to: `domainCategory = 'GENERAL_COMPUTING'`.
4. In `buildTheoryModuleBlueprints`, the `switch (domainCategory)` statement has cases only for `COMPUTING_FUNDAMENTALS`, `DATA_STRUCTURES_ALGORITHMS`, `SOFTWARE_ENGINEERING_TESTING`, and `SYSTEMS_NETWORKING`.
5. `GENERAL_COMPUTING` falls through to the `default:` case.
6. The `default:` case generates hardcoded strings containing *Foundations & Core Principles*{}, *Definitions and Scope*{}, *Operating Models*{}, and *Process Models*{}.

### Point 3: Exact Source of Generic Concepts
The exact source of the generic concepts is in **src/lib/curriculum/domain-analyzer.ts**, specifically:
- Lines 1326-1355: Module 1 is titled `Foundations & Core Principles of ${courseTitle}`, Session 1 is `Introduction to ${courseTitle}: Definitions and Scope`, Session 2 is `Theoretical Frameworks and Operating Models in ${courseTitle}`, Topic subtopics include `Component Classification`, `Interaction Workflows`, `Process Models`, and `Baseline Standards`.
- Lines 590-650: `buildProgressionStages` `default:` case similarly injects `Core Mechanics & Methods`, `Applied Workflows`, and `SystemSynthesis`.

### Point 4: Why C Now Works
C Programming succeeded in Remediation 4 because `domain-analyzer.ts` contained an explicit keyword check: `
\busing c\b|\bin c\b|-c programming\b|\ansi c\b/i.test(lowerName) -> programmingLanguage = 'C'`.
This routed C directly into `case 'PROGRAMMING_FUNDAMENTALS'`, which had dedicated session blueprints covering authentic procedural C topics (variables, control flow, functions, arrays, pointers, memory, file I/O).

### Point 5: Why French Fails
"French for Beginners" is a human language acquisition subject. The system had *no domain model* for language learning, arts, music, humanities, business, or general education. It treated anything outside computing as a generic computer systems course.

### Point 6: Why Previous Validation Missed the French Failure
The automated test suite in Remediation 4 only executed browser checks against three computing courses:
1. *Art Of Programming using C*
2. *Data Structures & Algorithms using Java*
3. *Computer Networks*
Because all three test cases matched computing domains, the `default:` fallback branch was never exercised during the Remediation 4 acceptance test.

### Point 7: Whether Gemini Is Actually Invoked
In local development environments without an active Google Gemini API key, Gemini is *
never invoked**. The application silently diverts to `generateMockCurriculumTree`. Even when an API key is present, if a network error or timeout occurs in dev mode, the action silently catches the exception and falls back to `generateMockCurriculumTree`.

### Point 8: What Happens When Gemini Is Unavailable
Currently, when Gemini is unavailable, the system produces mock content without notifying the faculty member. The user is led to believe the generated curriculum was created by an AI engine. Per Product Principle 19:
> *If Gemini is unavailable: DO NOT silently generate a generic production curriculum. Instead: Show "AI curriculum generation is currently unavailable." Provide an appropriate retry/configuration state. Do not represent a deterministic demo fixture as AI-generated content.*

### Point 9: What Happens When Subject Domain Is Unknown
When an unknown subject (e.g., "Digital Photography", "French for Beginners", "Indian Classical Music") is entered:
0. It is classified as `GENERAL_COMPUTING`.
1. It receives enterprise software architecture modules and sessions.
2. No attempt is made to infer the domain category (e.g., Language, Arts, Humanities, Science, Business) or learner level.

### Point 10: What Happens When No Fixture Exists
When no fixture exists and AI is offline, the system falls back to the defective `default:` branch of `domain-analyzer.ts`.

---

## 4. Recommended Architectural Correction

To achieve true universal subject awareness without hardcoding subject templates:

1. **Universal Subject Understanding Engine (src/lib/curriculum/subject-understanding.ts)**:
   - Classify across universal subject types:
     - `PROGRAMMING`
     - `LANGUAGE_LEARNING`
     - `SOFTWARE_TESTING`
     - `DATABASE`
     - `NETWORKING`
     - `MATHEMATICS`
     - `SCIENCE`
     - `MANAGEMENT`
     - `COMMERCE`
     - `ARTS`
     - `MUSIC`
     - `DESIGN`
     - `COMMUNICATION`
     - `PROFESSIONAL_SKILLS`
     - `PRACTICAL_TRAINING`
     - `OTHER`
   - Dynamically infer learner level (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`).
   - Dynamically determine **Subject Purpose** (what the learner should DO upon completion).
   - Dynamically construct a **Competency Blueprint** (foundational, intermediate, advanced competencies).
   - Dynamically derive a **Natural Pedagogical Progression** tailored to the domain (e.g. Language: Pronunciation --> Vocabulary --> Basic Grammar --> Sentence Structure --> Everyday Conversation --> Reading/Writing --> Immersion; Photography: Exposure Triangle --> Optics/Lenses --> Composition --> Lighting --> Post-Processing --> Portfolio).

... 
2. **Complete Removal of Generic Architecture Boilerplate**:
   - Eradicate the hardcoded phrases ("Foundations & Core Principles", "Definitions and Scope", "Operating Models", "Component Classification", "Interaction Workflows", "Process Models", "Baseline Standards") from all fallback and mock generation logic.
   - Fallbacks must use the universal competency engine to synthesize domain-authentic, learner-appropriate sessions.

3. **Truthful AI Availability & Source Tracking**:
   - If Gemini is configured: execute real AI generation.
   - If Gemini is unavailable or not configured in production: return `AI_UNAVAILABLE` with clear actionable faculty messaging, rather than masquerading mock data as AI generation.
   - Explicitly tag curriculum metadata with `generationSource`: `AI_GENERATED`, `DETERMINISTIC_TEST_FIXTURE`, or `AI_UNAVAILABLE`.

4. **Navigation & UI Fixes**:
   - Fix `/faculty` (Overview), `/faculty/subjects` (Subject Manager), and create `/faculty/curriculum` (Curriculum & Sessions Workspace).
   - Fix "Allocated Duration: 1 Hours (60 Mins)" text contrast in `SessionEditModal`.
   - Maintain accessible delete confirmation modals for objectives, topics, and subtopics.
