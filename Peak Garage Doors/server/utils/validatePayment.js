// Checks a payment the team records by hand (Zelle, cash, check...).
// Online card payments are saved by Stripe, never through this form.
import { paymentMethods, paymentKinds } from "../../src/data/paymentMethods.js";
import { toCents } from "../../src/utils/money.js";

const MANUAL_METHODS = paymentMethods.map((m) => m.id).filter((id) => id !== "stripe");
const KINDS = paymentKinds.map((k) => k.id);
const MAX_CENTS = 100_000_00; // $100,000: a typo guard

/** Returns { payment, error }. `paid_on` is 'YYYY-MM-DD' (Colorado date). */
export function validatePayment(body) {
  const amount = toCents(body?.amount);
  if (amount === null || amount <= 0) return { error: "Enter the amount paid." };
  if (amount > MAX_CENTS) return { error: "That amount looks too large." };

  const method = String(body?.method || "");
  if (!MANUAL_METHODS.includes(method)) return { error: "Choose how they paid." };

  const kind = String(body?.kind || "deposit");
  if (!KINDS.includes(kind)) return { error: "Choose what the payment is for." };

  const paidOn = String(body?.paid_on || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || Number.isNaN(Date.parse(paidOn))) {
    return { error: "Enter the date it was paid." };
  }

  const note = String(body?.note || "").trim().slice(0, 300) || null;
  return {
    payment: {
      amount_cents: amount,
      method,
      kind,
      note,
      // Noon UTC keeps the date the same in Colorado
      paid_at: `${paidOn}T12:00:00.000Z`,
    },
  };
}
