// Quotes API: /api/admin/quotes/...
// Mounted inside the admin router (server/api/admin.js), so requireAdmin runs
// before every route here. Customers can never reach these.
//
//   GET    /api/admin/quotes             quotes, newest first (?status=sent to filter)
//   GET    /api/admin/quotes/:id         one quote with its lines
//   POST   /api/admin/quotes             save a new draft
//   POST   /api/admin/quotes/preview     the email the customer would get (saves nothing)
//   PUT    /api/admin/quotes/:id         save changes (customer, lines, tax...)
//   POST   /api/admin/quotes/:id/send    email it to the customer
//   POST   /api/admin/quotes/:id/text    the text message to send from your phone
//   PATCH  /api/admin/quotes/:id/status  mark accepted or declined
//   DELETE /api/admin/quotes/:id         delete a draft or a declined quote
//   POST   /api/admin/quotes/:id/pay-link            the customer's online pay link (for the QR)
//   POST   /api/admin/quotes/:id/payments            record a payment by hand (Zelle, cash...)
//   DELETE /api/admin/quotes/:id/payments/:paymentId remove a hand-recorded payment
import { Hono } from "hono";
import { quoteStatusIds } from "../../src/data/quoteStatuses.js";
import { validateQuote } from "#utils/validateQuote";
import { sendQuoteEmail, renderQuoteEmail } from "#utils/quoteEmail";
import { renderQuoteText } from "#utils/quoteText";
import { getEstimate, setEstimateStatus } from "#db/queries/estimates";
import { validatePayment } from "#utils/validatePayment";
import { stripeEnabled } from "#utils/stripe";
import { askForReviewIfPaidInFull } from "#utils/reviewRequest";
import { createWarrantyIfPaidInFull } from "#utils/warranties";
import { getWarrantyByQuote } from "#db/queries/warranties";
import {
  listPayments,
  addPayment,
  getPayment,
  deletePayment,
  paidTotals,
  ensurePayToken,
} from "#db/queries/payments";
import {
  listQuotes,
  countQuotesByStatus,
  getQuote,
  createQuote,
  updateQuote,
  markQuoteSent,
  setQuoteStatus,
  deleteQuote,
} from "#db/queries/quotes";

const router = new Hono();
export default router;

const readId = (c) => {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Loads the quote named in the URL, or answers 404.
async function findQuote(c) {
  const id = readId(c);
  return id ? getQuote(c.env.DB, id) : null;
}
const notFound = (c) => c.json({ ok: false, error: "Quote not found." }, 404);

// The customer's pay page for a quote, like https://peakgaragedoorsco.com/pay/3f9a...
const payUrlFor = (c, token) => `${new URL(c.req.url).origin}/pay/${token}`;

/** A quote plus its payments and what's still owed, for the admin page. */
async function withPayments(c, quote) {
  const [payments, paid, warranty] = await Promise.all([
    listPayments(c.env.DB, quote.id),
    paidTotals(c.env.DB, quote.id),
    getWarrantyByQuote(c.env.DB, quote.id),
  ]);
  return {
    ...quote,
    payments,
    paid_cents: paid.total,
    deposit_paid_cents: paid.deposit,
    balance_cents: quote.total_cents - paid.total,
    pay_url: quote.pay_token ? payUrlFor(c, quote.pay_token) : null,
    online_payments: stripeEnabled(c.env),
    warranty_id: warranty?.id ?? null,
  };
}

/** Moves the linked estimate request along, if this quote came from one. */
async function updateLinkedEstimate(c, quote, status, onlyFrom = null) {
  if (!quote.estimate_id) return;
  const estimate = await getEstimate(c.env.DB, quote.estimate_id);
  if (!estimate || estimate.status === status) return;
  if (onlyFrom && !onlyFrom.includes(estimate.status)) return;
  await setEstimateStatus(c.env.DB, estimate.id, status, c.get("adminEmail"));
}

router.get("/", async (c) => {
  const status = c.req.query("status") || null;
  if (status && !quoteStatusIds.includes(status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  const [quotes, counts] = await Promise.all([
    listQuotes(c.env.DB, status),
    countQuotesByStatus(c.env.DB),
  ]);
  return c.json({ ok: true, quotes, counts });
});

// Shows what the email will look like, from the form as it is now (saved or not).
// Nothing is saved or sent. body.id is the quote's number, if it has one.
router.post("/preview", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { quote, items, error } = validateQuote(body);
  if (error) return c.json({ ok: false, error }, 400);

  const id = Number(body.id);
  const email = renderQuoteEmail(
    { ...quote, id: Number.isInteger(id) && id > 0 ? id : null, items },
    // The real link is made when sending; "#" just shows where the button goes
    { payUrl: stripeEnabled(c.env) && quote.deposit_cents > 0 ? "#" : null },
  );
  return c.json({ ok: true, to: quote.customer_email, ...email });
});

router.get("/:id", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  return c.json({ ok: true, quote: await withPayments(c, quote) });
});

router.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { quote, items, error } = validateQuote(body);
  if (error) return c.json({ ok: false, error }, 400);

  if (quote.estimate_id && !(await getEstimate(c.env.DB, quote.estimate_id))) {
    return c.json({ ok: false, error: "That estimate request no longer exists." }, 400);
  }
  const saved = await createQuote(c.env.DB, quote, items, c.get("adminEmail"));
  return c.json({ ok: true, quote: saved }, 201);
});

