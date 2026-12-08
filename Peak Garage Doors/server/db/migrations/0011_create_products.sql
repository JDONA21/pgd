-- Migration 0011: the price list (doors, openers, springs, parts, labor).
--
-- Team only. cost_cents is what Peak pays the supplier; price_cents is what the
-- customer is charged. Only the name and selling price are ever copied onto a quote
-- (quote_items keeps its own copy, so changing a price later never changes old quotes).

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,              -- shows on the quote line, e.g. "Amarr Hampton 9x7 insulated, white"
  category TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN ('doors', 'openers', 'springs', 'parts', 'labor', 'other')),
  supplier TEXT,                   -- e.g. Amarr, Westwinds (DoorLink)
  cost_cents INTEGER CHECK (cost_cents IS NULL OR cost_cents >= 0),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  notes TEXT,                      -- team notes, never shown to customers
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_at TEXT,
  updated_by TEXT
);

CREATE INDEX products_category ON products (category, name);
