-- Migration 0006: the job schedule.
--
-- One row per scheduled visit. A job can come from a quote or an estimate request
-- (to fill in the customer), or stand on its own (a phone call, a repeat customer).
--
-- Dates and times are stored as Colorado (Mountain) time, the way the team says them:
--   scheduled_date '2026-12-07'   start_time '09:00'   end_time '11:30' (24-hour clock)
-- Every job happens in Colorado Springs, so there's no time zone to convert.

CREATE TABLE jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER REFERENCES quotes (id),
  estimate_id INTEGER REFERENCES estimates (id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  address TEXT,
  work TEXT,          -- what's being done, e.g. "Install 9x7 door and opener"
  scheduled_date TEXT NOT NULL,
  start_time TEXT,    -- empty = time not set yet
  end_time TEXT,
  assigned_to TEXT,   -- a team member's slug from src/data/team.js, e.g. 'joseph'
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'on_the_way', 'in_progress', 'done', 'canceled')),
  notes TEXT,         -- team only: gate code, dog in the yard...
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_at TEXT,
  updated_by TEXT
);

CREATE INDEX jobs_scheduled_date ON jobs (scheduled_date, start_time);
