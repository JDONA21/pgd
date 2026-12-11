// Database queries for reviews customers leave on our own site.
// (Express + pg version: the same SQL with db.query and $1, $2 placeholders.)

/** Saves a new review as 'pending'. Returns its id. */
export async function createReview(db, r, createdAt) {
  const result = await db
    .prepare(
      `INSERT INTO reviews (name, town, stars, text, email, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(r.name, r.town || null, r.stars, r.text, r.email || null, createdAt)
    .run();
  return result.meta.last_row_id;
}

/** Approved reviews for the home page, newest first. Only the fields that are safe to show. */
export async function listApprovedReviews(db, limit = 12) {
  const { results } = await db
    .prepare(
      `SELECT id, name, town, stars, text, created_at FROM reviews
       WHERE status = 'approved' ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all();
  return results;
}

/** Every review for the admin page (optionally one status), newest first. */
export async function listReviews(db, status = null) {
  const sql = status
    ? "SELECT * FROM reviews WHERE status = ? ORDER BY created_at DESC LIMIT 500"
    : "SELECT * FROM reviews ORDER BY created_at DESC LIMIT 500";
  const stmt = status ? db.prepare(sql).bind(status) : db.prepare(sql);
  const { results } = await stmt.all();
  return results;
}

/** { pending: 2, approved: 5, hidden: 1 } for the admin tabs. */
export async function countReviewsByStatus(db) {
  const { results } = await db
    .prepare("SELECT status, COUNT(*) AS count FROM reviews GROUP BY status")
    .all();
  return Object.fromEntries(results.map((r) => [r.status, r.count]));
}

export async function getReview(db, id) {
  return db.prepare("SELECT * FROM reviews WHERE id = ?").bind(id).first();
}

/** Approves or hides a review (or puts it back to pending) and records who did it. */
export async function setReviewStatus(db, id, status, adminEmail) {
  const decided = status === "pending" ? [null, null] : [new Date().toISOString(), adminEmail];
  await db
    .prepare("UPDATE reviews SET status = ?, decided_at = ?, decided_by = ? WHERE id = ?")
    .bind(status, ...decided, id)
    .run();
  return getReview(db, id);
}

export async function deleteReview(db, id) {
  await db.prepare("DELETE FROM reviews WHERE id = ?").bind(id).run();
}
