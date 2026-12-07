// Talks to Stripe (https://stripe.com), which handles the actual card payment.
// The customer pays on Stripe's own checkout page; card numbers never reach this site.
//
// Settings (Cloudflare secrets, or .dev.vars locally):
//   STRIPE_SECRET_KEY      sk_test_... while testing, sk_live_... for real payments
//   STRIPE_WEBHOOK_SECRET  whsec_...  proves payment notices really come from Stripe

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

/**
 * Starts a Stripe Checkout for what's left of a quote's deposit and returns
 * Stripe's page address. `payPath` is this site's pay page for the quote
 * (like /pay/abc123), so the customer comes back there afterwards.
 * `origin` is this site's address (https://peakgaragedoorsco.com, or a preview).
 */
export async function createDepositCheckout(env, quote, amountCents, origin, payPath) {
  const session = await stripeRequest(env, "POST", "/checkout/sessions", {
    mode: "payment",
    // Payment methods (card, Apple Pay, Google Pay, Cash App Pay...) are the ones
    // turned on in the Stripe dashboard, so none are listed here.
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: `Deposit for quote #${quote.id}`,
            description: `${quote.deposit_percent}% deposit · ${quote.customer_address || "Peak Garage Doors"}`.slice(0, 250),
          },
        },
      },
    ],
    customer_email: quote.customer_email || undefined,
    client_reference_id: String(quote.id),
    metadata: { quote_id: String(quote.id), kind: "deposit" },
    payment_intent_data: {
      description: `Peak Garage Doors deposit, quote #${quote.id}`,
      metadata: { quote_id: String(quote.id), kind: "deposit" },
    },
    // An unused checkout closes after 2 hours, so an old tab can't pay twice later
    expires_at: Math.floor(Date.now() / 1000) + 2 * 60 * 60,
    // {CHECKOUT_SESSION_ID} is filled in by Stripe, so our page can check the payment
    success_url: `${origin}${payPath}?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${payPath}?status=canceled`,
  });
  if (!session.url) throw new Error("Stripe checkout has no address.");
  return session.url;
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
