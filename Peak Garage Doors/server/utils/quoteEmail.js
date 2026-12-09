// Emails a quote to the customer through Resend.
// Uses FROM_EMAIL (your verified domain). Resend's test sender can't email customers.
import { business } from "../../src/data/business.js";
import { formatMoney } from "../../src/utils/money.js";
import { financing, financingLine } from "../../src/data/financing.js";

// The logo is a PNG on the live site: many email apps (like Outlook) can't show .webp.
// Its navy background is part of the picture, so it still shows when a phone's
// dark mode recolors the email (apps recolor backgrounds, never pictures).
const LOGO_URL = "https://peakgaragedoorsco.com/email-logo.png";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// "2027-01-04" -> "January 4, 2027"
const formatDate = (ymd) =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "America/Denver",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

// "50% deposit ($1,669.56) due upon approval"
const depositLine = (q) =>
  `${q.deposit_percent}% deposit (${formatMoney(q.deposit_cents)}) due upon approval`;

/**
 * Sends the quote to quote.customer_email. The admin who sends it gets a copy,
 * and the customer's replies go to them.
 * Returns { ok: true } or { ok: false, error }.
 */
export async function sendQuoteEmail(env, quote, adminEmail, payUrl = null) {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    return { ok: false, error: "Email is not set up (RESEND_API_KEY and FROM_EMAIL)." };
  }
  if (!quote.customer_email) {
    return { ok: false, error: "Add the customer's email to send this quote." };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [quote.customer_email],
        bcc: [adminEmail],
        reply_to: adminEmail,
        ...renderQuoteEmail(quote, { payUrl }),
      }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text());
      return { ok: false, error: "The email service refused the quote. Try again in a minute." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Could not reach Resend:", err);
    return { ok: false, error: "Could not reach the email service. Try again in a minute." };
  }
}

/**
 * The quote email's subject, text and HTML, without sending it.
 * Used for sending, and for the "review before sending" screen on the admin page.
 * A quote that isn't saved yet has no number (id), so the number is left out.
 * `payUrl` adds a "Pay deposit" button (the customer's online pay page).
 */
