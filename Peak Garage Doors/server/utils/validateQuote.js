import { toCents, quoteTotals, depositFor } from "../../src/utils/money.js";
import { cleanWarrantyMonths } from "../../src/data/warranty.js";

export const MAX_ITEMS = 30;
const MAX_LINE_CENTS = 100_000_00; // $100,000 per line is plenty for garage doors

const LIMITS = { name: 100, phone: 30, email: 254, address: 200, job: 1000, description: 200, notes: 2000 };
export const DEFAULT_DEPOSIT_PERCENT = 50;

const text = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

/**
 * Checks a quote sent from the admin page and cleans it up.
 * Returns { quote, items, error }. The totals are always worked out here,
 * never taken from the browser, so they can't be wrong or tampered with.
 */
export function validateQuote(body) {
  const fail = (error) => ({ quote: null, items: null, error });
  if (!body || typeof body !== "object") return fail("Request body is required.");

  const name = text(body.customer_name, LIMITS.name);
  const phone = text(body.customer_phone, LIMITS.phone);
  const email = text(body.customer_email, LIMITS.email);
  const address = text(body.customer_address, LIMITS.address);
  const job = text(body.job_description, LIMITS.job);
  const notes = text(body.notes, LIMITS.notes);

  if (!name) return fail("Please enter the customer's name.");
  if (phone && phone.replace(/\D/g, "").length < 10)
    return fail("Please enter a phone number with area code, or leave it blank.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return fail("Please enter a valid email, or leave it blank.");

  // ---- Lines ----
  if (!Array.isArray(body.items) || body.items.length === 0)
    return fail("Add at least one line with a description and price.");
  if (body.items.length > MAX_ITEMS)
    return fail(`A quote can have up to ${MAX_ITEMS} lines.`);

  const items = [];
  for (const [i, raw] of body.items.entries()) {
    const description = text(raw?.description, LIMITS.description);
    const price = toCents(raw?.price);
    if (!description) return fail(`Line ${i + 1} needs a description.`);
    if (price === null) return fail(`Line ${i + 1} needs a price, like 450 or 450.00.`);
    if (Math.abs(price) > MAX_LINE_CENTS) return fail(`Line ${i + 1}'s price is too large.`);
    // A line added from the price list may carry that item's warranty length
    items.push({ description, price_cents: price, warranty_months: cleanWarrantyMonths(raw?.warranty_months) });
  }

  // ---- Tax, deposit, valid-until ----
  const taxPercent = body.tax_percent === "" || body.tax_percent == null ? 0 : Number(body.tax_percent);
  if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 20)
    return fail("Tax must be between 0 and 20 percent.");

  const { subtotal, tax, total } = quoteTotals(items, taxPercent);
  if (total < 0) return fail("The total can't be below $0. Check the discount lines.");

  // Deposit: a percent of the total, due when the customer approves (50% unless changed)
  const depositPercent =
    body.deposit_percent === "" || body.deposit_percent == null
      ? DEFAULT_DEPOSIT_PERCENT
      : Number(body.deposit_percent);
  if (!Number.isFinite(depositPercent) || depositPercent < 0 || depositPercent > 100)
    return fail("The deposit must be between 0 and 100 percent.");

  const validUntil = text(body.valid_until, 10) || null;
  if (validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(validUntil))
    return fail("Please pick a valid 'valid until' date.");

  const estimateId =
    body.estimate_id == null || body.estimate_id === "" ? null : Number(body.estimate_id);
  if (estimateId !== null && !(Number.isInteger(estimateId) && estimateId > 0))
    return fail("Unknown estimate request.");

  return {
    quote: {
      estimate_id: estimateId,
      customer_name: name,
      customer_phone: phone || null,
      customer_email: email || null,
      customer_address: address || null,
      job_description: job || null,
      tax_percent: taxPercent,
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: total,
      deposit_percent: depositPercent,
      deposit_cents: depositFor(total, depositPercent),
      valid_until: validUntil,
      notes: notes || null,
    },
    items,
    error: null,
  };
}
