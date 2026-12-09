// Database queries for payments on quotes.

/** A quote's payments, oldest first. */
export async function listPayments(db, quoteId) {
  const { results } = await db
    .prepare("SELECT * FROM payments WHERE quote_id = ? ORDER BY paid_at, id")
    .bind(quoteId)
    .all();
  return results;
}

/**
 * Saves a payment. For Stripe payments, a second notice about the same checkout
 * (Stripe can send one twice) is ignored: returns null instead of a payment.
 */
export async function addPayment(db, payment) {
  const result = await db
    .prepare(
      `INSERT INTO payments
         (quote_id, amount_cents, method, kind, stripe_session_id, stripe_method, note, paid_at, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (stripe_session_id) DO NOTHING`,
    )
    .bind(
      payment.quote_id,
      payment.amount_cents,
      payment.method,
      payment.kind,
      payment.stripe_session_id ?? null,
      payment.stripe_method ?? null,
      payment.note ?? null,
      payment.paid_at ?? new Date().toISOString(),
      payment.recorded_by,
    )
    .run();
  if (!result.meta.changes) return null;
  return db.prepare("SELECT * FROM payments WHERE id = ?").bind(result.meta.last_row_id).first();
}

/** How much of a quote has been paid, in cents: { deposit, total }. */
export async function paidTotals(db, quoteId) {
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN kind = 'deposit' THEN amount_cents END), 0) AS deposit,
              COALESCE(SUM(amount_cents), 0) AS total
       FROM payments WHERE quote_id = ?`,
    )
    .bind(quoteId)
    .first();
  return { deposit: row?.deposit ?? 0, total: row?.total ?? 0 };
}

/** One payment, or null. */
export async function getPayment(db, id) {
  return db.prepare("SELECT * FROM payments WHERE id = ?").bind(id).first();
}

/** Deletes a payment that was recorded by mistake. */
export async function deletePayment(db, id) {
  await db.prepare("DELETE FROM payments WHERE id = ?").bind(id).run();
}

/** Gives a quote its random pay-link code (once), and returns it. */
export async function ensurePayToken(db, quoteId) {
  const row = await db.prepare("SELECT pay_token FROM quotes WHERE id = ?").bind(quoteId).first();
  if (row?.pay_token) return row.pay_token;
  // Two random UUIDs without dashes: 64 characters, impossible to guess
  const token = (crypto.randomUUID() + crypto.randomUUID()).replaceAll("-", "");
  await db.prepare("UPDATE quotes SET pay_token = ? WHERE id = ?").bind(token, quoteId).run();
  return token;
}

/** The quote a pay link belongs to, or null. */
export async function getQuoteByPayToken(db, token) {
  return db.prepare("SELECT * FROM quotes WHERE pay_token = ?").bind(token).first();
}
