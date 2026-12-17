# Phase 1 Implementation Plan: Faculty Subject Configuration Wizard & Curriculum Document Ingestion
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Phase 0 Foundation Review

Phase 0 established:
- **Application Engine**: Next.js 15.1 App Router, React 19, strict TypeScript 5.7, Tailwind CSS v4 design system with shadcn/ui primitives.
- **Database Persistence**: PostgreSQL 16 schema mapped via Drizzle ORM and SQL migration `0000_phase0_core_schema.sql` (`institutes`, `users`, `subjects`, `enrollments`, `audit_logs`).
- **Authentication**: Cookie-based server client (`@supabase/ssr`), browser client, and edge middleware route protection with automated token refresh.
- **Server Authorization**: Multi-role model (`SUPER_ADMIN`, `INSTITUTE_ADMIN`, `FACULTY`, `PARTICIPANT`) enforced server-side via `assertRole` and `assertTenant`.
- **Security Baseline**: Secret isolation (`server-only`), Zod environment validation, structured JSON logging with secret redaction, and an immutable `audit_logs` pipeline.
- **Automated Testing**: 7 test suites, 44 tests passing 100%.

---

### 2. Phase 1 Objectives & Scope

#### In Scope:
1. **Faculty Access Control**: Restrict subject creation and configuration to `FACULTY`, `INSTITUTE_ADMIN`, and `SUPER_ADMIN` with strict multi-tenant isolation. Participants are strictly forbidden.
2. **Subject Configuration Multi-Step Wizard**:
   - Step 1: Basic Subject Information (Subject Name, Subject Code).
   - Step 2: Theory Configuration (Questions B, D, F, G, J).
   - Step 3: Practical Configuration (Questions C, E, H, I, K, Technology Context).
   - Step 4: Curriculum Configuration (Upload existing Theory/Practical syllabus or manual topic entry).
   - Step 5: Review & Save (Full summary, Save Draft vs. Confirm & Configure).
3. **Form Dependency Engine (Single Source of Truth)**:
   - Declarative evaluation of fields $A$ through $K$.
   - Shared identical logic between frontend dynamic rendering, client-side validation, server-side validation, and tests.
4. **Conditional Stale Data Cleanup**:
   - When an upstream toggle changes (e.g. Theory Curriculum Ready $D$ changes from No to Yes), downstream stale values ($F$ and $G$) are cleanly cleared or neutralized before database persistence.
5. **Practical Technology Information**:
   - Capture programming language, language version, framework/library, runtime/compiler, and development environment when $C = \text{Yes}$.
   - Store structured parameters in `subjects` and extensible `technology_config` JSONB.
6. **Curriculum Document Upload & File Security**:
   - Support `.pdf`, `.docx`, `.xlsx` up to 15 MB.
   - Validate file extension, MIME type, and magic bytes (`%PDF-`, `PK\x03\x04`).
   - Store files in tenant-isolated paths: `institutes/{instituteId}/subjects/{subjectId}/curriculum/{moduleType}/{documentId}_{safeFilename}`.
   - Private bucket storage; no direct public bucket access.
7. **Document Ingestion & Extraction Architecture**:
   - Service abstraction: `DocumentExtractor` with format-specific adapters (`PdfExtractor`, `DocxExtractor`, `XlsxExtractor`).
   - Ingestion status lifecycle: `UPLOADED` $\rightarrow$ `VALIDATING` $\rightarrow$ `PROCESSING` $\rightarrow$ `PROCESSED` (or `FAILED`).
   - Normalized structure capturing headings, paragraphs, tables, sheets, and metadata.
   - Safe error handling: original file preserved on failure; error message stored; retry supported.
8. **Curriculum Source Model**:
   - Distinguish `CURRICULUM_NOT_READY` vs `CURRICULUM_READY`.
   - Distinguish `SESSION_WISE_TOPICS_AVAILABLE` vs `SESSION_WISE_TOPICS_NOT_AVAILABLE`.
   - Faculty explicit answers remain authoritative.
9. **Draft vs Configured State Machine**:
   - Incomplete configurations are saved as `DRAFT`.
   - Only transition to `CONFIGURED` when all applicable required fields are validated.
10. **Subject Management & List UI**:
    - Faculty subject list with filters, status badges, empty/loading states, and role-based actions.
