// Builds and saves a quote's warranty once it's paid in full.
// Runs after every payment (online through Stripe, or recorded by hand in admin),
// so the warranty appears the moment the balance reaches $0. Each quote gets one.
import { getQuote } from "#db/queries/quotes";
import { paidTotals } from "#db/queries/payments";
import { createWarranty, getWarrantyByQuote } from "#db/queries/warranties";
import { CRAFTSMANSHIP_MONTHS, addMonths } from "../../src/data/warranty.js";
import { today } from "../../src/utils/dates.js";

/**
 * What the warranty covers, copied from the quote:
 * 1-year craftsmanship plus every line that carries its own warranty (from the price list).
 */
export function buildWarranty(quote, startDate = today()) {
  const items = (quote.items || [])
    .filter((i) => i.warranty_months > 0 && i.price_cents >= 0)
    .map((i) => ({ description: i.description, months: i.warranty_months }));
  const longest = Math.max(CRAFTSMANSHIP_MONTHS, ...items.map((i) => i.months));
  return {
    quote_id: quote.id,
    customer_name: quote.customer_name,
    customer_phone: quote.customer_phone,
    customer_email: quote.customer_email,
    customer_address: quote.customer_address,
    start_date: startDate,
    craftsmanship_months: CRAFTSMANSHIP_MONTHS,
    items,
    ends_on: addMonths(startDate, longest),
  };
}

/** Is this quote paid in full? Returns { quote, paidInFull }. */
export async function paidInFull(db, quoteId) {
  const quote = await getQuote(db, quoteId);
  if (!quote || quote.total_cents <= 0) return { quote, paidInFull: false };
  const paid = await paidTotals(db, quote.id);
  return { quote, paidInFull: paid.total >= quote.total_cents };
}

/**
 * Saves the warranty if the quote is paid in full and doesn't have one yet.
 * Returns the warranty (new or existing) or null. Never throws: a payment must
 * save even if this fails (the team can press "Create warranty" later).
 */
export async function createWarrantyIfPaidInFull(env, quoteId, createdBy = "auto") {
  try {
    const existing = await getWarrantyByQuote(env.DB, quoteId);
    if (existing) return existing;
    const { quote, paidInFull: done } = await paidInFull(env.DB, quoteId);
    if (!done) return null;
    return await createWarranty(env.DB, buildWarranty(quote), createdBy);
  } catch (err) {
    console.error("Could not save the warranty:", err);
    return null;
  }
}
