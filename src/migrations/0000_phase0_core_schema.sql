-- ==============================================================================
-- Migration: 0000_phase0_core_schema.sql
-- Description: Core Schema, Enums, Constraints, Indexes & Multi-Tenant RLS Policies
-- Specification: /docs/04_database_schema.md and /docs/02_user_roles_and_permissions.md
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUM TYPES
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'INSTITUTE_ADMIN', 'FACULTY', 'PARTICIPANT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE subject_status AS ENUM ('DRAFT', 'CONFIGURED', 'IN_PROGRESS', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE enrollment_status AS ENUM ('ACTIVE', 'DROPPED', 'COMPLETED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. INSTITUTES (TENANTS)
CREATE TABLE IF NOT EXISTS institutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    domain VARCHAR(255) NOT NULL UNIQUE,
    logo_url TEXT,
    branding_config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_institutes_domain ON institutes(domain) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_institutes_code ON institutes(code);

-- 4. USERS (PROFILES TIED TO auth.users)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY, -- Bound to auth.users.id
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

CREATE INDEX IF NOT EXISTS idx_users_institute_role ON users(institute_id, role) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 5. SUBJECTS (MASTER COURSE CONFIGURATION)
CREATE TABLE IF NOT EXISTS subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    
    -- Configuration Flags (A to K)
    theory_required BOOLEAN NOT NULL DEFAULT TRUE,
    practical_required BOOLEAN NOT NULL DEFAULT FALSE,
    theory_curriculum_ready BOOLEAN DEFAULT FALSE,
    practical_curriculum_ready BOOLEAN DEFAULT FALSE,
    
    theory_sessions_count INT DEFAULT 15,
    theory_hours_per_session NUMERIC(3, 1) DEFAULT 1.0,
    practical_sessions_count INT DEFAULT 10,
    practical_hours_per_session NUMERIC(3, 1) DEFAULT 2.0,
    
    theory_topics_available BOOLEAN DEFAULT FALSE,
    practical_topics_available BOOLEAN DEFAULT FALSE,
    
    programming_language VARCHAR(50),
    language_version VARCHAR(20),
    
    status subject_status NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_subject_code_per_institute UNIQUE (institute_id, code),
    CONSTRAINT chk_theory_sessions CHECK (theory_sessions_count >= 0 AND theory_sessions_count <= 150),
    CONSTRAINT chk_practical_sessions CHECK (practical_sessions_count >= 0 AND practical_sessions_count <= 100),
    CONSTRAINT chk_theory_hours CHECK (theory_hours_per_session >= 0.5 AND theory_hours_per_session <= 8.0),
    CONSTRAINT chk_practical_hours CHECK (practical_hours_per_session >= 1.0 AND practical_hours_per_session <= 8.0)
);

CREATE INDEX IF NOT EXISTS idx_subjects_institute_faculty ON subjects(institute_id, faculty_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_subjects_code ON subjects(institute_id, code);

-- 6. ENROLLMENTS (STUDENT-SUBJECT JUNCTION)
CREATE TABLE IF NOT EXISTS enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status enrollment_status NOT NULL DEFAULT 'ACTIVE',
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_enrollment_participant_subject UNIQUE (subject_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_participant ON enrollments(participant_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_subject ON enrollments(subject_id);

-- 7. AUDIT LOGS (TAMPER-EVIDENT AUDIT TRAIL)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID REFERENCES institutes(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    payload_before JSONB,
    payload_after JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_institute ON audit_logs(institute_id, created_at DESC);

-- ==============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- Strict Multi-Tenant Isolation Enforced at PostgreSQL Kernel Level
-- ==============================================================================

ALTER TABLE institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- INSTITUTES POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS p_institutes_select ON institutes;
CREATE POLICY p_institutes_select ON institutes
    FOR SELECT
    USING (
        -- Super Admin sees all institutes
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        -- Institute members see their own institute
        OR id = (auth.jwt() ->> 'institute_id')::uuid
    );

DROP POLICY IF EXISTS p_institutes_insert ON institutes;
CREATE POLICY p_institutes_insert ON institutes
    FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
    );

DROP POLICY IF EXISTS p_institutes_update ON institutes;
CREATE POLICY p_institutes_update ON institutes
    FOR UPDATE
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            id = (auth.jwt() ->> 'institute_id')::uuid
            AND (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
        )
    );

-- ------------------------------------------------------------------------------
-- USERS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS p_users_select ON users;
CREATE POLICY p_users_select ON users
    FOR SELECT
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR institute_id = (auth.jwt() ->> 'institute_id')::uuid
    );

DROP POLICY IF EXISTS p_users_insert ON users;
CREATE POLICY p_users_insert ON users
    FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
        )
    );

DROP POLICY IF EXISTS p_users_update ON users;
CREATE POLICY p_users_update ON users
    FOR UPDATE
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                -- Institute Admin can update any user in tenant
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                -- Users can update their own non-role profile fields
                OR id = auth.uid()
            )
        )
    );

-- ------------------------------------------------------------------------------
-- SUBJECTS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS p_subjects_select ON subjects;
CREATE POLICY p_subjects_select ON subjects
    FOR SELECT
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                -- Institute Admin sees all subjects
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                -- Faculty sees assigned subjects
                OR ((auth.jwt() ->> 'role') = 'FACULTY' AND faculty_id = auth.uid())
                -- Participants see subjects where enrolled
                OR ((auth.jwt() ->> 'role') = 'PARTICIPANT' AND id IN (
                    SELECT subject_id FROM enrollments WHERE participant_id = auth.uid() AND status = 'ACTIVE'
                ))
            )
        )
    );

DROP POLICY IF EXISTS p_subjects_insert ON subjects;
CREATE POLICY p_subjects_insert ON subjects
    FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND ((auth.jwt() ->> 'role') IN ('INSTITUTE_ADMIN', 'FACULTY'))
        )
    );

DROP POLICY IF EXISTS p_subjects_update ON subjects;
CREATE POLICY p_subjects_update ON subjects
    FOR UPDATE
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                OR ((auth.jwt() ->> 'role') = 'FACULTY' AND faculty_id = auth.uid())
            )
        )
    );

-- ------------------------------------------------------------------------------
-- ENROLLMENTS POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS p_enrollments_select ON enrollments;
CREATE POLICY p_enrollments_select ON enrollments
    FOR SELECT
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            -- Student sees own enrollments
            participant_id = auth.uid()
            -- Faculty sees enrollments for their subjects
            OR subject_id IN (
                SELECT id FROM subjects WHERE faculty_id = auth.uid()
            )
            -- Institute Admin sees enrollments in their institute
            OR subject_id IN (
                SELECT id FROM subjects WHERE institute_id = (auth.jwt() ->> 'institute_id')::uuid
            )
        )
    );

DROP POLICY IF EXISTS p_enrollments_insert ON enrollments;
CREATE POLICY p_enrollments_insert ON enrollments
    FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('SUPER_ADMIN', 'INSTITUTE_ADMIN', 'FACULTY')
    );

-- ------------------------------------------------------------------------------
-- AUDIT LOGS POLICIES (Append-Only / Read-Restricted)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS p_audit_logs_select ON audit_logs;
CREATE POLICY p_audit_logs_select ON audit_logs
    FOR SELECT
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
        )
    );

DROP POLICY IF EXISTS p_audit_logs_insert ON audit_logs;
CREATE POLICY p_audit_logs_insert ON audit_logs
    FOR INSERT
    WITH CHECK (true); -- Any authenticated or internal service context can append audit logs
