# Phase 4A Curriculum Intelligence Engine — Root Cause Analysis

**Date:** September 14, 2026  
**Status:** Root Cause Investigation Complete — Architectural Correction Planned  
**Target Subject:** All arbitrary academic subjects (specifically analyzed against *Art Of Programming using C*, *Data Structures & Algorithms using Java*, and *Computer Networks*)  
**Reference Quality Benchmark:** `Sample Prompt and Response.txt` (Introductory FY BSc IT C Programming Curriculum)

---

## Executive Summary

During manual Faculty/Product Owner acceptance testing of Phase 4A for the introductory course **"Art Of Programming using C"** (FY BSc IT), the curriculum generation engine produced abstract, highly generic concepts:
- *Architectural Invariants & Scope*
- *Formal Modeling Techniques & Decomposition Heuristics*
- *Component Architecture & Structural Design Patterns*
- *Behavioral Protocols & State Synchronization*
- *Deadlock & Race Condition Mitigation*
- *Applied Engineering & Algorithmic Performance Tuning*
- *Security Architecture, Threat Modeling & Defensive Controls*
- *Emerging Trends & Future Paradigms*

These concepts are completely inappropriate for a first-year undergraduate introductory programming course in C. Furthermore, the practical track produced a verbatim copy of these theory concepts with `"Lab N:"` prepended, rather than genuine, implementation-focused programming exercises. Finally, selective regeneration failed to produce visible updates in the editor modal.

This document identifies the root cause and contributing factors across the end-to-end generation pipeline, explains why prior validation missed the defect, and specifies the required subject-aware architecture.

---

## 1. Root Cause

The root cause of generic curriculum generation is a **two-tier architecture failure**:

1. **Direct Unstructured Synthesis Without Domain Grounding:**  
   The curriculum synthesis pipeline attempts to generate semester curricula directly from raw string parameters (`courseName: "Art Of Programming using C"`, `sessionCount: 15`, `hoursPerSession: 1.0`) without an intermediate **Subject Domain Analysis** or **Subject Domain Blueprint**. Neither the AI prompt nor the fallback generator has structured knowledge of:
   - The primary academic domain (e.g. `PROGRAMMING_FUNDAMENTALS` vs `SYSTEMS_NETWORKING` vs `SOFTWARE_TESTING`).
   - The target learner level (e.g. `INTRODUCTORY / FY BSc IT` vs `ADVANCED / Post-Graduate`).
   - The primary technology stack and paradigm (e.g. Procedural C vs Object-Oriented Java vs Packet-switched networking).
   - The pedagogical progression required for that domain (e.g. Problem Solving &rarr; Variables/Types &rarr; Control Flow &rarr; Functions &rarr; Arrays &rarr; Pointers &rarr; Structs &rarr; File I/O).

2. **Abstract Fallback Mock Scaffolding in `src/lib/dev/demo-store.ts`:**  
   In local development, automated testing, and when `GEMINI_API_KEY` is not a live production key (e.g. `mock_gemini_api_key` in `.env.local`), `generateCurriculumAction` routes to `generateMockCurriculumTree` in `src/lib/dev/demo-store.ts`.  
   In `demo-store.ts` (lines 1199–1287), any subject that does not match hardcoded string checks (`test`, `qa`, `database`, `python`, `dsa`) enters an `else` branch titled *"Dynamic domain synthesis for arbitrary courses"*. This `else` block contained a static template hardcoded with abstract system-engineering terminology:
   - Module 1: `Foundations & Core Principles of ${courseTitle}` (Sessions: `Architectural Invariants & Scope`, `Analytical Models & Methodological Frameworks`)
   - Module 2: `Architectural Modeling & System Design in ${courseTitle}` (Sessions: `Component Architecture & Structural Design Patterns`, `Behavioral Protocols & State Synchronization`)
   - Module 3: `Practical Implementation & Optimization in ${courseTitle}` (Sessions: `Applied Engineering & Algorithmic Performance Tuning`, `Robustness Engineering`)
   - Module 4: `Advanced Paradigms, Security & Emerging Trends in ${courseTitle}` (Sessions: `Security Architecture, Threat Modeling`, `Emerging Trends`)
   
   When `sessionCount = 15`, the generator repeatedly cycled through these 8 sessions, appending `"— Part 2 (Advanced Topics & Case Studies)"`.

