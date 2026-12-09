// Tells the team a payment came in (sent to NOTIFY_EMAIL).
// Financed payments (Affirm, Afterpay, Klarna, Zip) are called out in the subject line.
import { formatMoney } from "../../src/utils/money.js";
import { isFinancing, stripeMethodLabel } from "../../src/data/financing.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** Returns true when Resend accepts the email. */
export async function sendPaymentEmail(env, quote, payment, origin) {
  const to = String(env.NOTIFY_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL || to.length === 0) return false;

  const amount = formatMoney(payment.amount_cents);
  const link = `${origin}/admin/quotes/${quote.id}`;
  const financed = isFinancing(payment.stripe_method);
  const what = payment.kind === "deposit" ? "Deposit paid" : "Paid in full";
  const via = financed ? ` (financed with ${stripeMethodLabel(payment.stripe_method)})` : "";
  const subject = `${what}${via}: ${amount}, quote #${quote.id} (${quote.customer_name})`;
  // Financing: we're paid in full by Stripe; the customer owes the lender, not us
  const financeNote = financed
    ? `The customer chose ${stripeMethodLabel(payment.stripe_method)}. Stripe pays us the full amount (minus its fee); the customer pays ${stripeMethodLabel(payment.stripe_method)} over time.`
    : "";
  const text = [
    `${quote.customer_name} paid ${amount} online for quote #${quote.id}${via}.`,
    `Quote total: ${formatMoney(quote.total_cents)}`,
    ...(financeNote ? [financeNote] : []),
    "",
    quote.status === "accepted"
      ? "The quote is now marked Accepted. Time to schedule the job and order material."
      : `Note: the quote is marked ${quote.status}. Check it before ordering material.`,
    link,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:560px">
  <h2 style="margin:0 0 8px">💰 ${esc(what)}: ${esc(amount)}</h2>
  <p style="margin:0 0 6px"><strong>${esc(quote.customer_name)}</strong> paid online for quote <strong>#${quote.id}</strong>${esc(via)}.</p>
  <p style="margin:0 0 16px;color:#4A5568">Quote total: ${esc(formatMoney(quote.total_cents))}</p>
  ${financeNote ? `<p style="margin:0 0 16px;padding:10px 12px;background:#EEF2FF;border-radius:6px">🏦 ${esc(financeNote)}</p>` : ""}
  <p style="margin:0 0 16px">${quote.status === "accepted" ? "The quote is now marked <strong>Accepted</strong>. Time to schedule the job and order material." : `Note: the quote is marked <strong>${esc(quote.status)}</strong>. Check it before ordering material.`}</p>
  <a href="${esc(link)}" style="display:inline-block;background:#C2410C;color:#fff;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:6px">Open the quote</a>
</div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL, to, subject, text, html }),
    });
    return res.ok;
  } catch (err) {
    console.error("Could not send payment email:", err);
    return false;
  }
}
