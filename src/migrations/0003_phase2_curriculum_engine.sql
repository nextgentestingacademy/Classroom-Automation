-- ==============================================================================
-- Migration: 0003_phase2_curriculum_engine.sql
-- Description: Phase 2 Curriculum Generation, Versions, Modules, Units, Sessions, Topics, & Learning Outcomes
-- Specification: /docs/04_database_schema.md and Phase 2 Implementation Plan
-- ==============================================================================

-- 1. ENUMS
DO $$ BEGIN
    CREATE TYPE curriculum_status AS ENUM (
        'DRAFT',
        'GENERATING',
        'VALIDATING',
        'READY_FOR_REVIEW',
        'APPROVED',
        'ARCHIVED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE curriculum_scenario AS ENUM (
        'SCENARIO_A',
        'SCENARIO_B',
        'SCENARIO_C'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bloom_level AS ENUM (
        'REMEMBER',
        'UNDERSTAND',
        'APPLY',
        'ANALYZE',
        'EVALUATE',
        'CREATE'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. CURRICULA (Master Table per Subject & Track)
CREATE TABLE IF NOT EXISTS curricula (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    type curriculum_module_type NOT NULL DEFAULT 'THEORY',
    status curriculum_status NOT NULL DEFAULT 'DRAFT',
    current_version_id UUID,
    approved_version_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_curriculum_subject_type UNIQUE (subject_id, type)
);

CREATE INDEX IF NOT EXISTS idx_curricula_tenant_subject 
    ON curricula(institute_id, subject_id);

-- 3. CURRICULUM VERSIONS
CREATE TABLE IF NOT EXISTS curriculum_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL,
    version_major INT NOT NULL DEFAULT 0,
    version_minor INT NOT NULL DEFAULT 1,
    status curriculum_status NOT NULL DEFAULT 'DRAFT',
    is_authoritative BOOLEAN NOT NULL DEFAULT FALSE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    total_sessions INT NOT NULL,
    total_hours NUMERIC(5, 1) NOT NULL,
    generation_scenario curriculum_scenario NOT NULL DEFAULT 'SCENARIO_A',
    source_document_id UUID REFERENCES subject_documents(id) ON DELETE SET NULL,
    ai_model VARCHAR(50),
    prompt_id VARCHAR(50),
    prompt_version VARCHAR(20),
    generation_duration_ms INT,
    structure_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    change_summary TEXT,
    validation_findings JSONB NOT NULL DEFAULT '{"errors":[],"warnings":[],"qualityFindings":[]}'::jsonb,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    locked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_curriculum_version UNIQUE (curriculum_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_curriculum_versions_curriculum 
    ON curriculum_versions(curriculum_id);

-- 4. CURRICULUM MODULES
CREATE TABLE IF NOT EXISTS curriculum_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
    module_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    estimated_hours NUMERIC(4, 1) NOT NULL,
    sequence_order INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_module_number_per_version UNIQUE (curriculum_version_id, module_number)
);

CREATE INDEX IF NOT EXISTS idx_modules_version 
    ON curriculum_modules(curriculum_version_id);

-- 5. CURRICULUM UNITS
CREATE TABLE IF NOT EXISTS curriculum_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES curriculum_modules(id) ON DELETE CASCADE,
    unit_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sequence_order INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_unit_number_per_module UNIQUE (module_id, unit_number)
);

CREATE INDEX IF NOT EXISTS idx_units_module 
    ON curriculum_units(module_id);

-- 6. CURRICULUM SESSIONS
CREATE TABLE IF NOT EXISTS curriculum_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
    module_id UUID NOT NULL REFERENCES curriculum_modules(id) ON DELETE CASCADE,
    unit_id UUID REFERENCES curriculum_units(id) ON DELETE SET NULL,
    session_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    session_type curriculum_module_type NOT NULL DEFAULT 'THEORY',
    duration_hours NUMERIC(3, 1) NOT NULL,
    sequence_order INT NOT NULL,
    prerequisites JSONB DEFAULT '[]'::jsonb,
    pedagogical_notes TEXT,
    source_reference TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_number_per_version UNIQUE (curriculum_version_id, session_number)
);

CREATE INDEX IF NOT EXISTS idx_sessions_version 
    ON curriculum_sessions(curriculum_version_id);
CREATE INDEX IF NOT EXISTS idx_sessions_module 
    ON curriculum_sessions(module_id);

-- 7. CURRICULUM TOPICS
CREATE TABLE IF NOT EXISTS curriculum_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES curriculum_sessions(id) ON DELETE CASCADE,
    unit_id UUID REFERENCES curriculum_units(id) ON DELETE SET NULL,
    topic_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sequence_order INT NOT NULL,
    subtopics JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_topic_per_session UNIQUE (session_id, topic_number)
);

CREATE INDEX IF NOT EXISTS idx_topics_session 
    ON curriculum_topics(session_id);

-- 8. CURRICULUM LEARNING OUTCOMES
CREATE TABLE IF NOT EXISTS curriculum_learning_outcomes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
    session_id UUID REFERENCES curriculum_sessions(id) ON DELETE SET NULL,
    outcome_code VARCHAR(20) NOT NULL,
    description TEXT NOT NULL,
    bloom_level bloom_level DEFAULT 'UNDERSTAND',
    sequence_order INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_outcomes_version 
    ON curriculum_learning_outcomes(curriculum_version_id);
CREATE INDEX IF NOT EXISTS idx_learning_outcomes_session 
    ON curriculum_learning_outcomes(session_id);

-- 9. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE curricula ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_learning_outcomes ENABLE ROW LEVEL SECURITY;

-- Curricula RLS
CREATE POLICY curricula_service_role_all ON curricula
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY curricula_faculty_select ON curricula
    FOR SELECT TO authenticated
    USING (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND (
            EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
            OR status = 'APPROVED'
        )
    );

CREATE POLICY curricula_faculty_write ON curricula
    FOR ALL TO authenticated
    USING (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
    )
    WITH CHECK (
        institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'))
    );
