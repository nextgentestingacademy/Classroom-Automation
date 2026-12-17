-- ==============================================================================
-- Migration: 0005_phase4a_participant_notes.sql
-- Description: Phase 4A Session Completion, Participant Notes Engine, Document Packaging & Integrity
-- Specification: /docs/04_database_schema.md and Phase 4A Implementation Plan
-- ==============================================================================

-- 1. SESSION COMPLETIONS (Idempotent Milestone Records)
CREATE TABLE IF NOT EXISTS session_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    curriculum_session_id UUID NOT NULL REFERENCES curriculum_sessions(id) ON DELETE CASCADE,
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE RESTRICT,
    finalized_session_content_version_id UUID NOT NULL REFERENCES session_content_versions(id) ON DELETE RESTRICT,
    completed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_completion_session UNIQUE (curriculum_session_id)
);

CREATE INDEX IF NOT EXISTS idx_session_completions_tenant_subject 
    ON session_completions(institute_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_session_completions_session 
    ON session_completions(curriculum_session_id);
CREATE INDEX IF NOT EXISTS idx_session_completions_completed_by 
    ON session_completions(completed_by);

-- 2. PARTICIPANT NOTES (Master per Curriculum Session)
CREATE TABLE IF NOT EXISTS participant_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    curriculum_session_id UUID NOT NULL REFERENCES curriculum_sessions(id) ON DELETE CASCADE,
    session_type curriculum_module_type NOT NULL DEFAULT 'THEORY',
    status session_content_status NOT NULL DEFAULT 'DRAFT',
    current_version_id UUID,
    finalized_version_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_participant_notes_session UNIQUE (curriculum_session_id)
);

CREATE INDEX IF NOT EXISTS idx_participant_notes_tenant_subject 
    ON participant_notes(institute_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_participant_notes_session 
    ON participant_notes(curriculum_session_id);

-- 3. PARTICIPANT NOTE VERSIONS (Immutable Snapshots & Document Artifacts)
CREATE TABLE IF NOT EXISTS participant_note_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_note_id UUID NOT NULL REFERENCES participant_notes(id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL,
    version_major INT NOT NULL DEFAULT 0,
    version_minor INT NOT NULL DEFAULT 1,
    status session_content_status NOT NULL DEFAULT 'DRAFT',
    is_authoritative BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Exact lineage back to source authoritative records
    finalized_session_content_version_id UUID NOT NULL REFERENCES session_content_versions(id) ON DELETE RESTRICT,
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE RESTRICT,
    
    -- Content Snapshots
    content_snapshot JSONB NOT NULL,
    markdown_content TEXT NOT NULL,
    
    -- Document Packaging & Cryptographic Integrity
    document_metadata JSONB DEFAULT '{}'::jsonb,
    checksum VARCHAR(64), -- SHA-256 hash
    validation_findings JSONB DEFAULT '[]'::jsonb,
    quality_score INT DEFAULT 100,
    
    -- AI Governance Metadata
    ai_model VARCHAR(50),
    prompt_id VARCHAR(50),
    prompt_version VARCHAR(20),
    generation_duration_ms INT,
    
    -- Change Detection & Invalidation
    is_stale BOOLEAN NOT NULL DEFAULT FALSE,
    stale_reason TEXT,
    
    -- Ownership & Audit
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    finalized_by UUID REFERENCES users(id) ON DELETE SET NULL,
    finalized_at TIMESTAMPTZ,
    locked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_participant_note_version UNIQUE (participant_note_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_participant_note_versions_note 
    ON participant_note_versions(participant_note_id);
CREATE INDEX IF NOT EXISTS idx_participant_note_versions_session_content 
    ON participant_note_versions(finalized_session_content_version_id);
CREATE INDEX IF NOT EXISTS idx_participant_note_versions_curriculum 
    ON participant_note_versions(curriculum_version_id);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE session_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE participant_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE participant_note_versions ENABLE ROW LEVEL SECURITY;

-- 4.1 Session Completions Isolation
CREATE POLICY p4a_session_completions_tenant_isolation ON session_completions
    FOR ALL
    USING (institute_id = (SELECT institute_id FROM users WHERE id = auth.uid()));

-- 4.2 Participant Notes Isolation
CREATE POLICY p4a_participant_notes_tenant_isolation ON participant_notes
    FOR ALL
    USING (institute_id = (SELECT institute_id FROM users WHERE id = auth.uid()));

-- 4.3 Participant Note Versions Isolation
CREATE POLICY p4a_participant_note_versions_isolation ON participant_note_versions
    FOR ALL
    USING (
        participant_note_id IN (
            SELECT pn.id FROM participant_notes pn
            WHERE pn.institute_id = (SELECT institute_id FROM users WHERE id = auth.uid())
        )
    );
