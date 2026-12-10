// Emails a quote's invoice (money still owed) or receipt (paid in full) to the customer.
// Same look as the printable page in admin (src/pages/admin/InvoicePage.jsx).
import { business } from "../../src/data/business.js";
import { formatMoney } from "../../src/utils/money.js";
import { methodLabel } from "../../src/data/paymentMethods.js";
import { stripeMethodLabel } from "../../src/data/financing.js";
import { warrantyNumber, warrantyLabel, coverageFor } from "../../src/data/warranty.js";

const LOGO_URL = "https://peakgaragedoorsco.com/email-logo.png";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
// '2026-12-09T12:00:00.000Z' or '2026-12-09' -> 'Dec 9, 2026' (Colorado time)
const longDate = (value) =>
  new Date(value.length === 10 ? `${value}T12:00:00Z` : value).toLocaleDateString("en-US", {
    timeZone: "America/Denver",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const how = (p) => (p.method === "stripe" && p.stripe_method ? stripeMethodLabel(p.stripe_method) : methodLabel(p.method));

/**
 * `quote` is the admin quote (items, payments, paid_cents, balance_cents).
 * `warranty` is its saved warranty or null. `payUrl` adds a pay button when money is owed.
 * Returns { subject, text, html }.
 */
export function renderInvoiceEmail(quote, { warranty = null, payUrl = null } = {}) {
  const paid = quote.total_cents > 0 && quote.balance_cents <= 0;
  const kind = paid ? "Receipt" : "Invoice";
  const subject = `${kind} #${quote.id} from ${business.name}${paid ? " (paid in full)" : ""}`;
  const coverage = paid && warranty ? coverageFor(warranty) : [];

  const text = [
    `Hi ${quote.customer_name},`,
    "",
    paid
      ? `Thank you for your payment! Here is your receipt for invoice #${quote.id}.`
      : `Here is your invoice #${quote.id}.`,
    "",
    ...quote.items.map((i) => `${i.description}: ${formatMoney(i.price_cents)}`),
    ...(quote.tax_cents > 0 ? [`Tax (${quote.tax_percent}%): ${formatMoney(quote.tax_cents)}`] : []),
    `Total: ${formatMoney(quote.total_cents)}`,
    ...quote.payments.map((p) => `Paid ${longDate(p.paid_at)} (${how(p)}): ${formatMoney(p.amount_cents)}`),
    paid ? "Balance: $0.00, paid in full." : `Balance due: ${formatMoney(quote.balance_cents)}`,
    ...(payUrl && !paid ? ["", `Pay online: ${payUrl}`] : []),
    ...(coverage.length
      ? ["", `Warranty ${warrantyNumber(warranty.id)}, starting ${longDate(warranty.start_date)}:`,
         ...coverage.map((c) => `- ${c.label} (${warrantyLabel(c.months)}) until ${longDate(c.ends_on)}`),
         "Keep this email for warranty service."]
      : []),
    "",
    `Questions? Call or text ${business.phone}, or reply to this email.`,
    business.name,
  ].join("\n");

  const row = (left, right, style = "") =>
    `<tr><td style="padding:8px 0;border-bottom:1px solid #EEF1F5;${style}">${left}</td><td style="padding:8px 0 8px 16px;border-bottom:1px solid #EEF1F5;text-align:right;white-space:nowrap;${style}">${right}</td></tr>`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:600px;line-height:1.5">
  <table role="presentation" width="100%" style="border-collapse:collapse;border-bottom:3px solid #C2410C;margin-bottom:16px"><tr>
    <td style="padding:0 0 14px"><img src="${LOGO_URL}" alt="${esc(business.name)}" width="140" height="72" style="display:block;border:0;height:72px;width:140px"></td>
    <td style="padding:0 0 14px;text-align:right;vertical-align:top">
      <div style="font-size:24px;font-weight:800;letter-spacing:2px">${kind.toUpperCase()}</div>
      <div style="color:#4A5568;font-size:13px">#${quote.id} · ${longDate(new Date().toISOString())}</div>
      ${paid ? '<div style="display:inline-block;margin-top:6px;padding:3px 10px;border:2px solid #166534;border-radius:6px;color:#166534;font-weight:800;font-size:13px">PAID IN FULL</div>' : ""}
    </td></tr></table>
  <p style="margin:0 0 12px">Hi ${esc(quote.customer_name)},</p>
  <p style="margin:0 0 16px">${paid ? `Thank you for your payment! Here is your receipt.` : `Here is your invoice.`}</p>
  ${quote.customer_address ? `<p style="margin:0 0 12px;color:#4A5568;font-size:13px">Job address: ${esc(quote.customer_address)}</p>` : ""}
  <table role="presentation" width="100%" style="border-collapse:collapse">
    ${quote.items.map((i) => row(esc(i.description), esc(formatMoney(i.price_cents)))).join("")}
    ${quote.tax_cents > 0 ? row(`Tax (${quote.tax_percent}%)`, esc(formatMoney(quote.tax_cents))) : ""}
    ${row("<strong>Total</strong>", `<strong>${esc(formatMoney(quote.total_cents))}</strong>`, "font-size:17px")}
    ${quote.payments.map((p) => row(`Paid ${esc(longDate(p.paid_at))} · ${esc(how(p))}`, `−${esc(formatMoney(p.amount_cents))}`, "color:#4A5568;font-size:14px")).join("")}
  </table>
  <p style="margin:14px 0;text-align:right;font-size:17px;${paid ? "color:#166534;font-weight:700" : ""}">
    ${paid ? "Balance: $0.00, paid in full. Thank you!" : `Balance due: <strong>${esc(formatMoney(quote.balance_cents))}</strong>`}
  </p>
  ${payUrl && !paid ? `<p style="margin:20px 0;text-align:center"><a href="${esc(payUrl)}" style="display:inline-block;background:#C2410C;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:6px">Pay ${esc(formatMoney(quote.balance_cents))} online</a></p>` : ""}
  ${coverage.length ? `<div style="margin:20px 0;padding:12px 14px;border:1px solid #BBF7D0;background:#F0FDF4;border-radius:8px">
    <div style="font-weight:700;margin-bottom:4px">Warranty ${esc(warrantyNumber(warranty.id))}</div>
    <div style="color:#4A5568;font-size:13px;margin-bottom:6px">Starts ${esc(longDate(warranty.start_date))}</div>
    ${coverage.map((c) => `<div style="font-size:14px">${esc(c.label)} (${esc(warrantyLabel(c.months))}): until ${esc(longDate(c.ends_on))}</div>`).join("")}
    <div style="color:#4A5568;font-size:13px;margin-top:6px">Keep this email for warranty service.</div>
  </div>` : ""}
  <p style="margin:16px 0 4px">Questions? Call or text ${esc(business.phone)}, or reply to this email.</p>
  <p style="margin:0;color:#4A5568">${esc(business.name)} · ${esc(business.city)}</p>
</div>`;

  return { subject, text, html };
}

/** Sends it. `to` is the customer's email; the admin gets a copy and replies go to them. */
export async function sendInvoiceEmail(env, { to, adminEmail, ...rendered }) {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    return { ok: false, error: "Email is not set up (RESEND_API_KEY and FROM_EMAIL)." };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL, to: [to], bcc: [adminEmail], reply_to: adminEmail, ...rendered }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text());
      return { ok: false, error: "The email service refused it. Try again in a minute." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Could not reach Resend:", err);
    return { ok: false, error: "Could not reach the email service. Try again in a minute." };
  }
}
