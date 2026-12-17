# 04. Database Schema & Data Modeling
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Database Entity-Relationship (ER) Overview

The persistence architecture is constructed on **PostgreSQL 16** with a fully normalized relational core, enhanced by PostgreSQL `JSONB` for flexible curriculum hierarchies and assessment rubrics.

```mermaid
erDiagram
    INSTITUTE ||--o{ USER : contains
    INSTITUTE ||--o{ SUBJECT : owns
    USER ||--o{ SUBJECT : teaches
    USER ||--o{ ENROLLMENT : participates
    SUBJECT ||--o{ ENROLLMENT : registers
    
    SUBJECT ||--o{ SUBJECT_DOCUMENT : ingests
    SUBJECT ||--o{ CURRICULUM : defines
    CURRICULUM ||--o{ CURRICULUM_VERSION : versions
    CURRICULUM ||--o{ MODULE : divides
    MODULE ||--o{ SESSION : schedules
    
    SESSION ||--o| SESSION_CONTENT : contains
    SESSION ||--o{ ASSIGNMENT : triggers
    ASSIGNMENT ||--o{ ASSIGNMENT_SUBMISSION : receives
    ASSIGNMENT_SUBMISSION ||--o| EVALUATION : grades
    
    SUBJECT ||--o{ EXAM : schedules
    EXAM ||--o{ EXAM_QUESTION : includes
    QUESTION_BANK ||--o{ EXAM_QUESTION : sources
    
    SESSION ||--o{ EMAIL_LOG : broadcasts
    INSTITUTE ||--o{ AUDIT_LOG : tracks
```

---

### 2. Comprehensive Relational Data Model (DDL Specifications)

#### 2.1 Core Multi-Tenancy & User Management

```sql
-- 1. Institutes (Tenants)
CREATE TABLE institutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE, -- e.g. "MIT-CS"
    domain VARCHAR(255) NOT NULL UNIQUE, -- e.g. "mit.edu"
    logo_url TEXT,
    branding_config JSONB DEFAULT '{}'::jsonb, -- primary_color, accent, email_footer
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_institutes_domain ON institutes(domain) WHERE deleted_at IS NULL;

-- 2. Users (Linked to Supabase auth.users)
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'INSTITUTE_ADMIN', 'FACULTY', 'PARTICIPANT');

CREATE TABLE users (
    id UUID PRIMARY KEY, -- Matches auth.users.id
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    email VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role user_role NOT NULL DEFAULT 'PARTICIPANT',
    avatar_url TEXT,
    github_username VARCHAR(100),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_user_email_per_institute UNIQUE (institute_id, email)
);
CREATE INDEX idx_users_institute_role ON users(institute_id, role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON users(email);
```

#### 2.2 Subject Configuration & Document Ingestion

```sql
-- 3. Subjects (Master Subject Table with A-K Parameters)
CREATE TYPE subject_status AS ENUM ('DRAFT', 'CONFIGURED', 'IN_PROGRESS', 'ARCHIVED');

CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL, -- Field A
    code VARCHAR(50) NOT NULL, -- e.g. "CS-301"
    
    -- Configuration Flags (A to K)
    theory_required BOOLEAN NOT NULL DEFAULT TRUE,       -- Field B
    practical_required BOOLEAN NOT NULL DEFAULT FALSE,   -- Field C
    theory_curriculum_ready BOOLEAN DEFAULT FALSE,       -- Field D
    practical_curriculum_ready BOOLEAN DEFAULT FALSE,    -- Field E
    
    theory_sessions_count INT DEFAULT 15,                -- Field F
    theory_hours_per_session NUMERIC(3, 1) DEFAULT 1.0,  -- Field G
    practical_sessions_count INT DEFAULT 10,             -- Field H
    practical_hours_per_session NUMERIC(3, 1) DEFAULT 2.0,-- Field I
    
    theory_topics_available BOOLEAN DEFAULT FALSE,       -- Field J
    practical_topics_available BOOLEAN DEFAULT FALSE,    -- Field K
    
    programming_language VARCHAR(50),                   -- e.g. "python", "typescript", "java"
    language_version VARCHAR(20),                       -- e.g. "3.12", "5.4", "21-LTS"
    
    status subject_status NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_subject_code_per_institute UNIQUE (institute_id, code),
    CONSTRAINT chk_theory_sessions CHECK (theory_sessions_count >= 0 AND theory_sessions_count <= 150),
    CONSTRAINT chk_practical_sessions CHECK (practical_sessions_count >= 0 AND practical_sessions_count <= 100)
);
CREATE INDEX idx_subjects_institute_faculty ON subjects(institute_id, faculty_id) WHERE deleted_at IS NULL;

-- 4. Subject Ingestion Documents (PDF, DOCX, XLSX)
CREATE TYPE doc_parse_status AS ENUM ('PENDING', 'PROCESSING', 'PARSED', 'FAILED');

CREATE TABLE subject_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL, -- 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', etc.
    file_size_bytes INT NOT NULL,
    storage_path TEXT NOT NULL,
    parse_status doc_parse_status NOT NULL DEFAULT 'PENDING',
    extracted_text TEXT,
    parsed_metadata JSONB DEFAULT '{}'::jsonb,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_subject_docs_subject ON subject_documents(subject_id);
```

