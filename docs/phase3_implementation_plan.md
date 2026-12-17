# Phase 3 Implementation Plan: Theory & Practical Session Content Delivery and Presenter Mode

**Document Version**: 1.0.0  
**Phase**: Phase 3  
**Status**: COMPLETED  
**Date**: 2026-09-13  
**Lead Roles**: Product Architect, Senior Full-Stack Engineer, Database Architect, AI Application Architect, Security Engineer, QA Architect  

---

## 1. Executive Overview & Scope

Phase 3 implements the session-level instructional content generation and faculty delivery cockpit for the NGTA Classroom Automation System. Building directly upon the approved, versioned curriculum tree established in Phase 2, Phase 3 enables faculty to generate, refine, selectively edit, deterministic-validate, quality-evaluate, finalize, and deliver high-fidelity session materials in a specialized Presenter Mode.

```
APPROVED CURRICULUM (Phase 2, Authoritative v1.0)
                       ↓
         SESSION SELECTION & TRACK ROUTING
         (Theory vs. Practical Archetype)
                       ↓
   AI CONTENT GENERATION (Gemini 2.5 Pro / Flash)
   - Theory: Verbatim read-aloud script, pedagogical cues, exact duration pacing
   - Practical: Tri-modal (Programming / Non-Programming / Mixed)
                       ↓
  DETERMINISTIC VALIDATION & STATIC CODE/COMMAND SANITY
  - Exact pacing sum match (±5 min threshold)
  - Non-empty speech script, zero generic summaries
  - Balanced syntax delimiters, runnable code, tool checklists
                       ↓
      AI QUALITY QA AUDIT (Gemini 2.5 Flash)
  - Pedagogical rigor, clarity, pacing score, finding classifications
                       ↓
  FACULTY REVIEW & SECTION-LEVEL SELECTIVE REGENERATION
  - Minor draft iteration (v0.1 -> v0.2)
  - Optimistic concurrency protection
                       ↓
      FACULTY EXPLICIT FINALIZATION (Freeze v1.0)
  - 0 error findings gating
  - Authoritative lock, immutable relational materialization
                       ↓
          PRESENTER COCKPIT WORKSPACE
  - Teleprompter view, pacing timer, font zoom, fullscreen
  - Interactive student prompts, board work cards, terminal code viewer
                       ↓
  SESSION COMPLETION HOOK (Phase 4 Readiness)
```

### Strict Scope Boundaries
In strict compliance with the implementation roadmap:
- **Included**: Session content generation for approved curricula, presenter script synthesis, tri-modal practical activity generation, deterministic pacing validation, static code sanity verification, AI quality auditing, versioned drafting and finalization, selective section regeneration, and the live faculty Presenter Mode workspace.
- **Excluded (Phase 4+)**: Participant notes compilation, automated email dispatch, participant assignments, automated grading, GitHub code evaluation, sandbox runners, or examination question papers.

---

## 2. Core Architectural Components Delivered

### 2.1 Relational Data Model (`src/lib/db/schema/session_contents.ts`)
A fully normalized relational schema backed by PostgreSQL enums, compound unique constraints, and foreign key cascades:
1. `session_contents`: Master record per curriculum session (`session_id`, `track_type`, `status`, `approved_version_id`).
2. `session_content_versions`: Immutable audit records and draft history (`version_number` e.g., `0.1`, `0.2`, `1.0`), maintaining `content_snapshot` JSONB, `quality_findings` JSONB, `pacing_score`, `is_authoritative`, and `locked_at`.
3. `theory_content_sections`: Relational breakdown of theory delivery (`section_title`, `section_type`, `estimated_minutes`, `speech_text`, `board_work`, `student_prompt`, `expected_student_response`, `misconception_warning`, `key_takeaway`).
4. `practical_activities`: Step-by-step practical activities (`activity_type`, `title`, `tool_or_platform`, `setup_steps`, `execution_steps`, `validation_checklist`, `troubleshooting_guide`).
5. `programming_problems`: Programming problems associated with coding practicals (`language`, `version`, `solution_code`, `line_by_line_walkthrough`, `expected_stdout`).
6. DDL Migration: `src/migrations/0004_phase3_session_content.sql`.

### 2.2 Approved Curriculum Prerequisite Gatekeeper
- Generation strictly enforces that the parent curriculum has `status = 'APPROVED'`, `approved_version_id !== null`, and `is_authoritative = true`.
- If an unapproved or draft curriculum is targeted, generation immediately aborts with the domain error:
  `"No approved curriculum is available for this subject."`

### 2.3 Theory Presenter Script Engine (`src/lib/ai/prompts/presenter-script.ts`)
- Model: `gemini-2.5-pro` (Prompt `PRESENTER_SCRIPT_V1`).
- Generates natural, conversational, verbatim read-aloud lecture narration at a budgeted cadence of 120–140 words per minute.
- Embeds required pedagogical callout markers:
  - `[BOARD_WORK]`: Concrete blackboard notes, equations, and diagrams.
  - `[ASK_STUDENTS]`: Formative check-for-understanding questions.
  - `[EXPECTED_ANSWER]`: Benchmark correct response for faculty evaluation.
  - `[MISCONCEPTION]`: Common student misunderstandings and real-time correction tactics.
