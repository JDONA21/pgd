-- Which Stripe payment method the customer used: 'card', 'affirm', 'klarna',
-- 'afterpay_clearpay', 'cashapp'... (NULL for payments recorded by hand).
-- Lets the team see at a glance when a customer financed a job.
ALTER TABLE payments ADD COLUMN stripe_method TEXT;
