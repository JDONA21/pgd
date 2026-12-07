// Public pay API: /api/pay/...  For customers paying a quote's deposit online.
// No sign-in: the long random code in the link (quotes.pay_token) is the key.
// It only shows what the customer's own quote email already says.
//
//   GET  /api/pay/confirm?session_id=…  after Stripe: was it paid? (saves the payment)
//   GET  /api/pay/:token                the deposit due for that quote
//   POST /api/pay/:token/checkout       start a Stripe checkout, answers { url }
import { Hono } from "hono";
import { getQuoteByPayToken, paidTotals } from "#db/queries/payments";
import { getQuote } from "#db/queries/quotes";
import { createDepositCheckout, getCheckoutSession, stripeEnabled } from "#utils/stripe";
import { recordStripeDeposit } from "#utils/stripePayments";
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
 * Where a quote stands for paying online:
 * 'due' (can pay), 'paid', 'closed' (declined), 'expired', 'none' (no deposit).
 */
async function payState(db, quote) {
  const paid = await paidTotals(db, quote.id);
  const due = Math.max(quote.deposit_cents - paid.deposit, 0);
  let state = "due";
  if (quote.status === "declined") state = "closed";
  else if (!quote.deposit_cents) state = "none";
  else if (due === 0) state = "paid";
  else if (quote.valid_until && quote.valid_until < today() && quote.status !== "accepted") state = "expired";
  return { state, due_cents: due, paid_cents: paid.deposit };
}

// Only what the customer needs: no phone, email or line prices
const publicQuote = (quote, pay) => ({
  id: quote.id,
  first_name: String(quote.customer_name || "").split(" ")[0],
  address: quote.customer_address,
  total_cents: quote.total_cents,
  deposit_cents: quote.deposit_cents,
  deposit_percent: quote.deposit_percent,
  ...pay,
});

async function findByToken(c) {
  const token = c.req.param("token");
  if (!TOKEN.test(token)) return null;
  return getQuoteByPayToken(c.env.DB, token);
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
  const result = await recordStripeDeposit(c.env, session, originOf(c));
  if (!result.paid) return c.json({ ok: true, paid: false });

  const quote = await getQuote(c.env.DB, result.quote.id);
  return c.json({
    ok: true,
    paid: true,
    amount_cents: result.amount_cents,
    quote: publicQuote(quote, await payState(c.env.DB, quote)),
  });
});

router.get("/:token", async (c) => {
  const quote = await findByToken(c);
  if (!quote) return notFound(c);
  return c.json({
    ok: true,
    online: stripeEnabled(c.env),
    quote: publicQuote(quote, await payState(c.env.DB, quote)),
  });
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
      paid: "Your deposit is already paid. Thank you!",
      closed: "This quote is closed. Please call us.",
      expired: "This quote has expired. Please call us for an updated quote.",
      none: "This quote has no deposit to pay.",
    };
    return c.json({ ok: false, error: messages[pay.state] }, 400);
  }

  try {
    const url = await createDepositCheckout(
      c.env,
      quote,
      pay.due_cents,
      originOf(c),
      `/pay/${c.req.param("token")}`,
    );
    return c.json({ ok: true, url });
  } catch (err) {
    console.error(err);
    return c.json({ ok: false, error: "We couldn't start the payment. Please try again or call us." }, 502);
  }
});
