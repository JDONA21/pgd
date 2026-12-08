// Emails a customer a short "how did we do?" note with a link to leave a Google review.
// The link goes to /review on our site, which forwards to Google (see ReviewPage.jsx).
import { business } from "../../src/data/business.js";
import { firstName, reviewLink } from "../../src/utils/reviewMessage.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/**
 * Sends the review request. Returns { ok: true } or { ok: false, error }.
 * Express equivalent: same function, called from an app.post route handler.
 */
export async function sendReviewEmail(env, { to, customerName }) {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    return { ok: false, error: "Email is not set up (RESEND_API_KEY and FROM_EMAIL)." };
  }
  const link = reviewLink;
  const name = firstName(customerName);
  const subject = `Thanks from ${business.name}. How did we do?`;
  const text = [
    `Hi ${name},`,
    "",
    `Thanks for choosing ${business.name}! If you have a minute, a quick Google review would mean a lot to our family business and helps other families find us.`,
    "",
    `Leave a review: ${link}`,
    "",
    `If anything isn't right with your door, just reply or call ${business.phone} and we'll make it right.`,
    "",
    business.name,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:560px;line-height:1.5">
  <p>Hi ${esc(name)},</p>
  <p>Thanks for choosing ${esc(business.name)}! If you have a minute, a quick Google review would mean a lot to our family business and helps other families find us.</p>
  <p style="margin:24px 0"><a href="${esc(link)}" style="display:inline-block;background:#C2410C;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:6px">⭐ Leave a review</a></p>
  <p>If anything isn't right with your door, just reply or call ${esc(business.phone)} and we'll make it right.</p>
  <p>${esc(business.name)}</p>
</div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      // Replies go to the office inbox, which forwards to the whole team
      body: JSON.stringify({ from: env.FROM_EMAIL, to: [to], reply_to: business.email, subject, text, html }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text());
      return { ok: false, error: "The email service refused it. Try again in a minute." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Could not send review email:", err);
    return { ok: false, error: "Could not reach the email service." };
  }
}
