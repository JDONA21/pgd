-- Migration 0003: quotes, and the lines on each quote.
--
-- Two tables, like orders and order_items in a store:
--   quotes       one row per quote (customer, totals, status)
--   quote_items  one row per line on a quote (description + price)
--
-- Money is stored in CENTS as whole numbers ($1,450.00 is 145000). Decimals like
-- 0.1 + 0.2 aren't exact in computers, but whole numbers are, so totals never drift.

CREATE TABLE quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- The website estimate request this quote answers (empty for phone/walk-in customers)
  estimate_id INTEGER REFERENCES estimates (id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  tax_percent REAL NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 20),
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  deposit_cents INTEGER NOT NULL DEFAULT 0 CHECK (deposit_cents >= 0),
  valid_until TEXT, -- a date like 2027-01-04
  notes TEXT,       -- shown to the customer (warranty, timing...)
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'sent', 'accepted', 'declined')),
  sent_at TEXT,
  sent_by TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_at TEXT,
  updated_by TEXT
);

CREATE INDEX quotes_created_at ON quotes (created_at);
CREATE INDEX quotes_estimate_id ON quotes (estimate_id);

CREATE TABLE quote_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- ON DELETE CASCADE: deleting a quote deletes its lines too
  quote_id INTEGER NOT NULL REFERENCES quotes (id) ON DELETE CASCADE,
  position INTEGER NOT NULL, -- order on the quote: 1, 2, 3...
  description TEXT NOT NULL,
  -- Can be negative for a discount line, e.g. "Military discount" -5000
  price_cents INTEGER NOT NULL
);

CREATE INDEX quote_items_quote_id ON quote_items (quote_id);
