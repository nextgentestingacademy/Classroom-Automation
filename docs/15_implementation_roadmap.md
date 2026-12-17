# 15. Phased Engineering Implementation Roadmap
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### Master Roadmap Overview

To ensure rapid value delivery, prevent architectural debt, and maintain strict quality standards, the implementation of **NGTA-Classroom-Automation** is decomposed into 10 structured engineering phases (Phases 0 through 9).

```mermaid
gantt
    title NGTA Implementation Sequence
    dateFormat  YYYY-MM-DD
    section Foundation
    Phase 0: Core Setup & Multi-Tenant Auth     :active, p0, 2026-09-15, 10d
    Phase 1: Subject Configuration Wizard       :p1, after p0, 10d
    section Curriculum & Delivery
    Phase 2: Curriculum Synthesis & Approval   :p2, after p1, 12d
    Phase 3: Session Delivery & Presenter Mode :p3, after p2, 10d
    Phase 4: Idempotent Completion & Email Hub :p4, after p3, 10d
    section Evaluation & Assessments
    Phase 5: Theory Grading Engine             :p5, after p4, 12d
    Phase 6: GitHub Sandboxed Code Evaluation  :p6, after p5, 14d
    Phase 7: Exam Engine & Blueprint Studio    :p7, after p6, 12d
    section Portals & Production
    Phase 8: Student & Faculty Dashboards      :p8, after p7, 10d
    Phase 9: Security Audit & Production Launch :p9, after p8, 8d
```

---

### Detailed Phase Specifications

---

#### Phase 0: Project Inception, Multi-Tenant Auth & Database Infrastructure
- **Objective**: Establish a secure, multi-tenant foundation with Supabase Auth, PostgreSQL 16 schema migrations, and role-based route guards.
- **Features**:
  - Next.js 15 App Router initialization with TypeScript and Tailwind CSS v4 / shadcn/ui.
  - Supabase integration with custom JWT claims (`institute_id`, `role`).
  - Edge middleware protecting `/admin`, `/faculty`, and `/student` routes.
  - Institutional tenant registration and user onboarding seed scripts.
- **Database Changes**:
  - Tables: `institutes`, `users`, `audit_logs`.
  - Enums: `user_role`.
  - Row Level Security (RLS) policies on `institutes` and `users`.
- **APIs**:
  - Server Actions: `signUpAction`, `signInAction`, `signOutAction`, `onboardUserAction`.
  - Route Handlers: `/api/auth/callback`.
- **UI Changes**:
  - Authentication forms (Login, Password Reset, Accept Invite).
  - Shell layouts for Super Admin, Faculty, and Participant dashboards.
- **AI Prompts**: None.
- **Tests**:
  - Unit: Role resolution and JWT claim validation.
  - Integration: Supabase RLS tenant isolation tests (prevent cross-institute leakage).
- **Acceptance Criteria**:
  - Users authenticate with appropriate role claims.
  - Users from Institute A cannot query data belonging to Institute B under any circumstance.
- **Dependencies**: Supabase project provisioning.
- **Risks**: JWT claim synchronization delays upon initial invitation.

---

#### Phase 1: Faculty Subject Configuration & Document Ingestion
- **Objective**: Implement the dynamic interactive configuration wizard (Parameters $A$ through $K$) and multi-format document ingestion pipeline.
- **Features**:
  - Dynamic form wizard evaluating conditional visibility rules for fields $A$ through $K$.
  - File upload component supporting `.pdf`, `.docx`, and `.xlsx` with magic byte validation.
  - Asynchronous background document parsing worker extracting plain text from syllabi.
- **Database Changes**:
  - Tables: `subjects`, `subject_documents`.
  - Enums: `subject_status`, `doc_parse_status`.
- **APIs**:
  - Server Actions: `createSubjectAction`, `updateSubjectConfigAction`, `uploadSubjectDocumentAction`.
  - Route Handlers: `/api/subjects/[id]/documents`.
