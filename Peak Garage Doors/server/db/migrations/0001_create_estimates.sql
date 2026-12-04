-- Migration 0001: the estimates table.
--
-- Migrations are numbered SQL files. Wrangler runs each one exactly once, in order,
-- and remembers which have run. Unlike db/schema.sql in the capstone, they never
-- DROP tables, so saved leads are never wiped. To change the table later, add a
-- new file (0002_...sql) instead of editing this one.
--
-- D1 is SQLite, so a few things differ from Postgres:
--   Postgres: id SERIAL PRIMARY KEY      SQLite: id INTEGER PRIMARY KEY AUTOINCREMENT
--   Postgres: BOOLEAN                    SQLite: INTEGER, 0 = false, 1 = true
--   Dates are stored as ISO text, for example 2026-12-03T21:15:00.000Z (UTC)

CREATE TABLE estimates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service TEXT NOT NULL,
  message TEXT,
  photo_count INTEGER NOT NULL DEFAULT 0 CHECK (photo_count >= 0),
  emailed INTEGER NOT NULL DEFAULT 0 CHECK (emailed IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'quoted', 'won', 'lost')),
  created_at TEXT NOT NULL
);

-- Newest-first lists (the future admin page) stay fast as requests pile up
CREATE INDEX estimates_created_at ON estimates (created_at);