export function renderQuoteEmail(quote, { payUrl = null } = {}) {
  return {
    subject: `Your quote from ${business.name}${quote.id ? ` (#${quote.id})` : ""}`,
    text: toText(quote, payUrl),
    html: toHtml(quote, payUrl),
  };
}

function toText(q, payUrl) {
  const lines = [
    `Hi ${q.customer_name},`,
    "",
    `Thank you for choosing ${business.name}. Here is your quote${q.id ? ` #${q.id}` : ""}:`,
    ...(q.customer_address ? [`Job address: ${q.customer_address}`] : []),
    ...(q.job_description ? ["", q.job_description] : []),
    "",
    ...q.items.map((item) => `${item.description}: ${formatMoney(item.price_cents)}`),
    "",
    ...(q.tax_cents ? [`Subtotal: ${formatMoney(q.subtotal_cents)}`, `Tax (${q.tax_percent}%): ${formatMoney(q.tax_cents)}`] : []),
    `Total: ${formatMoney(q.total_cents)}`,
    ...(q.deposit_cents ? [`${depositLine(q)}.`] : []),
    ...(payUrl
      ? [
          q.deposit_cents
            ? `Approve online: pay your deposit or the full amount at ${payUrl}`
            : `Approve and pay online: ${payUrl}`,
          ...(financing.available ? [financingLine] : []),
        ]
      : []),
    ...(q.valid_until ? [`Valid until ${formatDate(q.valid_until)}`] : []),
    ...(q.notes ? ["", q.notes] : []),
    "",
    `Questions, or ready to schedule? Call or text ${business.phone}, or reply to this email.`,
    "",
    business.name,
    business.tagline,
    business.city,
  ];
  return lines.join("\n");
}

function toHtml(q, payUrl) {
  const row = (label, value, strong = false) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #E2E6EC;${strong ? "font-weight:700;font-size:17px" : ""}">${label}</td>
      <td style="padding:8px 0;border-bottom:1px solid #E2E6EC;text-align:right;white-space:nowrap;${strong ? "font-weight:700;font-size:17px" : ""}">${value}</td>
    </tr>`;
  const tel = `tel:+1${business.phone.replace(/\D/g, "")}`;

  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:560px;margin:0 auto">
  <div style="background:#0F1B2D;color:#fff;padding:18px 20px;border-bottom:4px solid #C2410C">
    <img src="${LOGO_URL}" alt="${esc(business.name)}" width="179" height="92" style="display:block;border:0;height:92px;width:179px">
    <div style="font-size:13px;color:#C9D2DE;margin-top:6px">${esc(business.tagline)}</div>
  </div>
  <div style="padding:20px">
    <p style="margin:0 0 12px">Hi ${esc(q.customer_name)},</p>
    <p style="margin:0 0 16px">Thank you for choosing ${esc(business.name)}. Here is your quote${q.id ? ` <strong>#${q.id}</strong>` : ""}.</p>
    ${q.customer_address ? `<p style="margin:0 0 16px;color:#4A5568">Job address: <strong style="color:#0F1B2D">${esc(q.customer_address)}</strong></p>` : ""}
    ${q.job_description ? `<p style="margin:0 0 16px;padding:12px;border-left:4px solid #C2410C;background:#F4F5F7;white-space:pre-wrap">${esc(q.job_description).replace(/\n/g, "<br>")}</p>` : ""}
    <table style="width:100%;border-collapse:collapse">
      ${q.items.map((item) => row(esc(item.description), formatMoney(item.price_cents))).join("")}
      ${q.tax_cents ? row("Subtotal", formatMoney(q.subtotal_cents)) + row(`Tax (${q.tax_percent}%)`, formatMoney(q.tax_cents)) : ""}
      ${row("Total", formatMoney(q.total_cents), true)}
    </table>
    ${q.deposit_cents ? `<p style="margin:14px 0 0;padding:10px 12px;background:#FFF1E8;border-radius:8px"><strong>${esc(depositLine(q))}.</strong></p>` : ""}
    ${payUrl ? `<p style="margin:16px 0 0;text-align:center"><a href="${esc(payUrl)}" style="display:inline-block;background:#C2410C;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:8px">${q.deposit_cents ? `Approve &amp; pay ${esc(formatMoney(q.deposit_cents))} deposit` : `Approve &amp; pay ${esc(formatMoney(q.total_cents))}`}</a></p>
    <p style="margin:8px 0 0;text-align:center;color:#4A5568;font-size:13px">${q.deposit_cents ? "Or pay the full amount on the same page. " : ""}Secure payment by card, Apple Pay or Google Pay.</p>
    ${financing.available ? `<p style="margin:8px 0 0;text-align:center;color:#0F1B2D;font-size:14px;font-weight:700">${esc(financingLine)}</p>` : ""}` : ""}
    ${q.valid_until ? `<p style="margin:6px 0 0;color:#4A5568">Valid until ${esc(formatDate(q.valid_until))}</p>` : ""}
    ${q.notes ? `<p style="margin:16px 0 0;padding:12px;background:#F4F5F7;border-radius:8px;white-space:pre-wrap">${esc(q.notes).replace(/\n/g, "<br>")}</p>` : ""}
    <p style="margin:20px 0 0">Questions, or ready to schedule? Call or text <a href="${tel}" style="color:#C2410C;font-weight:700">${esc(business.phone)}</a>, or just reply to this email.</p>
  </div>
  <div style="padding:14px 20px;color:#4A5568;font-size:13px;border-top:1px solid #E2E6EC">
    ${esc(business.name)} · ${esc(business.city)} · Serving since ${business.founded}
  </div>
</div>`;
}
