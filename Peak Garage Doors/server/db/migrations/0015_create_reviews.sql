-- Migration 0015: reviews customers leave on our own site (/review).
--
-- Every review starts as 'pending'. An admin approves it to show it on the home page,
-- or hides it. Hide only spam, fakes, or reviews with private info or bad language:
-- honest bad reviews stay up (the FTC treats hiding them as misleading customers).

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,                    -- shown as first name + last initial, like "Maria G."
  town TEXT,                             -- optional, like "Fountain"
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  email TEXT,                            -- optional, private: never shown on the site
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'hidden')),
  created_at TEXT NOT NULL,
  decided_at TEXT,                       -- when it was approved or hidden
  decided_by TEXT                        -- which admin did it
);

CREATE INDEX reviews_status ON reviews (status, created_at);
