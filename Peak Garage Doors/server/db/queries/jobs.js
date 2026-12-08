// Database queries for the job schedule.

const FIELDS = [
  "quote_id",
  "estimate_id",
  "customer_name",
  "customer_phone",
  "address",
  "work",
  "scheduled_date",
  "start_time",
  "end_time",
  "window_hours",
  "assigned_to",
  "notes",
];

/**
 * Jobs between two dates (both included), in order: by day, then by time.
 * Jobs with no time yet come first in their day. Pass a team slug to see only theirs.
 */
export async function listJobs(db, from, to, assignedTo = null) {
  const sql = `
    SELECT *
    FROM jobs
    WHERE scheduled_date BETWEEN ?1 AND ?2
      AND (?3 IS NULL OR assigned_to = ?3)
    ORDER BY scheduled_date, start_time IS NOT NULL, start_time, id
  `;
  const { results } = await db.prepare(sql).bind(from, to, assignedTo).all();
  return results;
}

/** One job, or null. */
export async function getJob(db, id) {
  return db.prepare("SELECT * FROM jobs WHERE id = ?").bind(id).first();
}

/** Saves a new job and returns it. */
export async function createJob(db, job, createdBy) {
  const columns = [...FIELDS, "created_at", "created_by"];
  const sql = `
    INSERT INTO jobs (${columns.join(", ")})
    VALUES (${columns.map(() => "?").join(", ")})
  `;
  const values = [...FIELDS.map((f) => job[f]), new Date().toISOString(), createdBy];
  const result = await db.prepare(sql).bind(...values).run();
  return getJob(db, result.meta.last_row_id);
}

/** Saves changes to a job and returns it. */
export async function updateJob(db, id, job, updatedBy) {
  const sql = `
    UPDATE jobs
    SET ${FIELDS.map((f) => `${f} = ?`).join(", ")}, updated_at = ?, updated_by = ?
    WHERE id = ?
  `;
  const values = [...FIELDS.map((f) => job[f]), new Date().toISOString(), updatedBy, id];
  await db.prepare(sql).bind(...values).run();
  return getJob(db, id);
}

/** Changes only the status (Scheduled, On the way, Done...). */
export async function setJobStatus(db, id, status, updatedBy) {
  await db
    .prepare("UPDATE jobs SET status = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), updatedBy, id)
    .run();
  return getJob(db, id);
}

/** Removes a job from the schedule. */
export async function deleteJob(db, id) {
  await db.prepare("DELETE FROM jobs WHERE id = ?").bind(id).run();
}

/** Records that we asked the customer for a review (via 'email' or 'text'). */
export async function markReviewRequested(db, id, via, requestedBy) {
  await db
    .prepare(
      "UPDATE jobs SET review_requested_at = ?, review_requested_by = ?, review_requested_via = ? WHERE id = ?",
    )
    .bind(new Date().toISOString(), requestedBy, via, id)
    .run();
  return getJob(db, id);
}
