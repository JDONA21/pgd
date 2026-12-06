-- Migration 0005: a short description of the whole job, shown at the top of the quote.
-- For example: "Replace single-car door with an insulated steel door and new opener."

ALTER TABLE quotes ADD COLUMN job_description TEXT;
