// Database queries for the price list (admin only).

const FIELDS = ["name", "category", "supplier", "cost_cents", "price_cents", "warranty_months", "notes"];

/** Every item, grouped by category then name. */
export async function listProducts(db) {
  const { results } = await db
    .prepare("SELECT * FROM products ORDER BY category, name COLLATE NOCASE")
    .all();
  return results;
}

/** One item, or null. */
export async function getProduct(db, id) {
  return db.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
}

/** Saves a new item and returns it. */
export async function createProduct(db, product, createdBy) {
  const columns = [...FIELDS, "created_at", "created_by"];
  const row = await db
    .prepare(
      `INSERT INTO products (${columns.join(", ")})
       VALUES (${columns.map(() => "?").join(", ")})
       RETURNING *`,
    )
    .bind(...FIELDS.map((f) => product[f]), new Date().toISOString(), createdBy)
    .first();
  return row;
}

/** Saves changes to an item and returns it. */
export async function updateProduct(db, id, product, updatedBy) {
  const sets = [...FIELDS, "updated_at", "updated_by"].map((f) => `${f} = ?`).join(", ");
  return db
    .prepare(`UPDATE products SET ${sets} WHERE id = ? RETURNING *`)
    .bind(...FIELDS.map((f) => product[f]), new Date().toISOString(), updatedBy, id)
    .first();
}

/** Removes an item. Old quotes keep their own copy of the line, so nothing else changes. */
export async function deleteProduct(db, id) {
  await db.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
}
