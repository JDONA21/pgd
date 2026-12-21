// Talks to Stripe (https://stripe.com), which handles the actual card payment.
// The customer pays on Stripe's own checkout page; card numbers never reach this site.
//
// Settings (Cloudflare secrets, or .dev.vars locally):
//   STRIPE_SECRET_KEY      sk_test_... while testing, sk_live_... for real payments
//   STRIPE_WEBHOOK_SECRET  whsec_...  proves payment notices really come from Stripe
//   STRIPE_PUBLISHABLE_KEY pk_test_... / pk_live_...  (optional, not secret) shows the
//                          "as low as $X/mo" financing estimate on the quote page

const API = "https://api.stripe.com/v1";

// Express comparison: the official stripe npm package does the same calls; plain
// fetch keeps the Cloudflare bundle small and shows exactly what is sent.

// Stripe takes form fields, with nested names like line_items[0][quantity]
function toForm(data, prefix = "", form = new URLSearchParams()) {
  for (const [key, value] of Object.entries(data)) {
    if (value == null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof value === "object") toForm(value, name, form);
    else form.append(name, String(value));
  }
  return form;
}

async function stripeRequest(env, method, path, data) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      ...(data ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: data ? toForm(data) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Stripe ${method} ${path} failed (${res.status}): ${json.error?.message || "no details"}`);
  }
  return json;
}

/** True when the Stripe key is set, so online payments can be offered. */
export const stripeEnabled = (env) => Boolean(env.STRIPE_SECRET_KEY);

// Financing methods are left off deposits: nobody needs a loan for a deposit, and
// they cost about twice a card. They stay on for paying in full (or the balance).
const FINANCING_TYPES = ["affirm", "afterpay_clearpay", "klarna", "zip", "sunbit"];
// Never offered, even if someone switches them on in the Stripe dashboard by mistake:
// Amazon Pay (owner's choice) and ACH bank debits (take days to clear, can bounce).
const NEVER_OFFERED = ["amazon_pay", "us_bank_account"];
// "See if you qualify for financing" on the quote page: a checkout with ONLY these,
// so the customer applies and gets the lender's decision before anything is charged.
const FINANCING_CHECK_TYPES = ["affirm", "afterpay_clearpay", "klarna", "zip"];

/** What the line on Stripe's page says, per payment kind. */
const CHECKOUT_TEXT = {
  deposit: (q) => ({
    name: `Deposit for quote #${q.id}`,
    description: `${q.deposit_percent}% deposit`,
  }),
  balance: (q, paidCents) => ({
    name: paidCents > 0 ? `Remaining balance for quote #${q.id}` : `Quote #${q.id}, paid in full`,
    description: paidCents > 0 ? "Balance due" : "Full payment",
  }),
};

/**
 * Starts a Stripe Checkout and returns Stripe's page address.
 *   kind 'deposit'  the quote's deposit (card, Apple Pay, Google Pay... no financing)
 *   kind 'balance'  everything still owed: pay in full, or the rest after a deposit
 *                   (also offers Affirm / Afterpay / Klarna / Zip when they're on in Stripe)
 * `paidCents` is what's already paid (only used for the wording).
 * `financingOnly` (balance only): offer just Affirm / Afterpay / Klarna / Zip. Used by
 * "See if you qualify for financing": backing out of the lender's page charges nothing.
 * `payPath` is this site's pay page for the quote (like /pay/abc123), so the customer
 * comes back there; `origin` is this site's address (live site or a preview).
 */
