// Saves an online (Stripe) deposit once Stripe says it's paid.
// Called from two places, and either one may come first:
//   - the customer's "thank you" page (it asks Stripe whether the checkout was paid)
//   - Stripe's webhook notice (arrives even if the customer closed the tab)
// The payment is saved only once: payments.stripe_session_id is UNIQUE, and
// addPayment ignores a second save of the same checkout.
import { getQuote, setQuoteStatus } from "#db/queries/quotes";
import { getEstimate, setEstimateStatus } from "#db/queries/estimates";
import { addPayment } from "#db/queries/payments";
import { sendPaymentEmail } from "#utils/paymentEmail";
import { askForReviewIfPaidInFull } from "#utils/reviewRequest";

const RECORDED_BY = "stripe";

/**
 * `session` is a Stripe checkout session object.
 * Returns { paid: false } if it isn't paid (yet), otherwise
 * { paid: true, quote, amount_cents, isNew } (isNew is false if it was saved before).
 */
export async function recordStripeDeposit(env, session, origin) {
  if (session?.object !== "checkout.session" || session.payment_status !== "paid") {
    return { paid: false };
  }
  const quoteId = Number(session.metadata?.quote_id);
  if (!Number.isInteger(quoteId) || quoteId <= 0) return { paid: false };

  const quote = await getQuote(env.DB, quoteId);
  if (!quote) {
    console.error("Stripe payment for a quote that no longer exists:", quoteId, session.id);
    return { paid: false };
  }

  const payment = await addPayment(env.DB, {
    quote_id: quote.id,
    amount_cents: session.amount_total,
    method: "stripe",
    kind: "deposit",
    stripe_session_id: session.id,
    note: session.customer_details?.email ? `Paid online by ${session.customer_details.email}` : "Paid online",
    paid_at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(),
    recorded_by: RECORDED_BY,
  });
  if (!payment) return { paid: true, quote, amount_cents: session.amount_total, isNew: false };

  // Paying the deposit means the customer approved the quote.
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
  // Paid in full online? Ask for a review (does nothing for a deposit only)
  await askForReviewIfPaidInFull(env, saved.id);
  return { paid: true, quote: saved, amount_cents: payment.amount_cents, isNew: true };
}