- **AI Prompts**: `PROMPT-02` (Curriculum Validation & Ingestion).
- **Tests**:
  - Unit: React Hook Form dynamic field visibility assertions ($D$ visible only when $B = \text{Yes}$, etc.).
  - Integration: ClamAV antivirus stream scan and magic byte rejection tests.
- **Acceptance Criteria**:
  - Configuration form dynamically reflects all 11 dependency permutations without layout shift.
  - Uploaded syllabus files parse into normalized text within 5 seconds.
- **Dependencies**: Phase 0.
- **Risks**: Malformed or heavily tabular Excel/Word documents requiring robust OCR fallback.

---

#### Phase 2: Curriculum Generation, Interactive Review & Approval Engine
- **Objective**: Deliver AI-assisted curriculum synthesis, drag-and-drop revision, and immutable version approval.
- **Features**:
  - AI curriculum generation respecting exact hourly math ($F \times G$ or $H \times I$).
  - Interactive table/kanban allowing faculty to reorder sessions, edit topics, and adjust hours.
  - Formal "Approve Curriculum" sign-off workflow freezing version `v1.0.0`.
- **Database Changes**:
  - Tables: `curricula`, `curriculum_versions`, `modules`, `sessions`.
  - Enums: `curriculum_status`, `curriculum_type`, `session_type`, `session_status`.
- **APIs**:
  - Server Actions: `generateCurriculumAction`, `updateCurriculumDraftAction`, `approveCurriculumAction`.
- **UI Changes**:
  - Curriculum Designer Workspace with drag-and-drop session cards and version history diff viewer.
- **AI Prompts**: `PROMPT-01` (Curriculum Synthesis).
- **Tests**:
  - Unit: Calculation of total hours and session counts.
  - AI Benchmark: Schema validation of generated curriculum JSON against Zod models.
- **Acceptance Criteria**:
  - AI produces valid curriculum matching configured session counts 100% of the time.
  - Approved curricula cannot be mutated without generating an explicit new draft version.
- **Dependencies**: Phase 1.
- **Risks**: Gemini hallucinating more or fewer sessions than the strictly requested integer.

---

#### Phase 3: Theory & Practical Session Content Delivery & Presenter Mode
- **Objective**: Synthesize verbatim presenter scripts, participant study notes, and laboratory coding materials.
- **Features**:
  - Presenter Script Generator paced for exact session duration (130 wpm).
  - Presenter Teleprompter UI with visual cues (`[EXPLAIN]`, `[PAUSE]`, `[BOARD_WORK]`, `[ASK_STUDENTS]`).
  - Practical Session Generator producing runnable code, expected stdout, common bugs, and challenge exercises.
- **Database Changes**:
  - Tables: `session_contents`.
- **APIs**:
  - Server Actions: `generateSessionContentAction`, `updatePresenterScriptAction`, `fetchSessionMaterialsAction`.
- **UI Changes**:
  - Full-screen Presenter Mode with elapsed timer, font resizing, and student interaction cues.
- **AI Prompts**:
  - `PROMPT-03` (Presenter Script).
  - `PROMPT-04` (Participant Notes).
  - `PROMPT-07` (Practical Session Content).
- **Tests**:
  - Unit: Word count to lecture duration pacing math.
  - AI Validation: Verify code syntax passes linting in configured language/version.
- **Acceptance Criteria**:
  - Presenter script provides verbatim speech for entire session duration.
  - Practical lab code executes with zero syntax errors.
- **Dependencies**: Phase 2.
- **Risks**: Token limit truncation on 3-hour long session scripts (mitigated by chunked section generation).

---

#### Phase 4: Idempotent Session Completion, Email Hub & Assignment Packaging
- **Objective**: Automate the session completion lifecycle with absolute idempotency and real-time student email broadcasts.
- **Features**:
  - One-click "Mark Completed" button protected by database advisory locks and idempotency keys.
  - Background pipeline packaging participant notes into PDF and triggering assignment synthesis.
  - Resend email dispatcher with React Email templates, batching, and webhook delivery tracking.
