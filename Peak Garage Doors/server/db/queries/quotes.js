// Database queries for quotes and their lines.
// A quote's lines live in their own table (quote_items), so saving a quote is
// several statements. db.batch([...]) runs them together as one transaction:
// either every statement works, or none of them do (pg: BEGIN ... COMMIT).

const LIST_COLUMNS = `
  id, estimate_id, customer_name, customer_phone, customer_email, customer_address,
  total_cents, status, sent_at, sent_by, created_at, created_by, updated_at, updated_by
`;

/** Statements that replace all lines of a quote with `items`. */
function replaceItems(db, quoteId, items) {
  const insert = db.prepare(`
    INSERT INTO quote_items (quote_id, position, description, price_cents, warranty_months)
    VALUES (?, ?, ?, ?, ?)
  `);
  return [
    db.prepare("DELETE FROM quote_items WHERE quote_id = ?").bind(quoteId),
    ...items.map((item, i) =>
      insert.bind(quoteId, i + 1, item.description, item.price_cents, item.warranty_months ?? null),
    ),
  ];
}

/** Saves a new draft quote with its lines. Returns the new quote. */
export async function createQuote(db, quote, items, createdBy) {
  const now = new Date().toISOString();
  const result = await db
    .prepare(
      `INSERT INTO quotes
        (estimate_id, customer_name, customer_phone, customer_email, customer_address,
         job_description, tax_percent, subtotal_cents, tax_cents, total_cents, deposit_percent, deposit_cents,
         valid_until, notes, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      quote.estimate_id,
      quote.customer_name,
      quote.customer_phone,
      quote.customer_email,
      quote.customer_address,
      quote.job_description,
      quote.tax_percent,
      quote.subtotal_cents,
      quote.tax_cents,
      quote.total_cents,
      quote.deposit_percent,
      quote.deposit_cents,
      quote.valid_until,
      quote.notes,
      now,
      createdBy,
    )
    .run();
  const id = result.meta.last_row_id;
  await db.batch(replaceItems(db, id, items));
  return getQuote(db, id);
}

/** Saves changes to a quote and replaces its lines, all in one transaction. */
export async function updateQuote(db, id, quote, items, updatedBy) {
  const update = db
    .prepare(
      `UPDATE quotes SET
         customer_name = ?, customer_phone = ?, customer_email = ?, customer_address = ?,
         job_description = ?, tax_percent = ?, subtotal_cents = ?, tax_cents = ?, total_cents = ?,
         deposit_percent = ?, deposit_cents = ?,
         valid_until = ?, notes = ?, updated_at = ?, updated_by = ?
       WHERE id = ?`,
    )
    .bind(
      quote.customer_name,
      quote.customer_phone,
      quote.customer_email,
      quote.customer_address,
      quote.job_description,
      quote.tax_percent,
      quote.subtotal_cents,
      quote.tax_cents,
      quote.total_cents,
      quote.deposit_percent,
      quote.deposit_cents,
      quote.valid_until,
      quote.notes,
      new Date().toISOString(),
      updatedBy,
      id,
    );
  await db.batch([update, ...replaceItems(db, id, items)]);
  return getQuote(db, id);
}

/** Quotes, newest first, without their lines. Pass a status to see only that stage. */
export async function listQuotes(db, status = null, limit = 200) {
  const sql = `
    SELECT ${LIST_COLUMNS}
    FROM quotes
    WHERE (?1 IS NULL OR status = ?1)
    ORDER BY created_at DESC
    LIMIT ?2
  `;
  const { results } = await db.prepare(sql).bind(status, limit).all();
  return results;
}

/** How many quotes are in each stage, for example { draft: 2, sent: 5 }. */
export async function countQuotesByStatus(db) {
  const { results } = await db
    .prepare("SELECT status, COUNT(*) AS count FROM quotes GROUP BY status")
    .all();
  return Object.fromEntries(results.map((r) => [r.status, r.count]));
}

/** One quote with its lines in order, or null. */
export async function getQuote(db, id) {
  const quote = await db.prepare("SELECT * FROM quotes WHERE id = ?").bind(id).first();
  if (!quote) return null;
  const { results } = await db
    .prepare(
      `SELECT id, position, description, price_cents, warranty_months
       FROM quote_items
       WHERE quote_id = ?
       ORDER BY position`,
    )
    .bind(id)
    .all();
  return { ...quote, items: results };
}

/** Records that the quote was emailed to the customer. */
export async function markQuoteSent(db, id, sentBy) {
  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE quotes
       SET status = CASE WHEN status = 'draft' THEN 'sent' ELSE status END,
           sent_at = ?, sent_by = ?, updated_at = ?, updated_by = ?
       WHERE id = ?`,
    )
    .bind(now, sentBy, now, sentBy, id)
    .run();
  return getQuote(db, id);
}

/** Changes a quote's stage (for example to accepted). */
export async function setQuoteStatus(db, id, status, updatedBy) {
  await db
    .prepare("UPDATE quotes SET status = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), updatedBy, id)
    .run();
  return getQuote(db, id);
}

/** Deletes a quote and its lines (only drafts are deleted; see the API). */
export async function deleteQuote(db, id) {
  // ON DELETE CASCADE would remove the lines, but deleting them first makes it plain.
  await db.batch([
    db.prepare("DELETE FROM quote_items WHERE quote_id = ?").bind(id),
    db.prepare("DELETE FROM quotes WHERE id = ?").bind(id),
  ]);
}

/** Records that the customer on this quote was asked for a review. */
export async function markQuoteReviewRequested(db, id) {
  await db
    .prepare("UPDATE quotes SET review_requested_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
}

/** Saves a customer email typed when sending an invoice or receipt. */
export async function setQuoteEmail(db, id, email) {
  await db.prepare("UPDATE quotes SET customer_email = ? WHERE id = ?").bind(email, id).run();
}
