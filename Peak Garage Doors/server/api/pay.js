// Public pay API: /api/pay/...  The customer's quote page: they review the quote,
// approve it, and pay online: the deposit, or the whole thing (pay in full, or the
// balance after a deposit, which can be financed).
// No sign-in: the long random code in the link (quotes.pay_token) is the key.
// It only shows what the customer's own quote email already says.
//
//   GET  /api/pay/confirm?session_id=…  after Stripe: was it paid? (saves the payment)
//   GET  /api/pay/:token                the quote (lines, totals) and what's due
//   POST /api/pay/:token/approve        the customer approves the quote (no payment)
//   POST /api/pay/:token/checkout       { option: 'deposit' | 'full' } start a Stripe
//                                       checkout, answers { url }
import { Hono } from "hono";
import { getQuoteByPayToken, paidTotals } from "#db/queries/payments";
import { getQuote, setQuoteStatus } from "#db/queries/quotes";
import { getEstimate, setEstimateStatus } from "#db/queries/estimates";
import { sendQuoteApprovedAlert } from "#utils/pushAlert";
import { NoFinancingError, createQuoteCheckout, getCheckoutSession, stripeEnabled } from "#utils/stripe";
import { recordStripePayment } from "#utils/stripePayments";
import { today } from "../../src/utils/dates.js";

const router = new Hono();
export default router;

// Pay pages must never be cached: the amount due changes once it's paid.
router.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

const TOKEN = /^[a-f0-9]{64}$/;
const originOf = (c) => new URL(c.req.url).origin;

/**
 * Where a quote stands for paying online.
 *   state: 'due' (something to pay), 'paid' (nothing left), 'closed' (declined),
 *          'expired' (past valid_until and never approved)
 *   deposit_due_cents  deposit still owed (0 once it's paid, or if there's no deposit)
 *   balance_cents      everything still owed (what "Pay in full" charges)
 * The amounts are worked out here on the server, never taken from the browser.
 */
async function payState(db, quote) {
  const paid = await paidTotals(db, quote.id);
  const balance = Math.max(quote.total_cents - paid.total, 0);
  // A deposit only makes sense before anything else is paid toward the job
  const depositDue = Math.min(Math.max(quote.deposit_cents - paid.deposit, 0), balance);
  let state = "due";
  if (quote.status === "declined") state = "closed";
  else if (balance === 0) state = "paid";
  else if (quote.valid_until && quote.valid_until < today() && quote.status !== "accepted") state = "expired";
  return {
    state,
    deposit_due_cents: depositDue,
    balance_cents: balance,
    paid_cents: paid.total,
    deposit_paid_cents: paid.deposit,
  };
}

// Only what the customer needs: no phone or email. The lines and notes are the
// same ones the customer's quote email (or text) already shows them.
const publicQuote = (quote, pay) => ({
  id: quote.id,
  first_name: String(quote.customer_name || "").split(" ")[0],
  address: quote.customer_address,
  job_description: quote.job_description || null,
  items: (quote.items || []).map((i) => ({ description: i.description, price_cents: i.price_cents })),
  subtotal_cents: quote.subtotal_cents,
  tax_percent: quote.tax_percent,
  tax_cents: quote.tax_cents,
  total_cents: quote.total_cents,
  deposit_cents: quote.deposit_cents,
  deposit_percent: quote.deposit_percent,
  valid_until: quote.valid_until,
  notes: quote.notes || null,
  approved: quote.status === "accepted",
  ...pay,
});

async function findByToken(c) {
  const token = c.req.param("token");
  if (!TOKEN.test(token)) return null;
  const found = await getQuoteByPayToken(c.env.DB, token);
  // getQuote adds the lines, which the quote page shows
  return found ? getQuote(c.env.DB, found.id) : null;
}
const notFound = (c) =>
  c.json({ ok: false, error: "This payment link isn't valid. Please call us." }, 404);

