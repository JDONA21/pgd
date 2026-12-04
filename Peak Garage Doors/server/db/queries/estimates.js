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
