# Phase 1 Implementation Record: Faculty Subject Configuration Wizard & Curriculum Document Ingestion Foundation

**Date**: 2026-09-13  
**Status**: COMPLETED  
**Phase**: Phase 1  
**Lead Roles**: Product Architect, Senior Full-Stack Engineer, Database Architect, Security Engineer, QA Architect  

---

## 1. Overview & Scope Delivered

Phase 1 establishes the foundational faculty subject configuration experience and curriculum ingestion pipeline for the NGTA Classroom Automation System.

All requirements from `/docs/01_product_requirements.md` Section 3.1 and the Phase 1 Implementation Plan have been delivered strictly within phase boundaries without prematurely touching Phase 2+ features (Gemini prompt synthesis, presenter slides, student notes, code sandbox execution, or exam question generation).

---

## 2. Key Architecture & Deliverables Implemented

### 2.1 Form Dependency Engine (`src/lib/subject-config/dependencies.ts`)
- Implemented as the **single source of truth** for configuration logic:
  - `computeFieldVisibility(state)`: Matrix calculating dynamic visibility for Fields A through K.
  - `isFieldVisible(field, state)`: Query function for individual field visibility.
  - `isFieldRequired(field, state)`: Determines mandatory fields for finalization.
  - `cleanupStaleValues(state)`: Automatically purges dependent values when upstream toggles change (e.g., flipping Theory to No clears D, F, G, J; flipping Practical to No clears E, H, I, K, and technical context; flipping D/E from No to Yes purges session count/hours).
  - `validateModuleSelection(theoryRequired, practicalRequired)`: Guarantees at least one instructional module is required.

### 2.2 Validation & Technology Context Schemas (`src/lib/validations/subject.ts`)
- `technologyContextSchema`: Captures `programmingLanguage` & `languageVersion` (mandatory when Practical is required), plus optional `frameworkLibrary`, `runtimeCompiler`, and `devEnvironment`.
- `subjectDraftSchema`: Permissive validation allowing faculty to save in-progress draft configurations without losing uncommitted progress.
- `subjectFinalizeSchema`: Strict `.superRefine()` validation enforcing complete consistency across all conditional branches, session limits (Theory: 1–150 sessions, 0.5–8.0 hrs; Practical: 1–100 sessions, 1.0–8.0 hrs), and technology stack requirements.
- Maintained backward compatibility with Phase 0 via `subjectFoundationSchema`.

### 2.3 Database Schema & Multi-Tenant Migrations
- Schema definitions:
  - Extended `src/lib/db/schema/subjects.ts` with `frameworkLibrary`, `runtimeCompiler`, `devEnvironment`, and `technologyConfig` JSONB.
  - Created `src/lib/db/schema/subject_documents.ts` with `docParseStatusEnum` (`UPLOADED`, `VALIDATING`, `PROCESSING`, `PROCESSED`, `FAILED`), `curriculumModuleTypeEnum` (`THEORY`, `PRACTICAL`), and `subjectDocuments` table.
- Migration file: `src/migrations/0001_phase1_subject_wizard_and_documents.sql`:
  - Enums and tables with foreign key cascades and indexes.
  - Row Level Security (RLS) policies for `subject_documents` guaranteeing tenant and role separation. `PARTICIPANT` role is explicitly denied access to curriculum management documents.

### 2.4 Document Extraction & Storage Foundation
- Normalized document representation (`src/lib/documents/types.ts`): Headings, paragraphs, tabular structures, spreadsheet sheets, and metadata (page/sheet count, word count, character count, SHA-256 hash).
- Adapters:
  - `PdfDocumentAdapter` (`src/lib/documents/adapters/pdf.ts`): Text extraction, heuristic heading detection, and metadata with `pdf-parse` v2 and resource cleanup.
  - `DocxDocumentAdapter` (`src/lib/documents/adapters/docx.ts`): HTML and raw text parsing, heading tag mapping, paragraph splitting, and table reconstruction via `mammoth`.
  - `XlsxDocumentAdapter` (`src/lib/documents/adapters/xlsx.ts`): Sheet, row, column, and table parsing via `xlsx` (SheetJS).
- Unified Extractor (`src/lib/documents/extractor.ts`): Registry pattern routing files by extension with descriptive error messages.
- Storage Security (`src/lib/storage/curriculum.ts`):
  - Magic-byte verification (`%PDF-` for PDF, `PK\x03\x04` for DOCX/XLSX).
  - 15MB file size limit enforcement.
  - Path traversal sanitization preventing directory manipulation.
  - Isolated tenant storage paths: `curriculum/${instituteId}/${subjectId}/${documentId}-${cleanName}`.

### 2.5 Server Actions (`src/lib/actions/`)
- `subjects.ts`:
  - `createSubjectDraftAction`: Validates draft schema, cleans stale values, enforces institute course code uniqueness, inserts `subjects` record with `DRAFT` status.
  - `updateSubjectConfigAction`: Verifies faculty ownership / tenant match, cleans stale values, updates subject.
  - `finalizeSubjectConfigAction`: Strictly validates against `subjectFinalizeSchema`, cleans stale values, transitions status to `CONFIGURED`.
  - `getSubjectAction`: Fetches subject record with access verification.
  - `listFacultySubjectsAction`: Lists subjects filtered by faculty assignment and institution.