// Must come before "/:token", or "confirm" would be read as a token.
router.get("/confirm", async (c) => {
  const sessionId = c.req.query("session_id") || "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId) || !stripeEnabled(c.env)) {
    return c.json({ ok: false, error: "Unknown payment." }, 400);
  }
  let session;
  try {
    session = await getCheckoutSession(c.env, sessionId);
  } catch (err) {
    console.error(err);
    return c.json({ ok: false, error: "We couldn't check the payment right now." }, 502);
  }
  const result = await recordStripePayment(c.env, session, originOf(c));
  if (!result.paid) return c.json({ ok: true, paid: false });

  const quote = await getQuote(c.env.DB, result.quote.id);
  return c.json({
    ok: true,
    paid: true,
    amount_cents: result.amount_cents,
    kind: result.kind,
    quote: publicQuote(quote, await payState(c.env.DB, quote)),
  });
});

router.get("/:token", async (c) => {
  const quote = await findByToken(c);
  if (!quote) return notFound(c);
  return c.json({
    ok: true,
    online: stripeEnabled(c.env),
    // Stripe's public key (safe to share) for the "as low as $X/mo" financing estimate
    messaging_key: stripeEnabled(c.env) ? c.env.STRIPE_PUBLISHABLE_KEY || null : null,
    quote: publicQuote(quote, await payState(c.env.DB, quote)),
  });
});

// The customer approves the quote on their quote page. Paying isn't required to
// approve (some pay the deposit by check or Zelle), so the team gets a phone alert
// and collects the deposit if it wasn't paid online.
router.post("/:token/approve", async (c) => {
  const quote = await findByToken(c);
  if (!quote) return notFound(c);

  const pay = await payState(c.env.DB, quote);
  if (pay.state === "expired") {
    return c.json({ ok: false, error: "This quote has expired. Please call us for an updated quote." }, 400);
  }
  if (pay.state === "closed") return c.json({ ok: false, error: "This quote is closed. Please call us." }, 400);

  let saved = quote;
  if (quote.status === "draft" || quote.status === "sent") {
    saved = await setQuoteStatus(c.env.DB, quote.id, "accepted", "customer");
    if (quote.estimate_id) {
      const estimate = await getEstimate(c.env.DB, quote.estimate_id).catch(() => null);
      if (estimate && estimate.status !== "won") {
        await setEstimateStatus(c.env.DB, estimate.id, "won", "customer").catch(() => {});
      }
    }
    // Like Express's res.json() then more work: the alert finishes after the reply
    c.executionCtx.waitUntil(sendQuoteApprovedAlert(c.env, saved, `${originOf(c)}/admin/quotes/${saved.id}`));
  }
  return c.json({ ok: true, quote: publicQuote(saved, await payState(c.env.DB, saved)) });
});

router.post("/:token/checkout", async (c) => {
  if (!stripeEnabled(c.env)) {
    return c.json({ ok: false, error: "Online payment isn't available. Please call us." }, 503);
  }
  const quote = await findByToken(c);
  if (!quote) return notFound(c);

  const pay = await payState(c.env.DB, quote);
  if (pay.state !== "due") {
    const messages = {
      paid: "This quote is already paid. Thank you!",
      closed: "This quote is closed. Please call us.",
      expired: "This quote has expired. Please call us for an updated quote.",
    };
    return c.json({ ok: false, error: messages[pay.state] }, 400);
  }

  // Express: const { option } = req.body
  const body = await c.req.json().catch(() => ({}));
  // "financing": "See if you qualify", the full amount with only the financing methods
  const option = ["full", "financing"].includes(body?.option) ? body.option : "deposit";
  if (option === "deposit" && pay.deposit_due_cents === 0) {
    return c.json({ ok: false, error: "No deposit is due. You can pay the balance instead." }, 400);
  }

  try {
    const url = await createQuoteCheckout(
      c.env,
      quote,
      option === "deposit"
        ? { kind: "deposit", amountCents: pay.deposit_due_cents }
        : {
            kind: "balance",
            amountCents: pay.balance_cents,
            paidCents: pay.paid_cents,
            financingOnly: option === "financing",
          },
      originOf(c),
      `/pay/${c.req.param("token")}`,
    );
    return c.json({ ok: true, url });
  } catch (err) {
    console.error(err);
    if (err instanceof NoFinancingError) {
      return c.json(
        { ok: false, error: "Financing isn't available for this amount. You can still approve and pay by card, or call us." },
        400,
      );
    }
    return c.json({ ok: false, error: "We couldn't start the payment. Please try again or call us." }, 502);
  }
});
