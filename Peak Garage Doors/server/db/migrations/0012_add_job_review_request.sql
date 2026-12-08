-- Remembers when we asked a customer for a review, so nobody asks twice.
-- review_requested_via: 'email' or 'text'
ALTER TABLE jobs ADD COLUMN review_requested_at TEXT;
ALTER TABLE jobs ADD COLUMN review_requested_by TEXT;
ALTER TABLE jobs ADD COLUMN review_requested_via TEXT;

-- Quotes too: the review email goes out on its own once a quote is paid in full.
ALTER TABLE quotes ADD COLUMN review_requested_at TEXT;