- `documents.ts`:
  - `uploadCurriculumDocumentAction`: Handles multipart upload, runs magic-byte validation, records document in `VALIDATING` -> `PROCESSING`, executes `documentExtractor.extract`, stores parsed structured metadata, transitions status to `PROCESSED` (or `FAILED` with non-leaking error), and sets subject readiness flags.
  - `getSubjectDocumentsAction`: Lists uploaded documents for a subject.

### 2.6 User Interface Components & Pages
- `src/components/subjects/`:
  - `step-basic-info.tsx`: Step 1 (Course Name, Code, Module B & C toggles).
  - `step-theory-config.tsx`: Step 2 (Field D, F, G, J).
  - `step-practical-config.tsx`: Step 3 (Field E, H, I, K, and Practical Technology Context).
  - `step-curriculum-upload.tsx`: Step 4 (Drag & drop upload, magic-byte check, status badge, extracted content summary).
  - `step-review-save.tsx`: Step 5 (Summary cards, checklist, "Save Draft" & "Finalize Configuration" buttons).
  - `subject-wizard.tsx`: 5-step coordinator with horizontal stepper, state management, and stale cleanup.
  - `subject-list.tsx`: Course table with status badges, module parameters, tech stack, and wizard links.
- Pages:
  - `/faculty/subjects/page.tsx`: Courses dashboard.
  - `/faculty/subjects/new/page.tsx`: Wizard for new subject creation.
  - `/faculty/subjects/[id]/edit/page.tsx`: Wizard for existing subject editing/resuming.
  - `/faculty/page.tsx`: Updated workspace with real course counts and quick actions.

### 2.7 Phase 1 Remediation & Multi-Track Practical Enhancement
During the Phase 2 Readiness Review, key enhancements were implemented:
1. **Multi-Track Practical Technology Model**:
   - Added `practical_assessment_type` (`PROGRAMMING`, `NON_PROGRAMMING`, `MIXED`).
   - Extended database schema (`subjects.ts`) and DDL migration (`0002_phase1_practical_technology_refactor.sql`) with `tool_platform`, `tool_version`, and `environment_requirements`.
   - Updated dependency engine and validation schemas to dynamically mandate `toolPlatform` for non-programming subjects while making programming languages optional.
2. **Deterministic Assessment Routing**:
   - Provided routing flag to distinguish future GitHub repo creation and Docker sandbox evaluation (`PROGRAMMING`, `MIXED`) from lab report/file submissions (`NON_PROGRAMMING`).
3. **Session Capacity Bounds Preservation ($F \times G$, $H \times I$)**:
   - Corrected `cleanupStaleValues` so that setting curriculum availability or uploading a syllabus does not wipe the allocated session count and contact hours budget.
4. **Binary-Level ZIP & Macro Security Inspection (`src/lib/storage/curriculum.ts`)**:
   - Pure buffer scanning of ZIP Central Directory entries.
   - Enforces OpenXML package structure (`[Content_Types].xml` and `word/` or `xl/`).
   - Blocks Zip Slip path traversal sequences (`..`).
   - Blocks weaponized VBA macro binaries (`vbaProject.bin`, `vbaData.xml`).
   - Blocks embedded executables and scripts (`.exe`, `.dll`, `.bat`, `.cmd`, `.sh`, `.ps1`).
   - Blocks Zip Bombs (uncompressed size cap and excessive ratios).

---

## 3. Verification & QA Results

### 3.1 Automated Test Suites (Vitest)
- Total Test Files: **13 passed (13)**
- Total Tests: **123 passed (123)**
- Test Suites:
  1. `tests/unit/subject-dependencies.test.ts` (25 tests) - Visibility matrix, multi-track practical requirements, capacity preservation.
  2. `tests/unit/subject-validations.test.ts` (17 tests) - Draft vs Finalize schemas, 3-track technology context, bounds validation.
  3. `tests/unit/storage-security.test.ts` (23 tests) - Magic bytes, 15MB size limits, path sanitization, OpenXML structure, VBA macro blocking, Zip Slip blocking.
  4. `tests/unit/document-extraction.test.ts` (5 tests) - In-memory XLSX parsing, tables, unified extractor.
  5. `tests/integration/subject-authorization.test.ts` (6 tests) - Role gates, Participant 403 denial, cross-tenant isolation.
  6. `tests/integration/subject-wizard-flow.test.ts` (3 tests) - End-to-end 5-step wizard lifecycle, programming and non-programming course flows.
  7. Phase 0 regression suites (44 tests) - Auth guards, RLS simulation, schema constraints, env validation, logger.

### 3.2 Static Typing & Lint
- `npx tsc --noEmit`: 0 errors, clean compilation.
- `npm run build`: 13 routes compiled and optimized cleanly into production bundles.

---

## 4. Phase Sign-Off & Readiness Verdict

Phase 1 remediation and readiness evaluation is complete. Full architectural analysis, threat model inspection, and readiness evaluation are documented in `/docs/phase1_readiness_review.md`.

**Formal Verdict**:
```markdown
## PHASE 2 READINESS
READY WITH DOCUMENTED INFRASTRUCTURE VALIDATION PENDING
```
