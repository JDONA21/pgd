-- Migration 0007: material orders (doors, openers, parts ordered from suppliers).
--
-- Each order shows on the schedule on the day it's expected to arrive, and the
-- daily reminder email (workers/reminders) warns the team the day before and the day of.
-- Dates are Colorado dates like '2027-01-15'.

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER REFERENCES quotes (id),
  job_id INTEGER REFERENCES jobs (id),
  customer_name TEXT,   -- who it's for (empty for shop stock)
  item TEXT NOT NULL,   -- what was ordered, e.g. "Clopay 9x7 Gallery steel door, white"
  supplier TEXT,        -- who it's from / where to pick it up
  order_number TEXT,    -- the supplier's order or PO number
  ordered_date TEXT,
  expected_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ordered'
    CHECK (status IN ('ordered', 'arrived', 'picked_up', 'canceled')),
  notes TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_at TEXT,
  updated_by TEXT
);

CREATE INDEX orders_expected_date ON orders (expected_date);