- **Database Changes**:
  - Tables: `assignments`, `email_logs`.
  - Enums: `assignment_type`, `assignment_status`, `email_status`.
- **APIs**:
  - Server Actions: `completeSessionAction`.
  - Route Handlers: `/api/webhooks/resend`.
- **UI Changes**:
  - Session status badges; email delivery status monitor on Faculty Dashboard.
- **AI Prompts**:
  - `PROMPT-05` (Theory Assignment Generation).
  - `PROMPT-08` (Practical Assignment Generation).
- **Tests**:
  - Concurrency: Simulating 20 simultaneous clicks on "Mark Completed" ensures exactly 1 email batch dispatched.
  - Integration: Resend webhook Svix cryptographic verification test.
- **Acceptance Criteria**:
  - Repeated completion triggers return identical completion timestamps without duplicate side effects.
  - Emails arrive in student inboxes with valid PDF download links within 60 seconds.
- **Dependencies**: Phase 3.
- **Risks**: Mail server throttling on large cohorts (mitigated by 100-recipient batching).

---

#### Phase 5: Theory Assignment Submission & Semantic Rubric Evaluation Engine
- **Objective**: Build the student submission interface and dual-track evaluation engine for theory assignments.
- **Features**:
  - Interactive student assessment interface (MCQs, Match the Following, Scenario paragraph textareas).
  - Deterministic in-memory grading of MCQs and Match pairs.
  - Semantic AI evaluation of scenario answers against explicit conceptual rubrics.
  - Automatic generation of scorecard out of 10.0 with Good Points and Areas to Improve.
- **Database Changes**:
  - Tables: `assignment_submissions`, `evaluations`.
  - Enums: `submission_status`.
- **APIs**:
  - Server Actions: `submitTheoryAssignmentAction`, `overrideGradeAction`.
- **UI Changes**:
  - Student Assignment Submission Portal; Faculty Gradebook & Rubric Inspection Modal.
- **AI Prompts**: `PROMPT-06` (Theory Semantic Rubric Evaluation).
- **Tests**:
  - AI Benchmark: Test evaluation consistency across perfect, flawed, and blank student answers.
  - Security: Verify adversarial prompt injection attempts in student answers are defused and score 0.0.
- **Acceptance Criteria**:
  - Submissions evaluated within 15 seconds.
  - Feedback report lists concrete correct concepts, missing concepts, and qualitative explanations.
- **Dependencies**: Phase 4.
- **Risks**: Non-deterministic scoring variance (mitigated by setting Gemini temperature to 0.0).

---

#### Phase 6: GitHub Code Evaluation & Sandboxed Execution Engine
- **Objective**: Build the secure, air-gapped container runner for automated evaluation of GitHub code submissions.
- **Features**:
  - GitHub App integration validating repository URL, branch, and immutable commit SHA.
  - Pre-flight static AST analyzer blocking dangerous imports (`os.system`, `subprocess`).
  - Ephemeral Docker / gVisor runner executing test cases under strict CPU, memory, and timeout bounds.
  - AI code quality reviewer generating feedback on architecture, readability, and edge cases.
- **Database Changes**: None (uses `assignment_submissions` and `evaluations`).
- **APIs**:
  - Server Actions: `submitPracticalAssignmentAction`, `retryEvaluationAction`.
  - Worker Service: Standalone gVisor execution daemon.
- **UI Changes**:
  - Student GitHub submission form with instant repo validation badge and test result breakdown.
- **AI Prompts**: `PROMPT-09` (Sandboxed Code Review).
- **Tests**:
  - Security: Host escape tests, infinite loop termination tests, memory bomb OOM tests, network socket denial tests.
- **Acceptance Criteria**:
  - Student code is never executed on the web server.
  - Malicious code is cleanly terminated without host disruption.
  - Functional tests and AI review combine to produce an accurate score out of 10.0.
- **Dependencies**: Phase 5.
- **Risks**: Sandbox container cold-start latency (mitigated by pre-warmed container pools).

---