router.put("/:id", async (c) => {
  const current = await findQuote(c);
  if (!current) return notFound(c);
  if (current.status === "accepted" || current.status === "declined") {
    return c.json({ ok: false, error: "This quote is closed. Make a new quote instead." }, 400);
  }

  const body = await c.req.json().catch(() => null);
  const { quote, items, error } = validateQuote(body);
  if (error) return c.json({ ok: false, error }, 400);

  const saved = await updateQuote(c.env.DB, current.id, quote, items, c.get("adminEmail"));
  return c.json({ ok: true, quote: await withPayments(c, saved) });
});

router.post("/:id/send", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  if (quote.status === "accepted" || quote.status === "declined") {
    return c.json({ ok: false, error: "This quote is closed." }, 400);
  }
  if (!quote.customer_email) {
    return c.json({ ok: false, error: "Add the customer's email and save, then send." }, 400);
  }

  // "Pay online" button (deposit or pay in full), when online payments are set up
  const payUrl =
    stripeEnabled(c.env) && quote.total_cents > 0
      ? payUrlFor(c, await ensurePayToken(c.env.DB, quote.id))
      : null;
  const result = await sendQuoteEmail(c.env, quote, c.get("adminEmail"), payUrl);
  if (!result.ok) return c.json({ ok: false, error: result.error }, 502);

  const sent = await markQuoteSent(c.env.DB, quote.id, c.get("adminEmail"));
  // A new or contacted request becomes "quoted"
  await updateLinkedEstimate(c, sent, "quoted", ["new", "contacted"]);
  return c.json({ ok: true, quote: await withPayments(c, sent) });
});

// Texting a quote: the server doesn't send the text. It makes the customer's quote
// link, marks the quote sent, and answers with the message; the admin page then
// opens Messages on the team member's phone with it typed, ready to send.
// The link works even without online payments: the customer can still review and approve.
router.post("/:id/text", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  if (quote.status === "declined") {
    return c.json({ ok: false, error: "This quote is declined. Reopen it to text it." }, 400);
  }
  const digits = String(quote.customer_phone || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits.length !== 10) {
    return c.json({ ok: false, error: "Add the customer's 10-digit phone number and save, then text." }, 400);
  }
  if (!(quote.total_cents > 0)) {
    return c.json({ ok: false, error: "Add prices to the quote before texting it." }, 400);
  }

  const quoteUrl = payUrlFor(c, await ensurePayToken(c.env.DB, quote.id));
  const sent = await markQuoteSent(c.env.DB, quote.id, c.get("adminEmail"));
  await updateLinkedEstimate(c, sent, "quoted", ["new", "contacted"]);
  return c.json({
    ok: true,
    quote: await withPayments(c, sent),
    text: { phone: digits, body: renderQuoteText(sent, quoteUrl) },
  });
});

