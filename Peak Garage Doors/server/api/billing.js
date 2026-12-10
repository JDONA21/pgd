// Admin API: /api/admin/billing/...  Invoices and receipts (mounted after requireAdmin).
// An invoice or receipt is a quote seen from the money side:
//   invoice  = still owes something (any status but declined)
//   receipt  = paid in full
//
//   GET  /api/admin/billing?type=invoices|receipts&q=smith   list + search
//   POST /api/admin/billing/:quoteId/email  { to }           email the invoice or receipt
import { Hono } from "hono";
import { getQuote, setQuoteEmail } from "#db/queries/quotes";
import { listPayments, paidTotals, ensurePayToken } from "#db/queries/payments";
import { getWarrantyByQuote } from "#db/queries/warranties";
import { stripeEnabled } from "#utils/stripe";
import { renderInvoiceEmail, sendInvoiceEmail } from "#utils/invoiceEmail";

const router = new Hono();
export default router;

const digits = (s) => String(s || "").replace(/\D/g, "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// One row per quote with what's been paid. Express + SQL would be the same query.
const LIST_SQL = `
  SELECT q.id, q.customer_name, q.customer_phone, q.customer_email, q.customer_address,
         q.total_cents, q.status, q.created_at, q.sent_at,
         COALESCE(SUM(p.amount_cents), 0) AS paid_cents,
         MAX(p.paid_at) AS last_paid_at,
         w.id AS warranty_id
  FROM quotes q
  LEFT JOIN payments p ON p.quote_id = q.id
  LEFT JOIN warranties w ON w.quote_id = q.id
  WHERE q.status != 'declined' AND q.total_cents > 0
  GROUP BY q.id
  ORDER BY q.id DESC
  LIMIT 1000`;

function matches(row, words) {
  const haystack = [
    `#${row.id}`, String(row.id), row.customer_name, row.customer_email, row.customer_address,
    row.customer_phone, digits(row.customer_phone),
  ].join(" ").toLowerCase();
  return words.every((w) => haystack.includes(w) || (digits(w) && haystack.includes(digits(w))));
}

router.get("/", async (c) => {
  const type = c.req.query("type") === "receipts" ? "receipts" : "invoices";
  const words = String(c.req.query("q") || "").trim().toLowerCase().slice(0, 100).split(/\s+/).filter(Boolean);
  const { results } = await c.env.DB.prepare(LIST_SQL).all();
  const rows = results
    .map((r) => ({ ...r, balance_cents: r.total_cents - r.paid_cents }))
    .filter((r) => (type === "receipts" ? r.balance_cents <= 0 : r.balance_cents > 0))
    .filter((r) => !words.length || matches(r, words));
  return c.json({ ok: true, type, rows });
});

router.post("/:id/email", async (c) => {
  const id = Number(c.req.param("id"));
  const quote = Number.isInteger(id) ? await getQuote(c.env.DB, id) : null;
  if (!quote) return c.json({ ok: false, error: "Not found." }, 404);

  const body = await c.req.json().catch(() => ({}));
  const to = String(body?.to || quote.customer_email || "").trim();
  if (!EMAIL.test(to)) return c.json({ ok: false, error: "Enter the customer's email address." }, 400);

  const [payments, paid, warranty] = await Promise.all([
    listPayments(c.env.DB, quote.id),
    paidTotals(c.env.DB, quote.id),
    getWarrantyByQuote(c.env.DB, quote.id),
  ]);
  const full = { ...quote, payments, paid_cents: paid.total, balance_cents: quote.total_cents - paid.total };

  // Money still owed and online payments on? Add a pay button
  let payUrl = null;
  if (full.balance_cents > 0 && stripeEnabled(c.env)) {
    payUrl = `${new URL(c.req.url).origin}/pay/${await ensurePayToken(c.env.DB, quote.id)}`;
  }

  const sent = await sendInvoiceEmail(c.env, {
    to,
    adminEmail: c.get("adminEmail"),
    ...renderInvoiceEmail(full, { warranty, payUrl }),
  });
  if (!sent.ok) return c.json(sent, 502);

  // Typed a new address? Save it on the quote so it's there next time
  if (!quote.customer_email && body?.to) await setQuoteEmail(c.env.DB, quote.id, to);
  return c.json({ ok: true, to });
});