#### Phase 7: Question Bank & Examination Studio
- **Objective**: Implement the reusable question bank and formal examination blueprinting engine.
- **Features**:
  - Tagged Question Bank repository (Subject, Module, Topic, Difficulty, Bloom's Level).
  - Examination Wizard supporting Mid-Term, End-Term, Internal, and Custom exams.
  - Automated question paper synthesis with Bloom's taxonomy distribution and optional questions.
  - Model answer generation and export to pixel-perfect PDF and editable DOCX.
- **Database Changes**:
  - Tables: `question_bank`, `exams`, `exam_questions`.
  - Enums: `bloom_level`, `question_type`, `difficulty_level`, `exam_type`, `exam_status`.
- **APIs**:
  - Server Actions: `createExamAction`, `generateExamPaperAction`, `swapExamQuestionAction`, `approveExamAction`.
  - Route Handlers: `/api/exams/[id]/export/pdf`, `/api/exams/[id]/export/docx`.
- **UI Changes**:
  - Examination Studio with question paper preview, question swap drawer, and Bloom's radar chart.
- **AI Prompts**:
  - `PROMPT-10` (Exam Blueprint & Paper Generation).
  - `PROMPT-11` (Model Answer & Scoring Rubric).
- **Tests**:
  - Unit: Verification of mathematical marks distribution and optional question logic.
  - Integration: PDF generation and DOCX file structure assertions.
- **Acceptance Criteria**:
  - Generated exam paper adheres to faculty Bloom's weighting within $\pm 5\%$.
  - PDF renders cleanly with running headers, footers, and institutional crests.
- **Dependencies**: Phase 2.
- **Risks**: Formatting discrepancies in complex math formulas in DOCX export (mitigated by MathML).

---

#### Phase 8: Participant Portal, Faculty Analytics & Audit Governance
- **Objective**: Complete the end-user portals and institutional governance dashboards.
- **Features**:
  - Participant Portal: Unified dashboard displaying enrolled courses, notes, grades, and submissions.
  - Faculty Command Center: Aggregated cohort performance analytics, grade distributions, and email status.
  - Accreditation Audit Vault: Digital export of curriculum histories, rubrics, and evaluation trails.
- **Database Changes**: None.
- **APIs**:
  - Server Actions: `fetchStudentDashboardAction`, `fetchFacultyCohortAnalyticsAction`, `exportAuditPackageAction`.
- **UI Changes**:
  - Mobile-responsive Student Portal views; Faculty Cohort Analytics charts.
- **AI Prompts**: None.
- **Tests**:
  - E2E: Full user journeys executed with Playwright for both faculty and student personas.
- **Acceptance Criteria**:
  - Dashboards load within 800ms.
  - Audit vault generates complete ZIP archive of course artifacts for accreditation inspectors.
- **Dependencies**: Phases 1 through 7.
- **Risks**: Slow aggregate database queries on large student cohorts (mitigated by read indexes).

---

#### Phase 9: Hardening, Security Penetration Testing & Production Launch
- **Objective**: Perform end-to-end security penetration testing, load testing, and production deployment.
- **Features**:
  - Complete STRIDE security audit and penetration test execution.
  - Simulated high-concurrency load testing (500 simultaneous student submissions).
  - Production infrastructure deployment on Vercel, Supabase, and Fly.io/AWS ECS.
- **Database Changes**: Final index optimizations and vacuum tuning.
- **APIs**: None.
- **UI Changes**: Production error boundaries and offline status indicators.
- **AI Prompts**: None.
- **Tests**:
  - Load Testing: k6 stress test on assignment submission and evaluation queues.
  - Security: Static code analysis with Snyk/Trivy; automated vulnerability scans.
- **Acceptance Criteria**:
  - Zero high or critical security vulnerabilities detected.
  - Application sustains 99.9% uptime under peak simulated exam submission load.
- **Dependencies**: All prior phases.
- **Risks**: Third-party API rate limit bottlenecks under peak stress (mitigated by enterprise quota agreements).
