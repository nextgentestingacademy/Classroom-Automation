# Phase 2 Implementation Plan: Curriculum Generation, Transformation, Review, Validation & Versioned Approval

**Document Version**: 1.0.0  
**Phase**: Phase 2  
**Status**: COMPLETED  
**Date**: 2026-09-13  
**Lead Roles**: Product Architect, Senior Full-Stack Engineer, Database Architect, AI Application Architect, Security Engineer, QA Architect  

---

## 1. Executive Overview & Scope

Phase 2 implements the complete curriculum lifecycle for the NGTA Classroom Automation System. Building upon the Faculty Subject Configuration Wizard and Document Ingestion Foundation delivered in Phase 1, Phase 2 enables faculty to synthesize, transform, normalize, edit, validate, and formally approve course curricula.

```
SUBJECT CONFIGURATION (Phase 1)
        ↓
CURRICULUM SCENARIO DECISION (A, B, or C)
        ↓
INPUT PREPARATION & INJECTION DEFENSE
        ↓
AI GENERATION / TRANSFORMATION / NORMALIZATION (Gemini 2.5 Pro)
        ↓
STRUCTURED CURRICULUM HIERARCHY
        ↓
DETERMINISTIC CAPACITY & INTEGRITY VALIDATION
        ↓
AI PEDAGOGICAL QUALITY VALIDATION (Gemini 2.5 Flash)
        ↓
FACULTY REVIEW & INTERACTIVE EDITING WORKSPACE
        ↓
FACULTY EXPLICIT APPROVAL & IMMUTABILITY FREEZE
        ↓
VERSIONED AUTHORITATIVE CURRICULUM
```

The resulting curriculum serves as the immutable single source of truth for future session generation (Phase 3). Per strict phase boundaries, **no presenter scripts, participant notes, student assignments, grading, GitHub repositories, or exams were implemented in this phase**.

---

## 2. Core Architectural Components Delivered

### 2.1 Relational Data Model (`src/lib/db/schema/curricula.ts`)
A fully normalized relational schema backed by PostgreSQL enums, indexes, and cascading foreign keys:
1. `curricula`: Master record per subject and track (`THEORY`, `PRACTICAL`). Enforces `uq_curriculum_subject_type`.
2. `curriculum_versions`: Complete audit trail and version control (`0.1`, `0.2`, `1.0`). Maintains generation metadata, AI model, prompt version, `structure_snapshot` JSONB, and `validation_findings` JSONB.
3. `curriculum_modules`: Pedagogical modules per version (`module_number`, `title`, `description`, `estimated_hours`, `sequence_order`).
4. `curriculum_units`: Logical units within modules (`unit_number`, `title`, `description`, `sequence_order`).
5. `curriculum_sessions`: Classroom delivery units (`session_number`, `title`, `session_type`, `duration_hours`, `sequence_order`, `prerequisites`, `pedagogical_notes`, `source_reference`).
6. `curriculum_topics`: Topic breakdown per session/unit (`topic_number`, `title`, `description`, `sequence_order`, `subtopics` JSONB).
7. `curriculum_learning_outcomes`: Explicit course and session learning outcomes (`outcome_code`, `description`, `bloom_level`, `sequence_order`).
8. DDL Migration: `src/migrations/0003_phase2_curriculum_engine.sql`.

### 2.2 Curriculum Decision Engine (`src/lib/curriculum/decision.ts`)
Deterministically maps subject parameters to 3 canonical onboarding scenarios:
- **Scenario A (No Curriculum Ready)**: Generative AI synthesis from Course Title, Code, and Technology Context. Fits exact capacity budget ($F \times G$, $H \times I$).
- **Scenario B (Document Exists, No Topics)**: Ingests extracted text from `subject_documents`. Transforms into structured sessions preserving source fidelity; flags recommendations separately.
- **Scenario C (Session Topics Already Exist)**: Normalizes faculty-supplied topic breakdown, generates prerequisites and Bloom-aligned learning outcomes without altering session sequence.

