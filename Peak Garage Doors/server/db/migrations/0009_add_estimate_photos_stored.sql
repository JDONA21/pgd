-- Migration 0009: how many of an estimate's photos are saved in photo storage (R2).
-- photo_count is how many the customer sent; photos_stored is how many can be shown
-- on the admin page. Requests from before photo storage keep 0 (photos are only in the email).

ALTER TABLE estimates ADD COLUMN photos_stored INTEGER NOT NULL DEFAULT 0;
