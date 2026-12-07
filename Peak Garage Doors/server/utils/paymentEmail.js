// Tells the team a payment came in (sent to NOTIFY_EMAIL).
import { formatMoney } from "../../src/utils/money.js";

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
  const subject = `Deposit paid: ${amount}, quote #${quote.id} (${quote.customer_name})`;
  const text = [
    `${quote.customer_name} paid ${amount} online for quote #${quote.id}.`,
    `Quote total: ${formatMoney(quote.total_cents)}`,
    "",
    quote.status === "accepted"
      ? "The quote is now marked Accepted. Time to schedule the job and order material."
      : `Note: the quote is marked ${quote.status}. Check it before ordering material.`,
    link,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:560px">
  <h2 style="margin:0 0 8px">💰 Deposit paid: ${esc(amount)}</h2>
  <p style="margin:0 0 6px"><strong>${esc(quote.customer_name)}</strong> paid online for quote <strong>#${quote.id}</strong>.</p>
  <p style="margin:0 0 16px;color:#4A5568">Quote total: ${esc(formatMoney(quote.total_cents))}</p>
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
