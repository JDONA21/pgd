-- Migration 0002: notes on each estimate, and who changed it last.
-- Adds columns to the existing table; every saved estimate is kept.
-- (SQLite: one column per ALTER TABLE statement.)

ALTER TABLE estimates ADD COLUMN notes TEXT;
ALTER TABLE estimates ADD COLUMN updated_at TEXT;
ALTER TABLE estimates ADD COLUMN updated_by TEXT;