router.patch("/:id/status", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);

  const body = await c.req.json().catch(() => null);
  const status = body?.status;
  // Drafts haven't gone to the customer yet, so they can't be accepted or declined.
  // "sent" is allowed to undo an accepted/declined mark by mistake.
  if (!["sent", "accepted", "declined"].includes(status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  if (!quote.sent_at) {
    return c.json({ ok: false, error: "Send the quote to the customer first." }, 400);
  }

  const saved = await setQuoteStatus(c.env.DB, quote.id, status, c.get("adminEmail"));
  if (status === "accepted") await updateLinkedEstimate(c, saved, "won");
  if (status === "declined") await updateLinkedEstimate(c, saved, "lost");
  return c.json({ ok: true, quote: await withPayments(c, saved) });
});

router.delete("/:id", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  // Sent and accepted quotes are a record of what the customer was told or agreed to,
  // so they stay. Drafts and declined quotes can go.
  if (quote.status !== "draft" && quote.status !== "declined") {
    return c.json({ ok: false, error: "Only drafts and declined quotes can be deleted." }, 400);
  }
  if ((await listPayments(c.env.DB, quote.id)).length > 0) {
    return c.json({ ok: false, error: "This quote has payments on it, so it's kept." }, 400);
  }
  await deleteQuote(c.env.DB, quote.id);
  return c.json({ ok: true });
});

// ---- Payments ----

// The online pay link (made once, then reused). Used for the "scan to pay" QR
// when the customer pays in person, in the driveway.
router.post("/:id/pay-link", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  if (!stripeEnabled(c.env)) {
    return c.json({ ok: false, error: "Online payments aren't set up (STRIPE_SECRET_KEY)." }, 400);
  }
  if (quote.status === "declined") return c.json({ ok: false, error: "This quote is declined." }, 400);
  if (!quote.deposit_cents) return c.json({ ok: false, error: "This quote has no deposit." }, 400);
  const token = await ensurePayToken(c.env.DB, quote.id);
  return c.json({ ok: true, pay_url: payUrlFor(c, token) });
});

router.post("/:id/payments", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  if (quote.status === "declined") {
    return c.json({ ok: false, error: "Reopen the quote before recording a payment." }, 400);
  }

  const body = await c.req.json().catch(() => null);
  const { payment, error } = validatePayment(body);
  if (error) return c.json({ ok: false, error }, 400);

  const admin = c.get("adminEmail");
  await addPayment(c.env.DB, { ...payment, quote_id: quote.id, recorded_by: admin });

  // A deposit (or paying the whole thing) means the customer approved the quote
  const paid = await paidTotals(c.env.DB, quote.id);
  const paidInFullNow = quote.total_cents > 0 && paid.total >= quote.total_cents;
  let saved = quote;
  if ((payment.kind === "deposit" || paidInFullNow) && (quote.status === "draft" || quote.status === "sent")) {
    saved = await setQuoteStatus(c.env.DB, quote.id, "accepted", admin);
    await updateLinkedEstimate(c, saved, "won");
  }
  // Paid in full now? Save the warranty before answering, so it shows right away
  await createWarrantyIfPaidInFull(c.env, quote.id, admin);
  // and email the customer a review request (once).
  // Like Express's res.json() followed by more work, waitUntil finishes it after the reply.
  c.executionCtx.waitUntil(askForReviewIfPaidInFull(c.env, quote.id));
  return c.json({ ok: true, quote: await withPayments(c, saved) }, 201);
});

router.delete("/:id/payments/:paymentId", async (c) => {
  const quote = await findQuote(c);
  if (!quote) return notFound(c);
  const paymentId = Number(c.req.param("paymentId"));
  const payment = Number.isInteger(paymentId) ? await getPayment(c.env.DB, paymentId) : null;
  if (!payment || payment.quote_id !== quote.id) {
    return c.json({ ok: false, error: "Payment not found." }, 404);
  }
  // Card payments are real money in Stripe: refund them there, not here
  if (payment.method === "stripe") {
    return c.json({ ok: false, error: "Online payments are refunded in the Stripe dashboard." }, 400);
  }
  await deletePayment(c.env.DB, payment.id);
  return c.json({ ok: true, quote: await withPayments(c, quote) });
});