11. **Comprehensive Automated Tests**:
    - Dependency engine unit tests (all permutations of $A$ through $K$).
    - Validation tests (bounds, missing fields, conditional rules, technology validation).
    - Authorization tests (Faculty own vs other institute, Participant rejection).
    - File upload validation tests (extension, MIME, magic bytes, size, traversal).
    - Document extraction tests (PDF, DOCX, XLSX normalized extraction and failure handling).
    - End-to-end integration test of the wizard flow.

#### Explicitly Deferred (Out of Scope for Phase 1):
- Gemini AI curriculum synthesis and automated topic generation (Phase 2).
- Curriculum versioning and approval freeze (Phase 2).
- Presenter read-aloud script generation (Phase 3).
- Participant notes packaging and idempotent session completion (Phase 4).
- Assignments and grading engines (Phase 5 & 6).
- Examination paper generation (Phase 7).

---

### 3. Planned Files to Create & Modify

#### 3.1 Database & Migrations
- `src/lib/db/schema/subject_documents.ts` [NEW]: Drizzle schema for `subject_documents`.
- `src/lib/db/schema/subjects.ts` [MODIFY]: Add technology metadata fields (`frameworkLibrary`, `runtimeCompiler`, `devEnvironment`, `technologyConfig`).
- `src/lib/db/schema/index.ts` [MODIFY]: Export `subject_documents`.
- `src/migrations/0001_phase1_subject_wizard_and_documents.sql` [NEW]: SQL migration adding `subject_documents` table, new enums, and RLS policies.

#### 3.2 Form Dependency & Validation Engine
- `src/lib/subject-config/dependencies.ts` [NEW]: Single source of truth for fields $A$ through $K$ visibility, required state, and conditional cleanup logic.
- `src/lib/validations/subject.ts` [MODIFY]: Comprehensive Zod schemas for Subject Draft, Final Configuration, and Technology Context.

#### 3.3 Document Ingestion & Extraction Services
- `src/lib/documents/types.ts` [NEW]: Normalized document representation types (headings, paragraphs, tables, sheets, metadata).
- `src/lib/documents/extractor.ts` [NEW]: Core `DocumentExtractor` service abstraction.
- `src/lib/documents/adapters/pdf.ts` [NEW]: PDF extraction adapter.
- `src/lib/documents/adapters/docx.ts` [NEW]: DOCX extraction adapter.
- `src/lib/documents/adapters/xlsx.ts` [NEW]: XLSX extraction adapter.
- `src/lib/storage/curriculum.ts` [NEW]: Tenant-safe storage path generator, magic-byte validator, and file upload handler.

#### 3.4 Server Actions
- `src/lib/actions/subjects.ts` [NEW]: Server actions for creating drafts, updating configurations, finalizing status, and listing subjects.
- `src/lib/actions/documents.ts` [NEW]: Server actions for curriculum document upload, ingestion trigger, and extraction retry.

#### 3.5 UI Components & Wizard Views
- `src/components/subjects/subject-wizard.tsx` [NEW]: Multi-step wizard coordinator with progress bar, step navigation, and draft saving.
- `src/components/subjects/step-basic-info.tsx` [NEW]: Step 1 form (Subject Name, Subject Code).
- `src/components/subjects/step-theory-config.tsx` [NEW]: Step 2 form (Questions B, D, F, G, J).
- `src/components/subjects/step-practical-config.tsx` [NEW]: Step 3 form (Questions C, E, H, I, K, Technology Context).
- `src/components/subjects/step-curriculum-upload.tsx` [NEW]: Step 4 form (Curriculum document dropzone, ingestion status).
- `src/components/subjects/step-review-save.tsx` [NEW]: Step 5 form (Full summary review, Draft vs Finalize).
- `src/components/subjects/subject-list.tsx` [NEW]: Subject card/table grid with status badges and filters.
- `src/app/(dashboard)/faculty/subjects/page.tsx` [NEW]: Faculty Subject Manager page.
- `src/app/(dashboard)/faculty/subjects/new/page.tsx` [NEW]: Create Subject Wizard page.
- `src/app/(dashboard)/faculty/subjects/[id]/edit/page.tsx` [NEW]: Edit Subject Wizard page.
- `src/app/(dashboard)/faculty/page.tsx` [MODIFY]: Link to Subject Manager and display recent subjects.

