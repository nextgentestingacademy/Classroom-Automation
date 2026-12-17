-- ==============================================================================
-- Migration: 0001_phase1_subject_wizard_and_documents.sql
-- Description: Subject Wizard Technology Context Fields, Subject Documents, & RLS
-- Specification: /docs/phase1_implementation_plan.md and /docs/04_database_schema.md
-- ==============================================================================

-- 1. ALTER SUBJECTS WITH PRACTICAL TECHNOLOGY CONTEXT
ALTER TABLE subjects
    ADD COLUMN IF NOT EXISTS framework_library VARCHAR(100),
    ADD COLUMN IF NOT EXISTS runtime_compiler VARCHAR(100),
    ADD COLUMN IF NOT EXISTS dev_environment VARCHAR(100),
    ADD COLUMN IF NOT EXISTS technology_config JSONB DEFAULT '{}'::jsonb;

-- 2. ENUMS FOR SUBJECT DOCUMENTS
DO $$ BEGIN
    CREATE TYPE doc_parse_status AS ENUM (
        'UPLOADED',
        'VALIDATING',
        'PROCESSING',
        'PROCESSED',
        'FAILED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE curriculum_module_type AS ENUM (
        'THEORY',
        'PRACTICAL'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. SUBJECT DOCUMENTS TABLE
CREATE TABLE IF NOT EXISTS subject_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    module_type curriculum_module_type NOT NULL DEFAULT 'THEORY',
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size_bytes INT NOT NULL,
    storage_path TEXT NOT NULL,
    parse_status doc_parse_status NOT NULL DEFAULT 'UPLOADED',
    extracted_text TEXT,
    parsed_metadata JSONB DEFAULT '{}'::jsonb,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. INDEXES
CREATE INDEX IF NOT EXISTS idx_subject_documents_subject_module 
    ON subject_documents(subject_id, module_type);

CREATE INDEX IF NOT EXISTS idx_subject_documents_institute 
    ON subject_documents(institute_id);

CREATE INDEX IF NOT EXISTS idx_subject_documents_status 
    ON subject_documents(parse_status);

-- 5. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE subject_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_subject_documents_select ON subject_documents;
CREATE POLICY p_subject_documents_select ON subject_documents
    FOR SELECT
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                -- Institute Admin can see all documents in their institute
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                -- Faculty can see documents for their assigned subjects
                OR (
                    (auth.jwt() ->> 'role') = 'FACULTY' 
                    AND subject_id IN (SELECT id FROM subjects WHERE faculty_id = auth.uid())
                )
            )
        )
    );

DROP POLICY IF EXISTS p_subject_documents_insert ON subject_documents;
CREATE POLICY p_subject_documents_insert ON subject_documents
    FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                OR (
                    (auth.jwt() ->> 'role') = 'FACULTY' 
                    AND subject_id IN (SELECT id FROM subjects WHERE faculty_id = auth.uid())
                )
            )
        )
    );

DROP POLICY IF EXISTS p_subject_documents_update ON subject_documents;
CREATE POLICY p_subject_documents_update ON subject_documents
    FOR UPDATE
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                OR (
                    (auth.jwt() ->> 'role') = 'FACULTY' 
                    AND subject_id IN (SELECT id FROM subjects WHERE faculty_id = auth.uid())
                )
            )
        )
    );

DROP POLICY IF EXISTS p_subject_documents_delete ON subject_documents;
CREATE POLICY p_subject_documents_delete ON subject_documents
    FOR DELETE
    USING (
        (auth.jwt() ->> 'role') = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                (auth.jwt() ->> 'role') = 'INSTITUTE_ADMIN'
                OR (
                    (auth.jwt() ->> 'role') = 'FACULTY' 
                    AND subject_id IN (SELECT id FROM subjects WHERE faculty_id = auth.uid())
                )
            )
        )
    );
