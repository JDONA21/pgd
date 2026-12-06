// Database queries for material orders.

const FIELDS = [
  "quote_id",
  "job_id",
  "customer_name",
  "item",
  "supplier",
  "order_number",
  "ordered_date",
  "expected_date",
  "notes",
];

/**
 * Orders expected between two dates (both included), soonest first.
 * Pass a status (like 'ordered') to see only those.
 */
export async function listOrders(db, from, to, status = null) {
  const sql = `
    SELECT *
    FROM orders
    WHERE expected_date BETWEEN ?1 AND ?2
      AND (?3 IS NULL OR status = ?3)
    ORDER BY expected_date, id
  `;
  const { results } = await db.prepare(sql).bind(from, to, status).all();
  return results;
}

/** One order, or null. */
export async function getOrder(db, id) {
  return db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first();
}

/** Saves a new order and returns it. */
export async function createOrder(db, order, createdBy) {
  const columns = [...FIELDS, "created_at", "created_by"];
  const sql = `
    INSERT INTO orders (${columns.join(", ")})
    VALUES (${columns.map(() => "?").join(", ")})
  `;
  const values = [...FIELDS.map((f) => order[f]), new Date().toISOString(), createdBy];
  const result = await db.prepare(sql).bind(...values).run();
  return getOrder(db, result.meta.last_row_id);
}

/** Saves changes to an order and returns it. */
export async function updateOrder(db, id, order, updatedBy) {
  const sql = `
    UPDATE orders
    SET ${FIELDS.map((f) => `${f} = ?`).join(", ")}, updated_at = ?, updated_by = ?
    WHERE id = ?
  `;
  const values = [...FIELDS.map((f) => order[f]), new Date().toISOString(), updatedBy, id];
  await db.prepare(sql).bind(...values).run();
  return getOrder(db, id);
}

/** Changes only the status (Ordered, Arrived, Picked up...). */
export async function setOrderStatus(db, id, status, updatedBy) {
  await db
    .prepare("UPDATE orders SET status = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), updatedBy, id)
    .run();
  return getOrder(db, id);
}

/** Deletes an order. */
export async function deleteOrder(db, id) {
  await db.prepare("DELETE FROM orders WHERE id = ?").bind(id).run();
}
