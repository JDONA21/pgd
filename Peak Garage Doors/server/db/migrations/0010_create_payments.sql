-- Migration 0010: payments.
--
-- Every payment on a quote: the online deposit through Stripe, or one the team
-- records by hand (Zelle, Venmo, cash, check). Card numbers are never stored
-- anywhere on the site: Stripe handles the card, and only tells us it was paid.
--
-- quotes.pay_token is a long random code used in the "Pay deposit" link in the
-- quote email, so the link can't be guessed from the quote number.

ALTER TABLE quotes ADD COLUMN pay_token TEXT;
CREATE UNIQUE INDEX quotes_pay_token ON quotes (pay_token);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER NOT NULL REFERENCES quotes (id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  method TEXT NOT NULL
    CHECK (method IN ('stripe', 'zelle', 'venmo', 'cash', 'check', 'cashapp', 'other')),
  kind TEXT NOT NULL DEFAULT 'deposit' CHECK (kind IN ('deposit', 'balance', 'other')),
  -- Stripe's checkout session id: the same payment can never be recorded twice
  stripe_session_id TEXT UNIQUE,
  note TEXT,
  paid_at TEXT NOT NULL,
  recorded_by TEXT NOT NULL  -- an admin's email, or 'stripe'
);

CREATE INDEX payments_quote_id ON payments (quote_id);
