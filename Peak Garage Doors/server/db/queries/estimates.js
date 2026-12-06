// Database queries for estimate requests, like db/queries/*.js in an Express + pg app.
// Differences from pg (Postgres) to D1 (SQLite):
//   pg: await db.query(sql, [a, b])        D1: await db.prepare(sql).bind(a, b).run()
//   pg placeholders: $1, $2                D1 placeholders: ?, ?
//   The database comes from c.env.DB, so each function takes `db` as its first argument.

/** Saves a new estimate request and returns its id. */
export async function createEstimate(
  db,
  { name, phone, email, service, message },
  photoCount,
  createdAt,
) {
  const sql = `
    INSERT INTO estimates
      (name, phone, email, service, message, photo_count, created_at)
    VALUES
      (?, ?, ?, ?, ?, ?, ?)
  `;
  // Empty email/message are saved as NULL (no value) rather than ""
  const result = await db
    .prepare(sql)
    .bind(
      name,
      phone,
      email || null,
      service,
      message || null,
      photoCount,
      createdAt,
    )
    .run();
  return result.meta?.last_row_id ?? null;
}

/** Marks an estimate request as successfully emailed. */
export async function markEstimateEmailed(db, id) {
  const sql = `
    UPDATE estimates
    SET emailed = 1
    WHERE id = ?
  `;
  await db.prepare(sql).bind(id).run();
}

/** Records how many of the estimate's photos were saved in photo storage. */
export async function markPhotosStored(db, id, count) {
  await db.prepare("UPDATE estimates SET photos_stored = ? WHERE id = ?").bind(count, id).run();
}

/**
 * Deletes an estimate request. Quotes and jobs made from it are kept;
 * they just stop pointing to it (all in one transaction).
 */
export async function deleteEstimate(db, id) {
  await db.batch([
    db.prepare("UPDATE quotes SET estimate_id = NULL WHERE estimate_id = ?").bind(id),
    db.prepare("UPDATE jobs SET estimate_id = NULL WHERE estimate_id = ?").bind(id),
    db.prepare("DELETE FROM estimates WHERE id = ?").bind(id),
  ]);
}

// ---- Admin page ----

const ADMIN_COLUMNS = `
  id, name, phone, email, service, message, photo_count, photos_stored, emailed,
  status, notes, created_at, updated_at, updated_by
`;

/** Estimate requests, newest first. Pass a status to see only that stage. */
export async function listEstimates(db, status = null, limit = 200) {
  const sql = `
    SELECT ${ADMIN_COLUMNS}
    FROM estimates
    WHERE (?1 IS NULL OR status = ?1)
    ORDER BY created_at DESC
    LIMIT ?2
  `;
  const { results } = await db.prepare(sql).bind(status, limit).all();
  return results;
}

/** How many requests are in each stage, for example { new: 3, won: 1 }. */
export async function countEstimatesByStatus(db) {
  const sql = `
    SELECT status, COUNT(*) AS count
    FROM estimates
    GROUP BY status
  `;
  const { results } = await db.prepare(sql).all();
  return Object.fromEntries(results.map((r) => [r.status, r.count]));
}

/** One estimate request, or null. */
export async function getEstimate(db, id) {
  const sql = `
    SELECT ${ADMIN_COLUMNS}
    FROM estimates
    WHERE id = ?
  `;
  return db.prepare(sql).bind(id).first();
}

/** Changes only the status (used when a quote is sent, accepted or declined). */
export async function setEstimateStatus(db, id, status, updatedBy) {
  const sql = `
    UPDATE estimates
    SET status = ?, updated_at = ?, updated_by = ?
    WHERE id = ?
  `;
  await db
    .prepare(sql)
    .bind(status, new Date().toISOString(), updatedBy, id)
    .run();
}

/** Saves a new status and notes, and records who made the change and when. */
export async function updateEstimate(db, id, { status, notes }, updatedBy) {
  const sql = `
    UPDATE estimates
    SET status = ?, notes = ?, updated_at = ?, updated_by = ?
    WHERE id = ?
  `;
  await db
    .prepare(sql)
    .bind(status, notes || null, new Date().toISOString(), updatedBy, id)
    .run();
  return getEstimate(db, id);
}
