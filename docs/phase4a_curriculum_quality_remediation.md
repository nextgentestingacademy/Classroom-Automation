# Phase 4A Curriculum Quality Remediation — Subject Relevance, Progression & Readability

## 1. Executive Summary

During manual browser verification of Phase 4A in the local demo environment (localhost:3001), curriculum generation was verified to satisfy deterministic structural constraints (session count, total duration, sequential ordering). However, the generated academic curriculum exhibited significant qualitative defects:
- Academic content was generic, repetitive, and ungrounded in the target subject domain.
- Titles such as *"Core Methodologies & System Architecture"* and *"Core Principles & Analytical Methods for [Subject]"* repeated across multiple sessions and modules.
- Learning objectives and topic descriptions were duplicated verbatim or near-identically across sessions.
- In offline/mock development environments without a live `GEMINI_API_KEY`, the curriculum validation card rendered a misleading `[COHERENCE] WARNING` claiming a quality check failure rather than informing the user that AI-based quality validation was skipped.
- Validation cards had poor text contrast and subtle visual cues that impaired accessibility and visual hierarchy.

This remediation addresses all qualitative defects without expanding scope into Phase 4B or weakening existing deterministic, security, capacity, and tenant invariants.

---

## 2. Root Cause Analysis

### 2.1 Prompt Lack of Structured Pedagogical Constraints
The original AI prompt library (`CURRICULUM_SYNTHESIS_V1`, `CURRICULUM_TRANSFORMATION_V1`, `CURRICULUM_NORMALIZATION_V1`, `CURRICULUM_QUALITY_CHECK_V1`) provided structural output rules (JSON schema, session counts) but lacked:
- Explicit multi-stage pedagogical synthesis (domain grounding -> module competency mapping -> unit breakdown -> distinct session allocation -> learning outcome progression).
- Explicit anti-repetition rules prohibiting recycled titles, generic umbrella titles, and boilerplate topic lists.
- Clear Bloom's taxonomy distribution guidelines requiring progression from foundational knowledge (Remember/Understand) to application, analysis, and synthesis.

### 2.2 Local Mock Generator Defaulted to Formulaic Repetitive Templates
In `src/lib/dev/demo-store.ts`, `generateMockCurriculumTree()` previously synthesized sessions using static string interpolation:
```typescript
title: `Session ${s}: Core Principles & Analytical Methods for ${courseTitle}`
```
For any multi-session course, every single session inherited this formulaic title and reused generic topics (*"System architecture and foundational principles"*, *"Methodological frameworks"*), resulting in 100% repetitive mock content during local browser evaluations.

### 2.3 Conflation of AI Review Availability with Coherence Failure
In `src/lib/curriculum/quality-validator.ts`, when the Gemini API key was absent or offline, the fallback emitted:
```typescript
{
  category: 'COHERENCE',
  severity: 'WARNING',
  message: 'AI Quality Validation check was temporarily unavailable. Deterministic validation remains authoritative.'
}
```
Because the category was marked `COHERENCE` and severity `WARNING`, the UI presented this environment state as an academic coherence defect in the curriculum.

### 2.4 Structural vs. Pedagogical Validation Conflation
Deterministic validation previously checked only arithmetic constraints (session counts, hours). It lacked algorithmic detectors for duplicate titles, near-duplicate phrasing (Levenshtein/Jaccard token similarity), repeated learning objectives, generic filler terms, and backward prerequisite references.

---

## 3. Architecture & Generation Strategy Changes

### 3.1 Two-Stage Pedagogical Generation Workflow
The curriculum synthesis flow now enforces a two-stage pedagogical concept before session synthesis:
1. **Competency Mapping**: Identifies the subject domain's core capability areas (e.g., for STQA: Fundamentals -> Test Design Methodologies -> Automation & Testing Frameworks -> Non-Functional & DevOps QA).
2. **Pedagogical Progression**: Sessions within modules follow an intentional trajectory (Concept Foundation -> Concrete Methodologies -> Hands-on Application -> Analysis/Optimization -> Industry Integration).
3. **Session Distinctness**: Every session must answer *"What specific capability or concept does the learner acquire in this session that they did not have before?"*.

