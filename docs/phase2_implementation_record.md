# Phase 2 Implementation Record: Curriculum Generation, Transformation, Review, Validation & Versioned Approval

**Date**: 2026-09-13  
**Status**: COMPLETED  
**Phase**: Phase 2  
**Lead Roles**: Product Architect, Senior Full-Stack Engineer, Database Architect, AI Application Architect, Security Engineer, QA Architect  

---

## 1. Overview of Delivered Scope

Phase 2 establishes the end-to-end curriculum lifecycle engine for the NGTA Classroom Automation System. It enables faculty to generate, transform, normalize, review, edit, validate, and formally approve course curricula.

All 34 acceptance criteria from the Phase 2 specification were met without touching Phase 3+ features (no presenter scripts, participant notes, student assignments, grading, GitHub classrooms, or exam papers).

---

## 2. Key Architecture & Deliverables Implemented

### 2.1 Normalized Relational Data Model & DDL Migration
- Defined cohesive relational schemas in `src/lib/db/schema/curricula.ts`:
  - `curricula`: Master record per subject and track (`THEORY`, `PRACTICAL`).
  - `curriculum_versions`: Immutable audit records (`0.1`, `0.2`, `1.0`) with `structure_snapshot` JSONB and `validation_findings` JSONB.
  - `curriculum_modules`: Pedagogical course modules.
  - `curriculum_units`: Logical units within modules.
  - `curriculum_sessions`: Classroom delivery units with sequence order and duration hours.
  - `curriculum_topics`: Topics with `subtopics` JSONB.
  - `curriculum_learning_outcomes`: Explicit course and session learning outcomes with Bloom's taxonomy levels.
- Created DDL migration `src/migrations/0003_phase2_curriculum_engine.sql` with PostgreSQL enums (`curriculum_status`, `curriculum_scenario`, `bloom_level`), compound unique constraints (`uq_curriculum_subject_type`, `uq_curriculum_version`, `uq_session_number_per_version`), and Row Level Security (RLS) policies.
- Exported all schemas from `src/lib/db/schema/index.ts`.

### 2.2 Curriculum Decision Engine (`src/lib/curriculum/decision.ts`)
- Implemented `determineCurriculumScenario(subject, trackType)`:
  - **Scenario A (Generative Synthesis)**: Routes when `curriculumReady === false`.
  - **Scenario B (Document Transformation)**: Routes when `curriculumReady === true && topicsAvailable === false`. Ingests processed text from `subject_documents`.
  - **Scenario C (Session Normalization)**: Routes when `curriculumReady === true && topicsAvailable === true`. Normalizes existing session sequences.
  - Computes exact semester capacity budgets ($F \times G$ for Theory, $H \times I$ for Practical).
  - Handles `PROGRAMMING`, `NON_PROGRAMMING` (e.g. Cisco Packet Tracer), and `MIXED` practical tracks.
  - Shields against phantom session generation when a module is disabled (`theoryRequired === false` or `practicalRequired === false`).

### 2.3 Server-Side AI Service & Prompt Registry (`src/lib/ai/`)
- Installed official `@google/genai` SDK.
- Implemented `AiServiceClient` (`src/lib/ai/client.ts`):
  - Model routing: `gemini-2.5-pro` for curriculum synthesis/transformation; `gemini-2.5-flash` for quality QA.
  - Timeout protection (45s default).
  - Exponential backoff retries on transient HTTP 429/503 errors (up to 2 retries).
  - Strict JSON parsing and Zod output schema validation.
  - Mock provider interface (`setTestAiMockProvider`) for offline deterministic CI testing.
  - Prompt injection defense: Wraps untrusted syllabus text inside `<UNTRUSTED_CURRICULUM_DOCUMENT>` tags with immutable system instructions forbidding instruction overrides.
- Implemented Prompt Registry (`src/lib/ai/prompts/`):
  - `CURRICULUM_SYNTHESIS_V1` (`curriculum-generation.ts`)
  - `CURRICULUM_TRANSFORMATION_V1` (`curriculum-transformation.ts`)
  - `CURRICULUM_NORMALIZATION_V1` (`curriculum-normalization.ts`)
  - `CURRICULUM_QUALITY_CHECK_V1` (`curriculum-quality.ts`)
  - `SELECTIVE_REGENERATION_V1` (`selective-regeneration.ts`)

### 2.4 Deterministic & AI Quality Validation Engines
- `validateCurriculumDeterministically` (`src/lib/curriculum/deterministic-validator.ts`):
  - Enforces exact session count ($F$ or $H$).
  - Enforces exact session duration ($G$ or $I$ hrs).
  - Enforces total capacity math ($F \times G$ or $H \times I$).
  - Detects empty sessions, missing learning objectives, missing topics, duplicate session numbers, and sequence gaps.
- `validateCurriculumQuality` (`src/lib/curriculum/quality-validator.ts`):
  - Summarizes curriculum into token-efficient audit text.
  - Dispatches `CURRICULUM_QUALITY_CHECK_V1` on `gemini-2.5-flash`.
  - Classifies findings into `INFO`, `WARNING`, and `ERROR`.
  - Implemented `evaluateApprovalReadiness`: Blocks approval if any `ERROR` finding exists or deterministic checks fail.

