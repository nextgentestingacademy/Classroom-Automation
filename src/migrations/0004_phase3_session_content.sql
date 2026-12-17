-- ==============================================================================
-- Migration: 0004_phase3_session_content.sql
-- Description: Phase 3 Session Content Engine, Presenter Mode, Theory Scripts, & Practical Demonstrations
-- Specification: /docs/04_database_schema.md and Phase 3 Implementation Plan
-- ==============================================================================

-- 1. ENUMS
DO $$ BEGIN
    CREATE TYPE session_content_status AS ENUM (
        'DRAFT',
        'GENERATING',
        'VALIDATING',
        'READY_FOR_REVIEW',
        'FINALIZED',
        'ARCHIVED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE content_review_status AS ENUM (
        'UP_TO_DATE',
        'CONTENT_REVIEW_REQUIRED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE session_section_type AS ENUM (
        'OPENING',
        'LEARNING_OUTCOMES',
        'TOPIC_INTRO',
        'CONCEPT_EXPLANATION',
        'EXAMPLE',
        'INTERACTION_QA',
        'CLARIFICATION_MISCONCEPTION',
        'PRACTICAL_DEMO',
        'ACTIVITY',
        'RECAP',
        'KNOWLEDGE_CHECK',
        'SUMMARY',
        'CLOSING'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE practical_activity_type AS ENUM (
        'PROGRAMMING',
        'TOOL_NON_PROGRAMMING'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE problem_difficulty AS ENUM (
        'VERY_EASY',
        'EASY',
        'MEDIUM',
        'HARD'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. SESSION CONTENTS (Master per Curriculum Session)
CREATE TABLE IF NOT EXISTS session_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    curriculum_session_id UUID NOT NULL REFERENCES curriculum_sessions(id) ON DELETE CASCADE,
    session_type curriculum_module_type NOT NULL DEFAULT 'THEORY',
    status session_content_status NOT NULL DEFAULT 'DRAFT',
    current_version_id UUID,
    finalized_version_id UUID,
    
    -- Phase 4 readiness hook (session completion tracking)
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_content_session UNIQUE (curriculum_session_id)
);

CREATE INDEX IF NOT EXISTS idx_session_contents_tenant_subject 
    ON session_contents(institute_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_session_contents_curriculum_session 
    ON session_contents(curriculum_session_id);

-- 3. SESSION CONTENT VERSIONS (Immutable Audit Snapshots)
CREATE TABLE IF NOT EXISTS session_content_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_content_id UUID NOT NULL REFERENCES session_contents(id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL,
    version_major INT NOT NULL DEFAULT 0,
    version_minor INT NOT NULL DEFAULT 1,
    status session_content_status NOT NULL DEFAULT 'DRAFT',
    is_authoritative BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Linkage to Authoritative Curriculum Version for change detection
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE RESTRICT,
    review_status content_review_status NOT NULL DEFAULT 'UP_TO_DATE',
    review_reason TEXT,
    
    total_planned_minutes INT NOT NULL,
    structure_snapshot JSONB NOT NULL,
    validation_findings JSONB DEFAULT '[]'::jsonb,
    quality_score INT DEFAULT 100,
    
    -- AI Governance Metadata
    ai_model VARCHAR(50),
    prompt_id VARCHAR(50),
    prompt_version VARCHAR(20),
    generation_duration_ms INT,
    
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    finalized_by UUID REFERENCES users(id) ON DELETE SET NULL,
    finalized_at TIMESTAMPTZ,
    locked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_content_version UNIQUE (session_content_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_session_content_versions_content 
    ON session_content_versions(session_content_id);
CREATE INDEX IF NOT EXISTS idx_session_content_versions_curriculum 
    ON session_content_versions(curriculum_version_id);

-- 4. THEORY CONTENT SECTIONS (Relational Breakdown for Presenter View)
CREATE TABLE IF NOT EXISTS theory_content_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_content_version_id UUID NOT NULL REFERENCES session_content_versions(id) ON DELETE CASCADE,
    section_number INT NOT NULL,
    section_type session_section_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    estimated_minutes INT NOT NULL,
    spoken_script TEXT NOT NULL,
    instructor_prompts JSONB DEFAULT '[]'::jsonb,
    expected_responses JSONB DEFAULT '[]'::jsonb,
    misconceptions JSONB DEFAULT '[]'::jsonb,
    board_work TEXT,
    sequence_order INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_theory_section_order UNIQUE (session_content_version_id, sequence_order)
);

CREATE INDEX IF NOT EXISTS idx_theory_sections_version 
    ON theory_content_sections(session_content_version_id);

-- 5. PRACTICAL ACTIVITIES (Demonstrations & Labs)
CREATE TABLE IF NOT EXISTS practical_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_content_version_id UUID NOT NULL REFERENCES session_content_versions(id) ON DELETE CASCADE,
    activity_number INT NOT NULL,
    activity_type practical_activity_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    objective TEXT NOT NULL,
    estimated_minutes INT NOT NULL,
    sequence_order INT NOT NULL,
    
    -- Non-Programming / Tool Specifics
    tool_name VARCHAR(100),
    tool_version VARCHAR(50),
    setup_instructions TEXT,
    step_by_step_procedure JSONB DEFAULT '[]'::jsonb,
    expected_results TEXT,
    troubleshooting_guide JSONB DEFAULT '[]'::jsonb,
    validation_checklist JSONB DEFAULT '[]'::jsonb,
    completion_criteria TEXT,
    instructor_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_practical_activity_order UNIQUE (session_content_version_id, sequence_order)
);

CREATE INDEX IF NOT EXISTS idx_practical_activities_version 
    ON practical_activities(session_content_version_id);

-- 6. PROGRAMMING PROBLEMS (Code Demonstrations & Debugging)
CREATE TABLE IF NOT EXISTS programming_problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    practical_activity_id UUID NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
    problem_number INT NOT NULL,
    difficulty problem_difficulty NOT NULL DEFAULT 'EASY',
    title VARCHAR(255) NOT NULL,
    problem_statement TEXT NOT NULL,
    learning_objective TEXT NOT NULL,
    input_specification TEXT,
    expected_output TEXT NOT NULL,
    constraints TEXT,
    instructor_approach TEXT,
    code TEXT NOT NULL,
    line_by_line_walkthrough JSONB DEFAULT '[]'::jsonb,
    common_errors JSONB DEFAULT '[]'::jsonb,
    debugging_guidance TEXT,
    challenge_extension TEXT,
    instructor_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_programming_problem_order UNIQUE (practical_activity_id, problem_number)
);

CREATE INDEX IF NOT EXISTS idx_programming_problems_activity 
    ON programming_problems(practical_activity_id);

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE session_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_content_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE theory_content_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE practical_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE programming_problems ENABLE ROW LEVEL SECURITY;

-- Service Role full access
CREATE POLICY session_contents_service_role_all ON session_contents
    FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY session_content_versions_service_role_all ON session_content_versions
    FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY theory_content_sections_service_role_all ON theory_content_sections
    FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY practical_activities_service_role_all ON practical_activities
    FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY programming_problems_service_role_all ON programming_problems
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Faculty & Admin tenant-isolated access (Participants are strictly forbidden from presenter scripts)
CREATE POLICY session_contents_faculty_select ON session_contents
    FOR SELECT TO authenticated
    USING (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
    );

CREATE POLICY session_contents_faculty_write ON session_contents
    FOR ALL TO authenticated
    USING (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
    )
    WITH CHECK (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
    );