### 3.2 Subject-Aware Local Mock Engine
`src/lib/dev/demo-store.ts` now houses rich, progressive, domain-grounded templates for:
- **Software Testing & Quality Assurance (STQA)**:
  - *Module 1: Testing Fundamentals & Defect Lifecycle* (Foundations, Verification vs. Validation, Levels of Testing, Defect Lifecycle).
  - *Module 2: Black-Box & White-Box Test Design Methodologies* (Equivalence Partitioning, Boundary Value Analysis, Decision Tables, Control Flow & Cyclomatic Complexity).
  - *Module 3: Integration, Regression & Automation Frameworks* (Integration Strategies, Test Doubles, Test Automation Architecture, Scripting & Assertion Frameworks).
  - *Module 4: Non-Functional Testing, Security & DevOps QA* (Performance & Load Testing, Security Vulnerability Basics, CI/CD Quality Gates & Release Sign-Off).
  - *Practical Labs (10 sessions ? 2.0h)*: Jest/Vitest unit test suites, parameterized tests, Playwright UI automation, Mockito test doubles, API integration testing, Postman test scripts, performance profiling (k6), and GitHub Actions CI pipelines.
- **Database Management Systems (DBMS)**: Relational model, relational algebra, SQL DDL/DML, normalization (1NF?BCNF), transaction concurrency (ACID, 2PL), indexing (B+ trees), and query optimization.
- **Python Programming & Cloud Automation**: Python idioms, OOP, decorators/generators, async I/O, REST APIs, cloud SDKs, infrastructure automation, and containerized deployment.
- **Dynamic Domain Synthesis**: For arbitrary course titles, dynamically synthesizes distinct modules, progressively increasing Bloom cognitive levels, and specialized session titles without generic filler.

---

## 4. Validation Enhancements

### 4.1 Enhanced Deterministic Pedagogical Rules
`src/lib/curriculum/deterministic-validator.ts` separates structural integrity from pedagogical quality findings:
- **Duplicate & Near-Duplicate Session Title Detection**:
  - Exact duplicates are flagged as severe pedagogical errors (`severity: 'ERROR'`).
  - Near-duplicates are detected via Jaccard token similarity (threshold > 0.8) and flagged as warnings (`severity: 'WARNING'`).
- **Learning Objective Overlap**: Counts identical learning objectives across sessions; flags warnings if shared across 2 sessions and errors if repeated across 3+ sessions.
- **Generic Boilerplate Pattern Matching**: Uses regex patterns targeting generic academic filler (*"Core Methodologies"*, *"Core Principles & Analytical Methods"*, *"Apply systematic methods to solve domain problems"*) and flags them for faculty remediation.
- **Prerequisite Chronology**: Verifies that prerequisite session references point strictly to earlier chronological session numbers.
- **CLO Alignment Check**: Verifies that every session maps to at least one valid Course Learning Outcome and that all defined CLOs are addressed.
- **Cognitive Level Diversity**: Evaluates Bloom cognitive verb distribution (REMEMBER, UNDERSTAND, APPLY, ANALYZE, EVALUATE, CREATE) and flags curricula stuck exclusively in low-level recall.

### 4.2 Decoupled Structural vs. Pedagogical Evaluation
`evaluateApprovalReadiness()` in `src/lib/curriculum/quality-validator.ts`:
- Blocks approval if deterministic structural errors exist (`valid === false`).
- Blocks approval if pedagogical findings contain any `severity === 'ERROR'`.
- Allows faculty approval when only informational notes or minor warnings exist, giving instructors professional discretion while enforcing hard quality boundaries.

---

## 5. UI Contrast, Accessibility & Informational State

### 5.1 Clear Informational Banner for Skipped/Offline AI Review
When AI review is unavailable (e.g., in local dev mode without an API key), `src/components/curriculum/curriculum-validation-card.tsx` displays a dedicated informational card:
- **Header**: *"AI Quality Review ? Not Available"*
- **Badge**: Neutral informational slate badge (`INFO`), replacing the alarming yellow `[COHERENCE] WARNING`.
- **Message**: *"AI-based pedagogical quality validation was not executed in this environment. Structural validation passed."*