export async function createQuoteCheckout(env, quote, { kind, amountCents, paidCents = 0, financingOnly = false }, origin, payPath) {
  const text = CHECKOUT_TEXT[kind](quote, paidCents);
  const where = quote.customer_address || "Peak Garage Doors";
  const data = {
    mode: "payment",
    // Payment methods come from the Stripe dashboard (Settings > Payment methods).
    // We always leave out NEVER_OFFERED; deposits also leave out the financing ones.
    excluded_payment_method_types: kind === "deposit" ? [...NEVER_OFFERED, ...FINANCING_TYPES] : NEVER_OFFERED,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: { name: text.name, description: `${text.description} · ${where}`.slice(0, 250) },
        },
      },
    ],
    customer_email: quote.customer_email || undefined,
    client_reference_id: String(quote.id),
    metadata: { quote_id: String(quote.id), kind },
    payment_intent_data: {
      description: `Peak Garage Doors ${kind === "deposit" ? "deposit" : "payment"}, quote #${quote.id}`,
      metadata: { quote_id: String(quote.id), kind },
    },
    // An unused checkout closes after 2 hours, so an old tab can't pay twice later
    expires_at: Math.floor(Date.now() / 1000) + 2 * 60 * 60,
    // {CHECKOUT_SESSION_ID} is filled in by Stripe, so our page can check the payment
    success_url: `${origin}${payPath}?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${payPath}?status=${financingOnly ? "financing_canceled" : "canceled"}`,
  };
  if (financingOnly) {
    if (kind !== "balance") throw new Error("Financing is only offered on the full amount.");
    data.excluded_payment_method_types = undefined;
    // Stripe API 2026-09-30 replaced payment_method_types with this. It quietly drops
    // any lender that isn't switched on or doesn't cover this amount.
    data.allowed_payment_method_types = [...FINANCING_CHECK_TYPES];
    data.metadata.financing_check = "1";
    return createFinancingCheckout(env, data);
  }

  let session;
  try {
    session = await stripeRequest(env, "POST", "/checkout/sessions", data);
  } catch (err) {
    // Safety net: if Stripe ever refuses the exclusion list, take the deposit anyway
    // rather than leaving the customer stuck (financing might show on that one deposit).
    if (!/excluded_payment_method_types/.test(err.message)) throw err;
    console.error("Stripe refused excluded_payment_method_types, retrying without it:", err.message);
    session = await stripeRequest(env, "POST", "/checkout/sessions", { ...data, excluded_payment_method_types: undefined });
  }
  if (!session.url) throw new Error("Stripe checkout has no address.");
  return session.url;
}

// A financing-only checkout. Stripe keeps only the lenders that work for this
// amount (each has its own minimum and maximum) and lists them in the reply's
// payment_method_types. None left, or Stripe refusing for lack of a usable
// method, means financing isn't available for this quote.
export class NoFinancingError extends Error {}
async function createFinancingCheckout(env, data) {
  let session;
  try {
    session = await stripeRequest(env, "POST", "/checkout/sessions", data);
  } catch (err) {
    if (/\(400\).*payment method/i.test(err.message)) {
      console.error("Financing checkout refused:", err.message);
      throw new NoFinancingError("No financing option covers this amount.");
    }
    throw err;
  }
  if (Array.isArray(session.payment_method_types) && session.payment_method_types.length === 0) {
    throw new NoFinancingError("No financing option covers this amount.");
  }
  if (!session.url) throw new Error("Stripe checkout has no address.");
  return session.url;
}

/**
 * Which payment method the customer picked ('card', 'affirm', 'klarna'...), or null.
 * The checkout session doesn't say, so we ask for its payment.
 */
export async function getPaymentMethodType(env, paymentIntentId) {
  if (!paymentIntentId || typeof paymentIntentId !== "string") return null;
  try {
    const intent = await stripeRequest(
      env,
      "GET",
      `/payment_intents/${encodeURIComponent(paymentIntentId)}?expand[]=payment_method`,
    );
    return intent.payment_method?.type || null;
  } catch (err) {
    console.error("Could not look up the payment method:", err.message);
    return null; // the payment still saves; it just won't say which method
  }
}

/** One checkout session from Stripe (to check whether it was paid). */
export function getCheckoutSession(env, sessionId) {
  return stripeRequest(env, "GET", `/checkout/sessions/${encodeURIComponent(sessionId)}`);
}

const toHex = (buffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

// Compares two strings in constant time, so the check can't be timed to guess a signature
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Checks that a webhook really came from Stripe.
 * Stripe signs each notice with your webhook secret; the Stripe-Signature header
 * looks like "t=1700000000,v1=5257a8...". We sign "t.body" the same way and compare.
 * Notices older than `toleranceSeconds` are refused, so an old one can't be replayed.
 */
export async function verifyStripeSignature(body, header, secret, toleranceSeconds = 300) {
  if (!header || !secret) return false;
  const parts = Object.groupBy
    ? Object.groupBy(header.split(","), (p) => p.split("=")[0])
    : header.split(",").reduce((acc, p) => ((acc[p.split("=")[0]] ||= []).push(p), acc), {});
  const timestamp = parts.t?.[0]?.slice(2);
  const signatures = (parts.v1 || []).map((p) => p.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSeconds) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expected = toHex(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`)),
  );
  return signatures.some((sig) => safeEqual(sig, expected));
}
