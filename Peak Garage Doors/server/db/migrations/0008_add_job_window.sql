-- Migration 0008: arrival windows on jobs.
-- window_hours = 0: start_time is an exact time (end_time, if set, is when the job should finish)
-- window_hours = 1 or 2: the customer gets a 1- or 2-hour arrival window, start_time to end_time

ALTER TABLE jobs ADD COLUMN window_hours INTEGER NOT NULL DEFAULT 0
  CHECK (window_hours IN (0, 1, 2));