### 5.2 Contrast & Readability Enhancements
- **Color Contrast**: Replaced low-contrast palette with accessible high-contrast color tokens:
  - *Success*: `text-emerald-950 dark:text-emerald-100` on `bg-emerald-50 dark:bg-emerald-950/40` with `border-emerald-300 dark:border-emerald-700`.
  - *Warning*: `text-amber-950 dark:text-amber-100` on `bg-amber-50 dark:bg-amber-950/40` with `border-amber-300 dark:border-amber-700`.
  - *Error*: `text-red-950 dark:text-red-100` on `bg-red-50 dark:bg-red-950/40` with `border-red-300 dark:border-red-700`.
  - *Info*: `text-slate-900 dark:text-slate-100` on `bg-slate-50 dark:bg-slate-900/40` with `border-slate-300 dark:border-slate-700`.
- **Accessible State Signaling**: Every card combines icon, severity badge, category label, and high-contrast text to ensure information is never conveyed by color alone (WCAG 2.1 AA compliant).
- **Keyboard Navigation**: Added explicit `focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500` outlines on interactive toggle buttons.

---

## 6. Files Modified

| File | Nature of Changes |
| --- | --- |
| `src/lib/curriculum/types.ts` | Added `REPETITION`, `RELEVANCE`, `BLOOM`, `PEDAGOGY`, `ENVIRONMENT` finding categories; added `aiAuditStatus` to `ValidationSummary`; added optional `cloAlignment` to session items. |
| `src/lib/curriculum/deterministic-validator.ts` | Implemented Jaccard token similarity, duplicate title detection, objective overlap counting, generic boilerplate filtering, prerequisite chronology checking, Bloom distribution analysis, and distinct pedagogical quality findings. |
| `src/lib/curriculum/quality-validator.ts` | Added `ENVIRONMENT` informational fallback for offline AI review; updated approval readiness to block on pedagogical `ERROR` findings while derating offline review to informational. |
| `src/lib/dev/demo-store.ts` | Replaced formulaic mock generation with subject-aware, progressive curriculum templates for STQA Theory (15 sessions across 4 modules), STQA Practical (10 hands-on labs), DBMS, Python, and dynamic domain synthesis. |
| `src/lib/actions/curriculum.ts` | Wired pedagogical quality findings and `aiAuditStatus` into `generateCurriculumAction` and server action responses. |
| `src/lib/ai/prompts/curriculum-generation.ts` | Enhanced `CURRICULUM_SYNTHESIS_V1` with domain competency grounding, strict progression stages, distinct session outcome constraints, and anti-repetition rules. |
| `src/lib/ai/prompts/curriculum-transformation.ts` | Updated `CURRICULUM_TRANSFORMATION_V1` with progressive decomposition and topic deduplication. |
| `src/lib/ai/prompts/curriculum-normalization.ts` | Updated `CURRICULUM_NORMALIZATION_V1` with distinct session titles and Bloom taxonomy progression. |
| `src/lib/ai/prompts/curriculum-quality.ts` | Updated `CURRICULUM_QUALITY_CHECK_V1` to evaluate topic diversity, session uniqueness, boilerplate detection, and CLO alignment. |
| `src/components/curriculum/curriculum-validation-card.tsx` | Implemented dedicated `AI Quality Review ? Not Available` info card, high-contrast accessible typography, and keyboard focus states. |
| `tests/unit/curriculum-quality-remediation.test.ts` | Created 22 new unit and regression tests covering all 15 remediation scenarios. |

---

## 7. Verification Evidence

### 7.1 Unit & Regression Test Suite
Executed all unit test suites using Vitest:
```bash
npm test
```
**Result**: 38 test files passed, 279 total tests passed (0 failures).