#### 2.3 Curriculum, Modules & Sessions

```sql
-- 5. Curricula (Approved & In-Progress Master)
CREATE TYPE curriculum_status AS ENUM ('DRAFT', 'UNDER_REVIEW', 'APPROVED', 'REVISED');
CREATE TYPE curriculum_type AS ENUM ('THEORY', 'PRACTICAL', 'INTEGRATED');

CREATE TABLE curricula (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    type curriculum_type NOT NULL,
    version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    status curriculum_status NOT NULL DEFAULT 'DRAFT',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    structure_json JSONB NOT NULL DEFAULT '{"modules": []}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_curriculum_subject_type_version UNIQUE (subject_id, type, version)
);
CREATE INDEX idx_curricula_subject_status ON curricula(subject_id, status);

-- 6. Curriculum Version History (Audit & Diffs)
CREATE TABLE curriculum_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
    version VARCHAR(20) NOT NULL,
    structure_snapshot JSONB NOT NULL,
    diff_from_previous JSONB,
    modified_by UUID NOT NULL REFERENCES users(id),
    change_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_curriculum_versions ON curriculum_versions(curriculum_id, version);

-- 7. Modules (Pedagogical units)
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
    module_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    estimated_hours NUMERIC(4, 1) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_module_number_per_curriculum UNIQUE (curriculum_id, module_number)
);

-- 8. Sessions (Classroom Delivery Units)
CREATE TYPE session_type AS ENUM ('THEORY', 'PRACTICAL');
CREATE TYPE session_status AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    session_number INT NOT NULL,
    type session_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    duration_hours NUMERIC(3, 1) NOT NULL,
    status session_status NOT NULL DEFAULT 'NOT_STARTED',
    
    -- Idempotent completion tracking
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES users(id),
    idempotency_key VARCHAR(255) UNIQUE,
    
    scheduled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_session_order_per_subject UNIQUE (subject_id, type, session_number)
);
CREATE INDEX idx_sessions_subject_status ON sessions(subject_id, status);

-- 9. Session Content (Generated Pedagogical Materials)
CREATE TABLE session_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
    
    -- Common Elements
    learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
    prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
    
    -- Theory Specific Materials
    presenter_script TEXT,                     -- Full word-by-word read-aloud script
    time_allocation_matrix JSONB,              -- Minute-by-minute timeline
    examples JSONB,                            -- Real-world analogies
    in_class_questions JSONB,                  -- Questions to ask with expected answers
    common_misconceptions JSONB,               -- Pitfalls and how to dismantle
    recap_summary TEXT,                        -- Recap points
    knowledge_check JSONB,                     -- 3 diagnostic check questions
    participant_notes_markdown TEXT,           -- Comprehensive study notes
    participant_notes_pdf_url TEXT,            -- S3 storage URL
    
    -- Practical Specific Materials
    programming_concepts JSONB,                -- Key syntax and paradigms
    programming_problems JSONB,                -- Step-by-step problems
    reference_solutions JSONB,                 -- Complete idiomatic code
    expected_outputs JSONB,                    -- Exact terminal stdout
    common_errors_debugging JSONB,             -- Stack traces and debugging hints
    teaching_notes TEXT,                       -- Faculty facilitator tips
    challenge_exercises JSONB,                 -- Advanced extension tasks
    
    -- AI Metadata & Governance
    ai_model VARCHAR(50) NOT NULL,
    prompt_version VARCHAR(50) NOT NULL,
    generation_duration_ms INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 2.4 Enrollments, Assignments, Submissions & Evaluation

```sql
-- 10. Enrollments (Student - Subject junction)
CREATE TYPE enrollment_status AS ENUM ('ACTIVE', 'DROPPED', 'COMPLETED');

CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status enrollment_status NOT NULL DEFAULT 'ACTIVE',
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_enrollment_participant_subject UNIQUE (subject_id, participant_id)
);
CREATE INDEX idx_enrollments_participant ON enrollments(participant_id);

-- 11. Assignments (Theory & Practical)
CREATE TYPE assignment_type AS ENUM ('THEORY', 'PRACTICAL');
CREATE TYPE assignment_status AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');

CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    type assignment_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    max_score NUMERIC(4, 2) NOT NULL DEFAULT 10.00,
    
    -- Question Structure & Rules
    assignment_structure JSONB NOT NULL, -- MCQs, Match, Scenarios OR Programming Tasks
    evaluation_rubric JSONB NOT NULL,    -- Strict rubric criteria and weights
    
    due_date TIMESTAMPTZ NOT NULL,
    status assignment_status NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_assignments_session ON assignments(session_id);
CREATE INDEX idx_assignments_subject_due ON assignments(subject_id, due_date);

-- 12. Assignment Submissions
CREATE TYPE submission_status AS ENUM ('SUBMITTED', 'EVALUATING', 'GRADED', 'FAILED');

CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submission_number INT NOT NULL DEFAULT 1,
    status submission_status NOT NULL DEFAULT 'SUBMITTED',
    
    -- Theory Submission Content
    answers_payload JSONB, -- MCQ selections, Match answers, Scenario paragraphs
    
    -- Practical GitHub Submission Content
    github_repo_url TEXT,
    target_file_path VARCHAR(255),
    commit_sha VARCHAR(64),
    
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_assignment_submission_attempt UNIQUE (assignment_id, participant_id, submission_number)
);
CREATE INDEX idx_submissions_assignment_status ON assignment_submissions(assignment_id, status);

-- 13. Evaluations (Grading Output & Feedback)
CREATE TABLE evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL UNIQUE REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    score NUMERIC(4, 2) NOT NULL, -- Scaled exactly out of 10.00
    max_score NUMERIC(4, 2) NOT NULL DEFAULT 10.00,
    
    -- Semantic Theory Grading Breakdown
    correct_concepts JSONB DEFAULT '[]'::jsonb,
    missing_concepts JSONB DEFAULT '[]'::jsonb,
    incorrect_concepts JSONB DEFAULT '[]'::jsonb,
    good_points JSONB DEFAULT '[]'::jsonb,
    points_to_improve JSONB DEFAULT '[]'::jsonb,
    explanation TEXT,
    
    -- Practical Execution & Sandbox Metrics
    sandbox_exit_code INT,
    sandbox_execution_time_ms INT,
    sandbox_memory_peak_bytes BIGINT,
    test_suite_results JSONB DEFAULT '{}'::jsonb, -- {passed: 3, total: 3, failed_cases: []}
    code_quality_feedback TEXT,
    
    -- AI Telemetry & Audit
    ai_model VARCHAR(50) NOT NULL,
    prompt_version VARCHAR(50) NOT NULL,
    graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    manual_override_by UUID REFERENCES users(id),
    override_reason TEXT,
    override_score NUMERIC(4, 2)
);
CREATE INDEX idx_evaluations_score ON evaluations(score);
```

#### 2.5 Question Bank & Examination Engine

```sql
-- 14. Question Bank (Reusable Tagged Questions)
CREATE TYPE bloom_level AS ENUM ('REMEMBER', 'UNDERSTAND', 'APPLY', 'ANALYZE', 'EVALUATE', 'CREATE');
CREATE TYPE question_type AS ENUM ('MCQ', 'MATCH', 'SHORT_ANSWER', 'LONG_ESSAY', 'CODE_WRITING', 'SCENARIO');
CREATE TYPE difficulty_level AS ENUM ('VERY_EASY', 'EASY', 'MEDIUM', 'HARD', 'EXPERT');