#### 3.6 Automated Tests
- `tests/unit/subject-dependencies.test.ts` [NEW]: Tests for all $A$ through $K$ visibility and conditional cleanup rules.
- `tests/unit/subject-validations.test.ts` [NEW]: Tests for bounds, missing fields, and draft vs finalized validation.
- `tests/unit/document-extraction.test.ts` [NEW]: Tests for PDF, DOCX, XLSX extraction adapters and normalized output.
- `tests/unit/storage-security.test.ts` [NEW]: Tests for magic-byte validation, file size limits, safe paths, traversal blocks.
- `tests/integration/subject-authorization.test.ts` [NEW]: Tests for Faculty, Admin, and Participant authorization boundaries.
- `tests/integration/subject-wizard-flow.test.ts` [NEW]: End-to-end integration test for the subject lifecycle.

---

### 4. Database Changes & Storage Architecture

#### 4.1 New Tables & Enums in Migration `0001`
- `doc_parse_status` Enum: `UPLOADED`, `VALIDATING`, `PROCESSING`, `PROCESSED`, `FAILED`.
- `curriculum_module_type` Enum: `THEORY`, `PRACTICAL`.
- `subject_documents` Table:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE`
  - `subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE`
  - `uploaded_by UUID NOT NULL REFERENCES users(id)`
  - `module_type curriculum_module_type NOT NULL DEFAULT 'THEORY'`
  - `file_name VARCHAR(255) NOT NULL`
  - `file_type VARCHAR(100) NOT NULL`
  - `file_size_bytes INT NOT NULL`
  - `storage_path TEXT NOT NULL`
  - `parse_status doc_parse_status NOT NULL DEFAULT 'UPLOADED'`
  - `extracted_text TEXT`
  - `parsed_metadata JSONB DEFAULT '{}'::jsonb`
  - `error_message TEXT`
  - `created_at TIMESTAMPTZ DEFAULT NOW()`
  - `updated_at TIMESTAMPTZ DEFAULT NOW()`

#### 4.2 Storage Isolation Strategy
Curriculum files are organized under:
`curriculum-documents/{instituteId}/{subjectId}/{moduleType}/{documentId}_{safeFileName}`
- All access requires authenticated authorization checking the user's role and institute ID.
- No public bucket access is permitted.

---

### 5. Security Architecture

1. **Authorization**: Server Actions call `assertRole(user, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'])` and `assertTenant(user, subject.instituteId)`.
2. **File Validation**:
   - File extensions restricted to `.pdf`, `.docx`, `.xlsx`.
   - Magic bytes verified from file buffer (`0x25 0x50 0x44 0x46` for PDF; `0x50 0x4B 0x03 0x04` for DOCX/XLSX).
   - Maximum size: 15 MB.
   - Storage filename sanitized using UUID prefix to block path traversal (`../`) or filename collisions.
3. **Database RLS on `subject_documents`**:
   - `SUPER_ADMIN`: Full access.
   - `INSTITUTE_ADMIN`: Access documents belonging to their institute.
   - `FACULTY`: Access documents for subjects they teach in their institute.
   - `PARTICIPANT`: Access strictly denied.

---

### 6. Acceptance Criteria Checklist

- [ ] Faculty can create and edit subjects via a 5-step wizard.
- [ ] All 11 parameters ($A$ through $K$) implement exact dynamic visibility rules.
- [ ] Stale dependent fields are automatically cleaned up when parent choices change.
- [ ] Practical technology context is captured and stored.
- [ ] Draft saving works with partial fields; finalization requires 100% validity.
- [ ] Review screen provides complete summary before final save.
- [ ] Subject list page displays all tenant subjects with search, filter, and badges.
- [ ] Document upload supports PDF, DOCX, and XLSX with magic byte validation and size caps.
- [ ] Document extraction adapter normalizes headings, paragraphs, tables, sheets.
- [ ] Ingestion status tracks `UPLOADED` $\rightarrow$ `VALIDATING` $\rightarrow$ `PROCESSING` $\rightarrow$ `PROCESSED` (or `FAILED`).
- [ ] Failed extractions preserve original file and record safe error messages.
- [ ] All automated tests pass (unit, validation, extraction, authorization, integration).
- [ ] TypeScript compilation succeeds with 0 errors.
- [ ] Next.js production build passes with all routes rendered.
- [ ] Security review (`docs/phase1_security_review.md`) and implementation record (`docs/phase1_implementation_record.md`) are complete.