New dedicated test file `tests/unit/curriculum-quality-remediation.test.ts` passed all 22 test cases:
1. STQA 15-session theory curriculum generation (realistic testing content, exact 15 sessions, 1.5h).
2. STQA subject relevance verification (boundary value analysis, defect lifecycle, test doubles; zero generic architecture boilerplate).
3. Duplicate session title detection.
4. Near-duplicate session title detection (Jaccard token similarity > 0.8).
5. Duplicate learning objectives detection across multiple sessions.
6. Progressive module structure verification.
7. Session-to-CLO alignment verification.
8. Bloom cognitive diversity verification (progressing from UNDERSTAND to APPLY and ANALYZE).
9. Prerequisite chronological ordering verification.
10. Generic filler rejection and pattern matching.
11. Subject-aware mock curriculum generation across STQA, DBMS, and Python.
12. Dynamic domain mock synthesis for arbitrary course titles.
13. AI Quality Review unavailable informational state (ensuring no false coherence warning).
14. Real AI quality coherence warning handling when AI executes.
15. Pedagogical error blocking approval in `evaluateApprovalReadiness`.
16. Informational environment finding permitting faculty approval.
17. Existing deterministic capacity validation (exact counts and duration arithmetic).
18. Practical lab generation for STQA (10 hands-on sessions ? 2.0h).
19. Duplicate topic sets detection across sessions.
20. Inverted prerequisite chronological reference rejection.
21. Schema compliance with `structuredCurriculumTreeSchema`.
22. Backward compatibility with standard benchmark fixtures.

### 7.2 Static Analysis & Production Build
```bash
npx tsc --noEmit
```
**Result**: Process exited with code 0 (0 TypeScript errors).

```bash
npm run build
```
**Result**: Next.js 15.1.0 optimized production build succeeded across all 16 static and dynamic routes.

### 7.3 Real Browser Verification (Playwright Chromium)
- **Environment**: `http://localhost:3001` (local dev server).
- **Target Subject**: Software Testing & Quality Assurance (`STQA-401`).
- **Configuration**: Theory: 15 sessions ? 1.5h = 22.5h; Practical: 10 sessions ? 2.0h = 20.0h; Curriculum: Field D = NO.
- **Workflow Executed**:
  1. Authenticated as `faculty@demo.local` / `DemoPassword123!`.
  2. Created and finalized subject `STQA-401`.
  3. Navigated to curriculum workspace: `/faculty/subjects/[id]/curriculum`.
  4. Triggered Theory curriculum generation.
  5. Verified real browser DOM tree:
     - All 4 progressive testing modules rendered:
       - *Module 1: Testing Fundamentals & Defect Lifecycle* (Verified: `true`)
       - *Module 2: Black-Box & White-Box Test Design Methodologies* (Verified: `true`)
       - *Module 3: Integration, Regression & Automation Frameworks* (Verified: `true`)
       - *Module 4: Non-Functional Testing, Security & DevOps QA* (Verified: `true`)
     - Testing domain concepts verified in DOM:
       - Boundary Value Analysis (`true`)
       - Equivalence Partitioning (`true`)
       - Defect Lifecycle (`true`)
       - Control Flow / Cyclomatic Complexity (`true`)
       - Page Object Model (`true`)
       - CI/CD Quality Gates (`true`)
     - Anti-boilerplate verification:
       - "Core Methodologies & System Architecture": Absent (`false`, as expected)
       - "Core Principles & Analytical Methods": Absent (`false`, as expected)
     - AI Quality Review Card:
       - *"AI Quality Review ? Not Available"* card rendered with neutral informational styling (`true`).
       - Explanatory note rendered: *"AI-based pedagogical quality validation was not executed in this environment. Structural validation passed."* (`true`).
       - False `[COHERENCE] WARNING` absent (`false`, as expected).
     - Faculty Approval:
       - *"Approve Curriculum"* button enabled and ready for faculty review (`true`).
- **Log Verification**: 0 unhandled page exceptions, 0 runtime console errors.

---

## 8. Remaining Limitations & Safe Defaults

1. **Local Development Without Gemini API Key**: In environments where `GEMINI_API_KEY` is not configured, the application safely utilizes the subject-aware deterministic mock generator and displays the transparent `AI Quality Review ? Not Available` informational state. In production environments with a configured API key, the multi-stage Gemini 2.5 Flash pipeline executes full pedagogical audits.
2. **Deterministic Similarity Heuristics**: Token similarity thresholds (Jaccard similarity > 0.8) are calibrated to catch blatant title recycling without flagging legitimate advanced/part-2 sessions (e.g., *"Relational Algebra ? Part 1"* vs. *"Relational Algebra ? Part 2"*).
