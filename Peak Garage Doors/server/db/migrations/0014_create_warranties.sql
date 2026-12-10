-- Migration 0014: warranties.
--
-- A price list item can carry its own warranty length (e.g. a spring with 3 years),
-- which is copied onto the quote line when it's added. When a quote is paid in full,
-- a warranty is saved automatically: 1-year craftsmanship plus each line's warranty.

ALTER TABLE products ADD COLUMN warranty_months INTEGER
  CHECK (warranty_months IS NULL OR warranty_months > 0);
ALTER TABLE quote_items ADD COLUMN warranty_months INTEGER
  CHECK (warranty_months IS NULL OR warranty_months > 0);

CREATE TABLE warranties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,      -- shown as W-00001
  -- One warranty per quote. If the quote is ever deleted, the warranty stays.
  quote_id INTEGER UNIQUE REFERENCES quotes (id) ON DELETE SET NULL,
  -- A copy of the customer at the time, so the warranty never changes later
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  customer_address TEXT,
  start_date TEXT NOT NULL,                  -- the day it was paid in full, like 2026-12-09
  craftsmanship_months INTEGER NOT NULL DEFAULT 12,
  items TEXT NOT NULL DEFAULT '[]',          -- JSON: [{ "description": "...", "months": 36 }]
  ends_on TEXT NOT NULL,                     -- when the longest coverage ends (for Active/Expired)
  notes TEXT,                                -- team notes
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL                   -- 'stripe', 'auto' or an admin email
);

CREATE INDEX warranties_created_at ON warranties (created_at);