### 2.3 Server-Side AI Service & Prompt Registry (`src/lib/ai/`)
- `@google/genai` client wrapper (`src/lib/ai/client.ts`):
  - Model routing: `gemini-2.5-pro` for synthesis/transformation; `gemini-2.5-flash` for quality validation.
  - Secret safety: Browser never receives the Gemini API key.
  - Context caching & token control: Caps input text, retries with backoff (max 2 retries), timeouts, detailed error logging.
  - Mock provider registry for offline deterministic CI testing.
- Prompt Registry:
  - `CURRICULUM_SYNTHESIS_V1` (`src/lib/ai/prompts/curriculum-generation.ts`)
  - `CURRICULUM_TRANSFORMATION_V1` (`src/lib/ai/prompts/curriculum-transformation.ts`)
  - `CURRICULUM_NORMALIZATION_V1` (`src/lib/ai/prompts/curriculum-normalization.ts`)
  - `CURRICULUM_QUALITY_CHECK_V1` (`src/lib/ai/prompts/curriculum-quality.ts`)
  - `SELECTIVE_REGENERATION_V1` (`src/lib/ai/prompts/selective-regeneration.ts`)
- Prompt Injection Defense: Untrusted syllabus document text is encapsulated inside `<UNTRUSTED_CURRICULUM_DOCUMENT>` tags with explicit immutable system instructions establishing content as reference data, not instructions.

### 2.4 Deterministic Capacity & Integrity Validator (`src/lib/curriculum/deterministic-validator.ts`)
Independent of LLM evaluation, strictly enforces:
- Exact Theory session count ($F$) and Practical session count ($H$).
- Exact session duration ($G$ hrs and $I$ hrs).
- Exact capacity math ($F \times G$ and $H \times I$).
- Detects empty sessions, missing learning objectives, missing topics, duplicate session numbers, and sequence gaps.

### 2.5 AI Pedagogical Quality Validator (`src/lib/curriculum/quality-validator.ts`)
Inspects logical progression, prerequisite ordering, topic gaps, difficulty progression, session balance, and technology alignment. Categorizes findings into:
- `ERROR`: Blocks approval until resolved.
- `WARNING`: Advisory recommendation for faculty review.
- `INFO`: Pedagogical suggestion.

### 2.6 Versioning, State Machine & Approval (`src/lib/curriculum/versioning.ts`)
- Allowed transitions: `DRAFT` $\rightarrow$ `GENERATING` $\rightarrow$ `VALIDATING` $\rightarrow$ `READY_FOR_REVIEW` $\rightarrow$ `APPROVED`.
- Version numbering: `0.1` -> `0.2` (edits) -> `1.0` (approved) -> `1.1` (new draft) -> `2.0`.
- Immutability: Approved versions are frozen (`lockedAt = NOW()`, `isAuthoritative = true`). Modifying an approved version throws `ImmutabilityViolationError`.
- Branching: "Create New Draft" deep-clones the relational hierarchy to a new minor draft version.
- Concurrency: Optimistic concurrency checks prevent race conditions during approval.

### 2.7 Interactive Faculty Review Workspace (`src/components/curriculum/`)
- Located at `/faculty/subjects/[id]/curriculum`.
- Theory and Practical tabs.
- Hierarchical tree viewer (Module -> Unit -> Session -> Topic -> Subtopic -> Learning Outcomes).
- Validation and quality QA panel with severity filters.
- Session editing modal with duration lock (preventing capacity violations) and selective AI regeneration.
- Pre-approval compliance checklist modal.

---

## 3. Verification & Quality Metrics

1. **Automated Vitest Suites**:
   - Total test files: **20 passed (20)**
   - Total tests: **167 passed (167)**
   - Test suites cover decision scenarios, deterministic validation, quality QA, versioning state machine, security & prompt injection, 6 benchmark subject archetypes, and end-to-end integration workflow.
2. **TypeScript & Static Analysis**:
   - `npx tsc --noEmit`: Exited with code 0 (zero errors).
3. **Production Build**:
   - `npm run build`: Compiled and optimized 13 routes cleanly.