- Rigorous Content Pacing: Section minutes must sum up to match the configured session duration.

### 2.4 Tri-Modal Practical Generation Engine
Enforces clean separation between technical archetypes:
1. **`PROGRAMMING`** (`src/lib/ai/prompts/practical-programming.ts`):
   - Fully runnable, idiomatic code adhering to configured language and runtime version.
   - Comprehensive line-by-line pedagogical breakdown.
   - Exact simulated terminal stdout/stderr outputs.
   - Common syntax, runtime, and logic pitfalls with remediation strategies.
2. **`NON_PROGRAMMING`** (`src/lib/ai/prompts/practical-non-programming.ts`):
   - Dedicated to tool-based workflows (e.g., Cisco Packet Tracer, Wireshark, Docker, Figma).
   - Clear environment and tool setup procedures.
   - Ordered step-by-step GUI and CLI operations.
   - Verification checklist with observable expected system behavior.
   - Zero generic pseudo-code or irrelevant code blocks.
3. **`MIXED`** (`src/lib/ai/prompts/practical-mixed.ts`):
   - Explicit partition between `TOOL_NON_PROGRAMMING` and `PROGRAMMING` practical activities.

### 2.5 Validation & Quality Pipeline
- **Deterministic Validation** (`src/lib/session-content/deterministic-validator.ts`):
  - Session duration math validation: Sum of section/activity minutes must match total session minutes within a $\pm 5$ minute tolerance.
  - Verbatim speech validation: Rejects generic summaries, short outlines (< 50 words per section), or missing speech text.
  - Practical archetype conformity: Rejects programming practicals lacking code or stdout; rejects non-programming practicals containing code blocks.
- **Static Code & Command Validator** (`src/lib/session-content/static-code-validator.ts`):
  - Delimiter balancing checks for `()`, `{}`, `[]`.
  - Placeholder rejection (`TODO`, `FIXME`, `your code here`).
  - Language-specific keyword sanity checks (Python, Java, C++, TypeScript, Go, Rust).
- **AI Quality Assessment** (`src/lib/session-content/quality-validator.ts`):
  - Model: `gemini-2.5-flash` (Prompt `SESSION_CONTENT_QUALITY_V1`).
  - Audits instructional flow, pedagogical cues, technical rigor, and timing realism.
  - Categorizes findings into `INFO`, `WARNING`, and `ERROR`.
  - Approval Gate: Zero `ERROR` findings allowed for finalization.

### 2.6 Versioning, Concurrency & Immutability Engine (`src/lib/session-content/versioning.ts`)
- Version Progression: `0.1` (AI generated) $\rightarrow$ `0.2` (Faculty edited) $\rightarrow$ `1.0` (Faculty finalized).
- Optimistic Concurrency Control: Verifies `clientVersionNumber === version.versionNumber` before applying edits.
- Relational Materialization: Persists normalized data into relational child tables upon draft updates and finalization.
- Selective Section Regeneration: Faculty can regenerate an individual section while retaining the remainder of the session content and preserving timing invariants.
- Curriculum Invalidation Detection: Flags session content as `CONTENT_REVIEW_REQUIRED` if the underlying curriculum is updated.
- Session Completion Hook: Records `completed_at` and `completed_by` to prepare for Phase 4 participant workflows.

### 2.7 Interactive Faculty Presenter Cockpit (`src/components/presenter/`)
- Located at `/faculty/subjects/[id]/sessions/[sessionId]/presenter`.
- Dedicated Teleprompter View with adjustable font scaling (14px–28px).
- Dynamic pacing timer with countdown, elapsed time, and visual pacing warnings.
- Distraction-free Fullscreen Mode.
- Interactive section drawer with jump navigation and completion tracking.
- Styled callout cards for `[BOARD_WORK]`, `[ASK_STUDENTS]`, `[EXPECTED_ANSWER]`, and `[MISCONCEPTION]`.
- Practical Demo Card with syntax-highlighted code viewer, line breakdown, and simulated terminal outputs.
- In-place Content Editor Modal supporting live edits and selective AI section regeneration.
- Session Finalization Dialog enforcing compliance checks before authoritative lock.

---

## 3. Verification & Testing Strategy

- **Unit Tests**:
  - Deterministic validator unit tests (`tests/unit/session-deterministic-validator.test.ts`).
  - Presenter script generator tests (`tests/unit/presenter-script-generator.test.ts`).
  - Practical content generator tests (`tests/unit/practical-content-generator.test.ts`).
  - Quality validator tests (`tests/unit/session-content-quality.test.ts`).
  - Versioning state machine tests (`tests/unit/session-content-versioning.test.ts`).
  - Security & RLS tests (`tests/unit/session-content-security.test.ts`).
- **Benchmark Suite**:
  - Validated session content generation across all 7 canonical subject archetypes (`tests/unit/session-content-benchmark.test.ts`).
- **Integration Workflow Test**:
  - Full end-to-end lifecycle test (`tests/integration/session-content-workflow.test.ts`).
- **Production Build Verification**:
  - `npm run build` validating Next.js 15 App Router pages, Server Actions, and client components.