---

## 2. Contributing Causes

1. **Practical Track Cloned Theory Content:**  
   In `demo-store.ts` (line 1353), when `trackType === 'PRACTICAL'`, the `else` branch did not have a dedicated practical laboratory generator. It reused the exact same theory template sessions and prepended `"Lab ${sNum}: "`. As a result, Lab 1 became `"Lab 1: Introduction to Art Of Programming using C: Architectural Invariants & Scope"`.
2. **AI Prompt Under-Specification:**  
   In `src/lib/ai/prompts/curriculum-generation.ts`, while negative constraints existed against a few specific phrases, the prompt did not pass structured domain analysis, learner level, prerequisite hierarchies, or concrete problem-solving expectations. The LLM was instructed with broad academic directives ("elite academic curriculum architect, university department chair"), which incentivized verbose, high-abstraction academic jargon.
3. **Selective Regeneration State Decoupling:**  
   In `src/lib/dev/demo-store.ts` (`regenerateDevSession`, lines 1492–1524), when faculty submitted revision instructions (e.g. *"Variables, Data Types"*), the function only updated `s.pedagogicalNotes` and appended text to `s.topics[0].description`. It **never modified `s.title`**, **never modified `s.learningObjectives`**, and **never modified topic titles or subtopics**. In `SessionEditModal` (`session-edit-modal.tsx`), the form fields retained the old title, objectives, and topic titles, giving the user the appearance that clicking "Regenerate" did nothing.
4. **Missing Delete Confirmation:**  
   In `SessionEditModal`, removing an objective, topic, or subtopic invoked `handleRemoveObjective`, `handleRemoveTopic`, or `handleRemoveSubtopic`, which mutated state immediately without an accessible confirmation dialog.
5. **Materials Page Contrast & Gatekeeper Tone:**  
   In `src/app/(dashboard)/faculty/subjects/[id]/sessions/[sessionId]/page.tsx`, the "Curriculum Not Yet Approved" message used lower-contrast text and amber border styling that appeared like a system defect rather than a clear gatekeeper notification.

---

## 3. Affected Files

| File Path | Component / Layer | Role |
| :--- | :--- | :--- |
| `src/lib/curriculum/domain-analyzer.ts` | **NEW: Domain Intelligence** | Extracts `SubjectDomainBlueprint` with domain, learner level, progression, and competencies |
| `src/lib/curriculum/domain-relevance-validator.ts` | **NEW: Quality Validation** | Semantic domain alignment, generic content detector, learner level check |
| `src/lib/dev/demo-store.ts` | Dev / Mock Generator | Dynamic subject-aware synthesis for arbitrary subjects (replacing abstract template) |
| `src/lib/ai/prompts/curriculum-generation.ts` | AI Prompt Engineering | Injects structured `SubjectDomainBlueprint` and strict negative constraints |
| `src/lib/ai/prompts/selective-regeneration.ts` | AI Prompt Engineering | Injects domain blueprint and concrete session replacement instructions |
| `src/lib/actions/curriculum.ts` | Server Actions | Pipeline orchestration: domain analysis &rarr; prompt/generator &rarr; validation &rarr; persistence |
| `src/lib/curriculum/deterministic-validator.ts` | Quality Validation | Integrates domain relevance validator and flags out-of-context generic concepts |
| `src/lib/curriculum/quality-validator.ts` | Quality Evaluation | Integrates domain semantic checks into approval readiness calculation |
| `src/components/curriculum/session-edit-modal.tsx` | Faculty UI | Selective regeneration multi-stage status, form updates, and delete confirmation dialog |
| `src/app/(dashboard)/faculty/subjects/[id]/sessions/[sessionId]/page.tsx` | Materials UI | Improved typography, contrast, and clear gatekeeper messaging |
| `src/components/curriculum/curriculum-workspace.tsx` | Workspace UI | Notifications contrast, error dismissal handling, and persistence verification |

---

## 4. Affected Functions

