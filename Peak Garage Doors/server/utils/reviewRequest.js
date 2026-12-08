// Asks a customer for a review once their quote is paid in full.
// Runs after every payment: the online (Stripe) one and ones the team records by hand.
// A deposit alone doesn't count, because the work hasn't happened yet.
// Each customer is asked once: quotes.review_requested_at remembers it (the job page's
// "Ask for a review" button sets it too).
import { business } from "../../src/data/business.js";
import { getQuote, markQuoteReviewRequested } from "#db/queries/quotes";
import { paidTotals } from "#db/queries/payments";
import { sendReviewEmail } from "#utils/reviewEmail";

/** Returns true if the email went out. Never throws: a payment must save even if email fails. */
export async function askForReviewIfPaidInFull(env, quoteId) {
  try {
    if (!business.reviewUrl) return false; // no Google link yet
    const quote = await getQuote(env.DB, quoteId);
    if (!quote || quote.review_requested_at || !quote.customer_email) return false;
    if (quote.total_cents <= 0) return false;

    const paid = await paidTotals(env.DB, quote.id);
    if (paid.total < quote.total_cents) return false; // still owes something

    const sent = await sendReviewEmail(env, { to: quote.customer_email, customerName: quote.customer_name });
    if (!sent.ok) return false;
    await markQuoteReviewRequested(env.DB, quote.id);
    return true;
  } catch (err) {
    console.error("Could not send the review request:", err);
    return false;
  }
}
