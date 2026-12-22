-- Restores the columns behind "Applying for a Position" (profile Documents and Legal tabs).
-- They were first added by migrations 20260929_051 and 20260930_052, whose files were lost in
-- merge 359e6fb (2026-11-09). Databases that ran those already have the columns: nothing changes there.
-- Run BEFORE deploying the code: the registry completion query reads these columns.
-- Safe to run more than once. No existing data is changed.
BEGIN;

ALTER TABLE third_level_official_masterlist
  ADD COLUMN IF NOT EXISTS is_applying_for_position BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS wes_binary_id UUID,
  ADD COLUMN IF NOT EXISTS cv_binary_id UUID,
  ADD COLUMN IF NOT EXISTS deped_clearance_binary_id UUID,
  ADD COLUMN IF NOT EXISTS sandiganbayan_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS nbi_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS csc_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS ombudsman_clearance_binary_id VARCHAR;

ALTER TABLE third_level_officials_profiling_application
  ADD COLUMN IF NOT EXISTS is_applying_for_position BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS wes_binary_id UUID,
  ADD COLUMN IF NOT EXISTS cv_binary_id UUID,
  ADD COLUMN IF NOT EXISTS deped_clearance_binary_id UUID,
  ADD COLUMN IF NOT EXISTS sandiganbayan_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS nbi_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS csc_clearance_binary_id VARCHAR,
  ADD COLUMN IF NOT EXISTS ombudsman_clearance_binary_id VARCHAR;

COMMIT;

-- Rollback: revert the code only. Do NOT drop these columns: on databases that ran 051/052
-- they hold the references to files officials already uploaded.
