-- ==============================================================================
-- Migration: 0002_phase1_practical_technology_refactor.sql
-- Description: Practical Assessment Type Enum & Non-Programming Tool Support
-- ==============================================================================

DO $$ BEGIN
    CREATE TYPE practical_assessment_type AS ENUM (
        'PROGRAMMING',
        'NON_PROGRAMMING',
        'MIXED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE subjects
    ADD COLUMN IF NOT EXISTS practical_assessment_type practical_assessment_type DEFAULT 'PROGRAMMING',
    ADD COLUMN IF NOT EXISTS tool_platform VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tool_version VARCHAR(50),
    ADD COLUMN IF NOT EXISTS environment_requirements TEXT;