### 2.5 Versioning, Immutability & Approval Engine (`src/lib/curriculum/versioning.ts`)
- State machine enforcing valid transitions:
  - `DRAFT` $\rightarrow$ `GENERATING` $\rightarrow$ `VALIDATING` $\rightarrow$ `READY_FOR_REVIEW` $\rightarrow$ `APPROVED`.
  - Blocks illegal transitions (e.g. direct `DRAFT` $\rightarrow$ `APPROVED` or modifying `APPROVED`).
- Version numbering: `0.1` -> `0.2` (edits) -> `1.0` (approved) -> `1.1` (new draft) -> `2.0`.
- Immutability: Approved versions are locked (`lockedAt = NOW()`, `isAuthoritative = true`).
- Materialization: `materializeCurriculumHierarchy` populates relational tables in a transaction.
- Concurrency: Optimistic concurrency check verifies `clientVersionNumber === version.versionNumber`.

### 2.6 Server Actions (`src/lib/actions/curriculum.ts`)
- `generateCurriculumAction`: Coordinates scenario decision, AI generation, deterministic validation, quality QA, and version `0.1` persistence.
- `updateCurriculumDraftAction`: Validates and saves faculty edits, increments draft version (e.g. `0.2`), re-validates bounds.
- `approveCurriculumAction`: Verifies 0 errors, locks version `1.0`, archives prior authoritative version, records audit log.
- `createDraftFromApprovedAction`: Clones approved relational tree into a new minor draft version (`1.1`).
- `regenerateSectionAction`: Selectively re-synthesizes a single session with adjacent context without touching the rest of the course.
- `getCurriculumAction`: Retrieves active curriculum, current version, versions list, and decision scenario.

### 2.7 Interactive Faculty Review Workspace (`src/components/curriculum/`)
- Created `/faculty/subjects/[id]/curriculum/page.tsx`.
- Components:
  - `CurriculumWorkspace`: Master tabbed coordinator with scenario banner, version selector, and generation progress indicator.
  - `CurriculumValidationCard`: Interactive panel for deterministic results and categorized AI quality findings with severity filters.
  - `CurriculumTreeViewer`: Collapsible hierarchical module/session viewer with learning outcomes and topics.
  - `SessionEditModal`: Session editor with duration lock (preventing capacity violations) and selective AI regeneration.
  - `CurriculumApprovalDialog`: Pre-approval compliance checklist modal.
- Updated `src/components/subjects/subject-list.tsx`: Added "Curriculum" quick action button for configured courses.

---

## 3. Verification & QA Results

### 3.1 Automated Test Execution (Vitest)
All 20 test files and 167 tests passed with zero failures:
```
✓ tests/unit/curriculum-decision.test.ts (8 tests)
✓ tests/unit/deterministic-validator.test.ts (10 tests)
✓ tests/unit/subject-dependencies.test.ts (25 tests)
✓ tests/unit/subject-validations.test.ts (17 tests)
✓ tests/integration/rls-policies.test.ts (13 tests)
✓ tests/integration/subject-wizard-flow.test.ts (3 tests)
✓ tests/unit/curriculum-security.test.ts (6 tests)
✓ tests/unit/storage-security.test.ts (23 tests)
✓ tests/integration/auth-guards.test.ts (10 tests)
✓ tests/integration/subject-authorization.test.ts (6 tests)
✓ tests/unit/validations.test.ts (8 tests)
✓ tests/unit/roles.test.ts (3 tests)
✓ tests/unit/env.test.ts (3 tests)
✓ tests/unit/logger.test.ts (2 tests)
✓ tests/unit/curriculum-quality.test.ts (4 tests)
✓ tests/unit/curriculum-benchmark.test.ts (6 tests)
✓ tests/unit/curriculum-versioning.test.ts (9 tests)
✓ tests/db/schema-constraints.test.ts (5 tests)
✓ tests/integration/curriculum-workflow.test.ts (1 test)
✓ tests/unit/document-extraction.test.ts (5 tests)

Test Files:  20 passed (20)
Tests:       167 passed (167)
Failures:    0
```

### 3.2 Static Typing & Build Verification
- `npx tsc --noEmit`: Exited with code 0 (zero errors).
- `npm run build`: Compiled and optimized 13 routes cleanly into production bundles.

---

## 4. Known Limitations & Phase 3 Entry Readiness

1. **Infrastructure Validation Status**: Local development continues to operate with mock credentials (`LIVE SUPABASE VALIDATION = PENDING`). The DDL migration `0003_phase2_curriculum_engine.sql` is ready to run once live credentials are supplied.
2. **Phase 3 Readiness**: The approved curriculum relational hierarchy (`curriculum_modules`, `curriculum_sessions`, `curriculum_topics`, `curriculum_learning_outcomes`) provides the exact structured foundation required for Phase 3 (Session Material Generation: presenter scripts, participant notes, lecture slide outlines).
