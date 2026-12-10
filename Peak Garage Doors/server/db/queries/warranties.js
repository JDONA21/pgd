// Database queries for warranties (admin only).
// `items` is stored as JSON text; these functions turn it back into an array.

const parse = (row) => (row ? { ...row, items: JSON.parse(row.items || "[]") } : null);

/** The newest warranties (up to 1,000; plenty for searching in the browser or here). */
export async function listWarranties(db) {
  const { results } = await db
    .prepare("SELECT * FROM warranties ORDER BY id DESC LIMIT 1000")
    .all();
  return results.map(parse);
}

/** One warranty, or null. */
export async function getWarranty(db, id) {
  return parse(await db.prepare("SELECT * FROM warranties WHERE id = ?").bind(id).first());
}

/** The warranty saved for a quote, or null. */
export async function getWarrantyByQuote(db, quoteId) {
  return parse(await db.prepare("SELECT * FROM warranties WHERE quote_id = ?").bind(quoteId).first());
}

/**
 * Saves a warranty. If the quote already has one (two payments finishing at the
 * same moment), nothing new is saved and the existing one is returned.
 * Express + SQL: INSERT ... ON CONFLICT DO NOTHING, then SELECT.
 */
export async function createWarranty(db, w, createdBy) {
  await db
    .prepare(
      `INSERT INTO warranties (quote_id, customer_name, customer_phone, customer_email, customer_address,
         start_date, craftsmanship_months, items, ends_on, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (quote_id) DO NOTHING`,
    )
    .bind(
      w.quote_id,
      w.customer_name,
      w.customer_phone ?? null,
      w.customer_email ?? null,
      w.customer_address ?? null,
      w.start_date,
      w.craftsmanship_months,
      JSON.stringify(w.items),
      w.ends_on,
      new Date().toISOString(),
      createdBy,
    )
    .run();
  return getWarrantyByQuote(db, w.quote_id);
}

/** Saves team notes on a warranty. */
export async function updateWarrantyNotes(db, id, notes) {
  await db.prepare("UPDATE warranties SET notes = ? WHERE id = ?").bind(notes, id).run();
  return getWarranty(db, id);
}

export async function deleteWarranty(db, id) {
  await db.prepare("DELETE FROM warranties WHERE id = ?").bind(id).run();
}
