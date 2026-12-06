-- Migration 0004: the job address on a quote, and the deposit as a percent.
-- The deposit is a percent of the total (50% unless changed), due when the
-- customer approves. deposit_cents keeps the dollar amount it works out to.

ALTER TABLE quotes ADD COLUMN customer_address TEXT;
ALTER TABLE quotes ADD COLUMN deposit_percent REAL NOT NULL DEFAULT 50
  CHECK (deposit_percent >= 0 AND deposit_percent <= 100);