- `generateMockCurriculumTree` (`src/lib/dev/demo-store.ts`): Hardcoded abstract system-engineering template in `else` branch; practical track title prefixing.
- `regenerateDevSession` (`src/lib/dev/demo-store.ts`): Mutation limited to hidden description, leaving visible title/topics unchanged.
- `generateCurriculumAction` (`src/lib/actions/curriculum.ts`): Direct synthesis without intermediate domain analysis.
- `regenerateSectionAction` (`src/lib/actions/curriculum.ts`): Fallback lacked domain-aware topic regeneration.
- `validateCurriculumDeterministically` (`src/lib/curriculum/deterministic-validator.ts`): Checked only static boilerplate phrases; lacked semantic domain relevance checks.
- `handleSelectiveRegenerate` (`src/components/curriculum/session-edit-modal.tsx`): Lacked progress state sequence ("Regenerating..." &rarr; "Validating..." &rarr; "Updated successfully").
- `handleRemoveTopic` / `handleRemoveObjective` (`src/components/curriculum/session-edit-modal.tsx`): Immediate deletion without confirmation.

---

## 5. Current End-to-End Generation Path

```text
Subject Configuration (Form / Store)
        ↓
determineCurriculumScenario (src/lib/curriculum/decision.ts)
  - Computes trackType, sessionCount, hoursPerSession, totalHours
  - No domain analysis, no learner level detection
        ↓
generateCurriculumAction (src/lib/actions/curriculum.ts)
  - Checks GEMINI_API_KEY
  - If mock/dev key: routes to generateMockCurriculumTree (demo-store.ts)
        ↓
generateMockCurriculumTree (src/lib/dev/demo-store.ts)
  - Subject name matching:
      test/qa ? stqaTemplate
      database/sql ? dbmsTemplate
      python ? pythonTemplate
      dsa ? dsaTemplate
      ELSE ? Abstract "Foundations & Architectural Invariants" template!  <-- DEFECT TRIGGER
        ↓
Normalization & Flattening
  - Slices / repeats template sessions to fit sessionCount (15)
  - For practicals: prepends "Lab N:" to the SAME theory sessions!  <-- DEFECT TRIGGER
        ↓
validateCurriculumDeterministically
  - Checks numerical totals, CLO mappings, duplicate titles
  - Checks static regexes for specific phrases
  - PASSES because "Architectural Invariants" wasn't flagged!  <-- VALIDATION GAP
        ↓
Persistence (DB or demo-store)
        ↓
Curriculum Viewer (renders abstract concepts)
        ↓
Edit Session -> Selective Regeneration
  - Modifies only description in memory
  - Form controls remain unchanged!  <-- REGENERATION DEFECT
```

---

## 6. Why Existing Validation Did Not Catch the Problem

1. **Numerical & Structural Bias:**  
   The existing `validateCurriculumDeterministically` focused heavily on capacity math (`sessionCount * hoursPerSession === totalHours`), module index ordering, non-empty strings, and CLO references. It verified *structure*, not *academic semantics*.
2. **Static Regex Incompleteness:**  
   `STRICT_GENERIC_PATTERNS` only checked:
   - `Domain Taxonomy`
   - `Core Definitions & Boundaries`
   - `Conceptual Models`
   - `Foundational Invariants & Core Concepts`
   
   The template used:
   - `Architectural Invariants & Scope`
   - `Analytical Models & Methodological Frameworks`
   - `Behavioral Protocols & State Synchronization`
   - `Formal Modeling Techniques`
   None of these matched the exact regexes!
3. **AI Quality Audit Skipped in Mock / Dev Mode:**  
   In local development and mock mode, `validateCurriculumQuality` gracefully catches missing API credentials and returns an informational finding (`AI Quality Review — Not Available`), which allows approval readiness to evaluate as `canApprove = true`.
4. **No Cross-Level Sanity Checks:**  
   There was no validator checking whether introductory subjects contain advanced enterprise topics (e.g. deadlock mitigation, threat modeling in Session 1–4 of a freshman C course).

---

## 7. Why the Current Implementation Produces Generic Academic Concepts

1. In the absence of an explicit **Domain Blueprint**, the engine used a universal catch-all template designed around high-level software architecture terminology under the assumption that it would look "rigorous" for any course.
2. In academic computing, architecture terminology ("invariants", "protocols", "formal models") sounds sophisticated but is completely detached from the concrete, bottom-up pedagogy required for programming fundamentals (flowcharts, variables, `printf`/`scanf`, loops, functions, arrays, pointers).

---

## 8. Why the Problem Appears Across Different Subjects