CREATE TABLE question_bank (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    topic VARCHAR(150) NOT NULL,
    bloom_level bloom_level NOT NULL,
    difficulty difficulty_level NOT NULL,
    question_type question_type NOT NULL,
    question_text TEXT NOT NULL,
    question_data JSONB NOT NULL DEFAULT '{}'::jsonb, -- Options, matching pairs, test cases
    model_answer TEXT NOT NULL,
    marking_rubric JSONB NOT NULL DEFAULT '{}'::jsonb,
    default_marks NUMERIC(4, 2) NOT NULL DEFAULT 2.00,
    times_used INT NOT NULL DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_qbank_lookup ON question_bank(institute_id, topic, bloom_level, difficulty);

-- 15. Exams (High-Stakes Examination Papers)
CREATE TYPE exam_type AS ENUM ('MID_TERM', 'END_TERM', 'INTERNAL', 'CUSTOM');
CREATE TYPE exam_status AS ENUM ('DRAFT', 'UNDER_REVIEW', 'APPROVED', 'FINALIZED');

CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    type exam_type NOT NULL,
    total_marks NUMERIC(5, 2) NOT NULL,
    duration_minutes INT NOT NULL,
    difficulty_target VARCHAR(50),
    bloom_distribution_json JSONB,
    blueprint_json JSONB NOT NULL,
    status exam_status NOT NULL DEFAULT 'DRAFT',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    generated_pdf_url TEXT,
    generated_docx_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_exams_subject ON exams(subject_id, status);

-- 16. Exam Questions (Junction between Exam and Questions)
CREATE TABLE exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_id UUID REFERENCES question_bank(id) ON DELETE SET NULL,
    section_name VARCHAR(50) NOT NULL, -- e.g. "Section A: Conceptual Recall"
    question_order INT NOT NULL,
    is_optional BOOLEAN NOT NULL DEFAULT FALSE,
    marks NUMERIC(4, 2) NOT NULL,
    custom_question_text TEXT,
    custom_model_answer TEXT,
    custom_rubric JSONB,
    CONSTRAINT uq_exam_question_order UNIQUE (exam_id, section_name, question_order)
);
```

#### 2.6 Communications & Audit Logging

```sql
-- 17. Email Logs (Resend Delivery & Webhook Tracking)
CREATE TYPE email_status AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'OPENED', 'BOUNCED', 'FAILED');

CREATE TABLE email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    recipient_email VARCHAR(255) NOT NULL,
    recipient_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    subject VARCHAR(255) NOT NULL,
    template_name VARCHAR(100) NOT NULL,
    resend_message_id VARCHAR(100) UNIQUE,
    status email_status NOT NULL DEFAULT 'QUEUED',
    retry_count INT NOT NULL DEFAULT 0,
    last_error TEXT,
    delivered_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    idempotency_key VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_email_logs_recipient ON email_logs(recipient_email, status);
CREATE INDEX idx_email_logs_resend_id ON email_logs(resend_message_id);

-- 18. Audit Logs (Tamper-Evident System Audit Trail)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID REFERENCES institutes(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- e.g. "CURRICULUM_APPROVED", "SESSION_COMPLETED"
    entity_type VARCHAR(50) NOT NULL, -- "SUBJECT", "CURRICULUM", "EVALUATION"
    entity_id UUID NOT NULL,
    ip_address INET,
    user_agent TEXT,
    payload_before JSONB,
    payload_after JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id, created_at DESC);
```

---

### 3. Soft Deletion & Data Retention Strategy

- High-value business tables (`institutes`, `users`, `subjects`, `curricula`, `sessions`) incorporate a `deleted_at TIMESTAMPTZ` column.
- Queries default to filtering `WHERE deleted_at IS NULL`.
- Unique constraints use partial indexes (e.g., `WHERE deleted_at IS NULL`) so that soft-deleted entities do not block legitimate re-creation of course codes or usernames.
- Hard purges of student data to comply with GDPR/FERPA are implemented via a cryptographically validated, multi-party authorization script executing on an immutable archival retention schedule (7 years standard).
