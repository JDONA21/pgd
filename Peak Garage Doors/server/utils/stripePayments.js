// Saves an online (Stripe) payment once Stripe says it's paid: a deposit, or paying
// in full / the remaining balance (which may be financed with Affirm, Afterpay, Klarna or Zip).
// Called from two places, and either one may come first:
//   - the customer's "thank you" page (it asks Stripe whether the checkout was paid)
//   - Stripe's webhook notice (arrives even if the customer closed the tab)
// The payment is saved only once: payments.stripe_session_id is UNIQUE, and
// addPayment ignores a second save of the same checkout.
import { getQuote, setQuoteStatus } from "#db/queries/quotes";
import { getEstimate, setEstimateStatus } from "#db/queries/estimates";
import { addPayment } from "#db/queries/payments";
import { getPaymentMethodType } from "#utils/stripe";
import { sendPaymentEmail } from "#utils/paymentEmail";
import { askForReviewIfPaidInFull } from "#utils/reviewRequest";
import { createWarrantyIfPaidInFull } from "#utils/warranties";
import { isFinancing, stripeMethodLabel } from "../../src/data/financing.js";

const RECORDED_BY = "stripe";
const KINDS = ["deposit", "balance"];

/**
 * `session` is a Stripe checkout session object.
 * Returns { paid: false } if it isn't paid (yet), otherwise
 * { paid: true, quote, amount_cents, kind, isNew } (isNew is false if it was saved before).
 */
export async function recordStripePayment(env, session, origin) {
  if (session?.object !== "checkout.session" || session.payment_status !== "paid") {
    return { paid: false };
  }
  const quoteId = Number(session.metadata?.quote_id);
  if (!Number.isInteger(quoteId) || quoteId <= 0) return { paid: false };
  // Checkouts made before pay-in-full existed have no kind: those were deposits
  const kind = KINDS.includes(session.metadata?.kind) ? session.metadata.kind : "deposit";

  const quote = await getQuote(env.DB, quoteId);
  if (!quote) {
    console.error("Stripe payment for a quote that no longer exists:", quoteId, session.id);
    return { paid: false };
  }

  // Card, Klarna, Zip...? Asked only for new payments (a repeat notice skips it below).
  const method = await getPaymentMethodType(env, session.payment_intent);
  const how = isFinancing(method)
    ? `Financed with ${stripeMethodLabel(method)}`
    : method
      ? `Paid online (${stripeMethodLabel(method)})`
      : "Paid online";
  const email = session.customer_details?.email;

  const payment = await addPayment(env.DB, {
    quote_id: quote.id,
    amount_cents: session.amount_total,
    method: "stripe",
    kind,
    stripe_session_id: session.id,
    stripe_method: method,
    note: email ? `${how} by ${email}` : how,
    paid_at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(),
    recorded_by: RECORDED_BY,
  });
  if (!payment) return { paid: true, quote, amount_cents: session.amount_total, kind, isNew: false };

  // Paying online means the customer approved the quote.
  // A declined quote stays declined (the team sorts that out with the customer).
  let saved = quote;
  if (quote.status === "draft" || quote.status === "sent") {
    saved = await setQuoteStatus(env.DB, quote.id, "accepted", RECORDED_BY);
    if (quote.estimate_id) {
      const estimate = await getEstimate(env.DB, quote.estimate_id).catch(() => null);
      if (estimate && estimate.status !== "won") {
        await setEstimateStatus(env.DB, estimate.id, "won", RECORDED_BY).catch(() => {});
      }
    }
  }

  await sendPaymentEmail(env, saved, payment, origin);
  // Paid in full? Save the warranty (does nothing for a deposit)
  await createWarrantyIfPaidInFull(env, saved.id, RECORDED_BY);
  // Paid in full and the job is done? Ask for a review (does nothing otherwise)
  await askForReviewIfPaidInFull(env, saved.id);
  return { paid: true, quote: saved, amount_cents: payment.amount_cents, kind, isNew: true };
}
