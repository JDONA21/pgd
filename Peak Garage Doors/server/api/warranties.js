// Admin API: /api/admin/warranties/...  (mounted after requireAdmin in admin.js)
//
//   GET    /api/admin/warranties?q=smith   search by name, phone, email, address, W-number or quote #
//   GET    /api/admin/warranties/:id       one warranty
//   POST   /api/admin/warranties           { quote_id } create one by hand (quote must be paid in full)
//   PATCH  /api/admin/warranties/:id       { notes } team notes
//   DELETE /api/admin/warranties/:id
//
// Warranties are normally created automatically when a quote is paid in full
// (see server/utils/warranties.js); POST is the backup button.
import { Hono } from "hono";
import {
  listWarranties,
  getWarranty,
  getWarrantyByQuote,
  updateWarrantyNotes,
  deleteWarranty,
} from "#db/queries/warranties";
import { createWarrantyIfPaidInFull, paidInFull } from "#utils/warranties";
import { warrantyNumber } from "../../src/data/warranty.js";

const router = new Hono();
export default router;

const notFound = (c) => c.json({ ok: false, error: "Warranty not found." }, 404);
const digits = (s) => String(s || "").replace(/\D/g, "");

async function findWarranty(c) {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? getWarranty(c.env.DB, id) : null;
}

/** Does a warranty match every word typed? Phone numbers match with or without dashes. */
function matches(w, words) {
  const haystack = [
    warrantyNumber(w.id),
    `quote ${w.quote_id ?? ""}`,
    `#${w.quote_id ?? ""}`,
    w.customer_name,
    w.customer_email,
    w.customer_address,
    w.customer_phone,
    digits(w.customer_phone),
    ...w.items.map((i) => i.description),
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => haystack.includes(word) || (digits(word) && haystack.includes(digits(word))));
}

// Express: router.get("/", async (req, res) => { ... req.query.q ... })
router.get("/", async (c) => {
  const q = String(c.req.query("q") || "").trim().toLowerCase().slice(0, 100);
  const all = await listWarranties(c.env.DB);
  const words = q.split(/\s+/).filter(Boolean);
  const warranties = words.length ? all.filter((w) => matches(w, words)) : all;
  return c.json({ ok: true, warranties, total: all.length });
});

router.get("/:id", async (c) => {
  const warranty = await findWarranty(c);
  if (!warranty) return notFound(c);
  return c.json({ ok: true, warranty });
});

router.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const quoteId = Number(body?.quote_id);
  if (!Number.isInteger(quoteId) || quoteId <= 0) return c.json({ ok: false, error: "Which quote?" }, 400);

  const existing = await getWarrantyByQuote(c.env.DB, quoteId);
  if (existing) return c.json({ ok: true, warranty: existing });

  const { quote, paidInFull: done } = await paidInFull(c.env.DB, quoteId);
  if (!quote) return c.json({ ok: false, error: "Quote not found." }, 404);
  if (!done) return c.json({ ok: false, error: "Record the full payment first. Warranties start once a quote is paid in full." }, 400);

  const warranty = await createWarrantyIfPaidInFull(c.env, quoteId, c.get("adminEmail"));
  if (!warranty) return c.json({ ok: false, error: "Couldn't save the warranty. Try again." }, 500);
  return c.json({ ok: true, warranty }, 201);
});

router.patch("/:id", async (c) => {
  const warranty = await findWarranty(c);
  if (!warranty) return notFound(c);
  const body = await c.req.json().catch(() => null);
  const notes = String(body?.notes ?? "").trim().slice(0, 1000) || null;
  return c.json({ ok: true, warranty: await updateWarrantyNotes(c.env.DB, warranty.id, notes) });
});

router.delete("/:id", async (c) => {
  const warranty = await findWarranty(c);
  if (!warranty) return notFound(c);
  await deleteWarranty(c.env.DB, warranty.id);
  return c.json({ ok: true });
});