Because the `demo-store.ts` generator only had special branches for `test`, `qa`, `database`, `python`, and `dsa`.  
**Every other subject in the world**—including:
- *Art Of Programming using C*
- *Computer Networks*
- *Operating Systems*
- *Web Development*
- *Microprocessors*
- *Cloud Computing*
- *Discrete Mathematics*
- *Cybersecurity*

fell directly into the exact same abstract `else` template!

---

## 9. Why the Practical Curriculum Becomes Theory-Like

In `demo-store.ts` (lines 1192 and 1198), STQA and DSA had specialized practical helper functions (`getStqaPracticalTemplate` and `getDsaPracticalTemplate`), but the default `else` branch did **not** have a practical generator.  
Instead, lines 1353–1360 used the exact same theory modules and sessions, simply prepending `"Lab ${sNum}: "`.  
Because there was no separate practical blueprint defining hands-on programming activities, difficulty levels (`BEGINNER`, `EASY`, `INTERMEDIATE`, `ADVANCED`), or exercise categories, the practical track became an exact clone of the theory track.

---

## 10. Recommended Architectural Correction

To solve this fundamentally and support **arbitrary subjects dynamically without hardcoded subject branches**:

1. **Subject Domain Analysis Engine (`src/lib/curriculum/domain-analyzer.ts`):**  
   Introduce `analyzeSubjectDomain(subjectConfig)` returning a structured `SubjectDomainBlueprint`:
   - `domainCategory`: `PROGRAMMING_FUNDAMENTALS`, `DATA_STRUCTURES_ALGORITHMS`, `SOFTWARE_ENGINEERING_TESTING`, `SYSTEMS_NETWORKING`, `DATABASE_SYSTEMS`, `WEB_CLOUD_DEVOPS`, `SECURITY_CYBER`, `GENERAL_COMPUTING`.
   - `learnerLevel`: `INTRODUCTORY` (FY BSc IT / Year 1), `INTERMEDIATE` (Year 2), `ADVANCED` (Year 3 / Masters).
   - `technologyContext`: Extracted language, tool, version, compiler, environment.
   - `competencyProgression`: Progressive stages tailored to the domain.
   - `theoryPillars`: 4 to 5 thematic pillars decomposing the subject naturally.
   - `practicalPillars`: Concrete lab categories, difficulty progression, and problem types.

2. **Domain-Aware Dynamic Synthesis (No Hardcoded Subject Branches):**  
   Refactor `generateMockCurriculumTree` in `demo-store.ts` to derive sessions, topics, and subtopics directly from the generated `SubjectDomainBlueprint`.
   - For programming: Problem Solving &rarr; Variables/Types &rarr; I/O & Operators &rarr; Decision Making &rarr; Loops &rarr; Functions &rarr; Arrays &rarr; Strings &rarr; Pointers/Structures &rarr; File I/O & Dynamic Memory &rarr; Debugging & Best Practices &rarr; Integrated Mini-Project.
   - For networking: Network Models &rarr; Physical/Data Link &rarr; Addressing & Subnetting &rarr; Routing &rarr; Transport & TCP/UDP &rarr; Application Protocols &rarr; Network Security &rarr; Troubleshooting.
   - For practicals: Genuine lab exercises with difficulty (`BEGINNER`, `EASY`, `INTERMEDIATE`, `ADVANCED`) and implementation activities.

3. **Grounding Prompts with SubjectDomainBlueprint:**  
   Inject the blueprint into `curriculumGenerationPrompt` and `selectiveRegenerationPrompt` with strict negative constraints against abstract meta-filler.

4. **Semantic Domain Relevance Validator (`src/lib/curriculum/domain-relevance-validator.ts`):**  
   Add a validator that computes domain relevance, checks learner-level suitability, detects generic filler in context, and enforces session-topic alignment.

5. **Fix Selective AI Regeneration & UI State:**  
   - Make `regenerateDevSession` domain-aware: parse faculty instructions to generate concrete updated titles, objectives, topics, and subtopics.
   - In `SessionEditModal`, display: "Regenerating..." &rarr; "Validating..." &rarr; "Updated successfully."
   - Provide delete confirmation modals for objectives, topics, and subtopics.

6. **UI Enhancements:**  
   - Refine Materials page gatekeeper warning typography, contrast, and messaging.
   - Verify multi-track persistence across navigation and refresh.
