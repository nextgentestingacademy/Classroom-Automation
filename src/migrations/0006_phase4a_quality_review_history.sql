-- Phase 4A Enhancement: Immutable Curriculum Quality Review History
-- Stores every automatic, manual, and initial curriculum quality review result
-- with UTC timestamps, content hash, finding lifecycle snapshots, and audit metadata.

DO $$ BEGIN
  CREATE TYPE quality_review_trigger AS ENUM ('AUTOMATIC', 'MANUAL', 'INITIAL_GENERATION');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE quality_review_status AS ENUM ('COMPLETED', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS curriculum_quality_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
  curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
  curriculum_version_number VARCHAR(20) NOT NULL,
  content_hash VARCHAR(64) NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  trigger quality_review_trigger NOT NULL DEFAULT 'MANUAL',
  status quality_review_status NOT NULL DEFAULT 'COMPLETED',
  deterministic_valid BOOLEAN NOT NULL DEFAULT FALSE,
  deterministic_errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  deterministic_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  error_count INTEGER NOT NULL DEFAULT 0,
  warning_count INTEGER NOT NULL DEFAULT 0,
  info_count INTEGER NOT NULL DEFAULT 0,
  ai_audit_status VARCHAR(30) NOT NULL DEFAULT 'NOT_AVAILABLE',
  findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolved_findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  error_message TEXT,
  duration_ms INTEGER
);

CREATE INDEX IF NOT EXISTS idx_quality_reviews_curriculum
  ON curriculum_quality_reviews (curriculum_id, reviewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_quality_reviews_version
  ON curriculum_quality_reviews (curriculum_version_id, reviewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_quality_reviews_tenant_subject
  ON curriculum_quality_reviews (institute_id, subject_id);

-- Enforce immutability: historical quality review rows cannot be updated
CREATE OR REPLACE FUNCTION prevent_quality_review_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'curriculum_quality_reviews records are immutable and cannot be updated';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_quality_reviews_immutable ON curriculum_quality_reviews;
CREATE TRIGGER trg_quality_reviews_immutable
  BEFORE UPDATE ON curriculum_quality_reviews
  FOR EACH ROW
  EXECUTE FUNCTION prevent_quality_review_mutation();
