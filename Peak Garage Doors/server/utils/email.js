// Sends email through Resend (https://resend.com).
// Settings come from env (Cloudflare secrets, or .dev.vars locally):
//   RESEND_API_KEY  secret API key
//   NOTIFY_EMAIL    who receives requests; separate several with commas
//                   (extra addresses need a verified domain in Resend)
//   FROM_EMAIL      optional sender; defaults to Resend's test sender

const DEFAULT_FROM = "Peak Garage Doors Website <onboarding@resend.dev>";

/**
 * Emails a new estimate request to the business, with any photos attached.
 * Returns true when Resend accepts it.
 */
export async function sendEstimateEmail(env, e, createdAt, photos = []) {
  const recipients = String(env.NOTIFY_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!env.RESEND_API_KEY || recipients.length === 0) {
    console.error(
      "Email is not configured: set RESEND_API_KEY and NOTIFY_EMAIL.",
    );
    return false;
  }

  const when = new Date(createdAt).toLocaleString("en-US", {
    timeZone: "America/Denver",
  });
  const number = e.id ? ` #${e.id}` : "";
  const lines = [
    ...(e.id ? [`Estimate #${e.id}`, ""] : []),
    `Name:    ${e.name}`,
    `Phone:   ${e.phone}`,
    `Email:   ${e.email || "(not given)"}`,
    `Service: ${e.service}`,
    "",
    "Message:",
    e.message || "(none)",
    "",
    photos.length ? `Photos: ${photos.length} attached` : "Photos: none",
    "",
    `Received ${when} (Mountain Time) from the website.`,
  ];

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL || DEFAULT_FROM,
        to: recipients,
        // Hitting "Reply" answers the customer directly when they gave an email.
        ...(e.email ? { reply_to: e.email } : {}),
        subject: `New estimate request${number}: ${e.service} (${e.name})`,
        text: lines.join("\n"),
        html: toHtml(e, when, photos.length, number),
        // Resend takes each attachment as base64 text plus a file name.
        ...(photos.length ? { attachments: photos } : {}),
      }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Could not reach Resend:", err);
    return false;
  }
}

function toHtml(e, when, photoCount = 0, number = "") {
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const tel = `tel:+1${e.phone.replace(/\D/g, "").slice(-10)}`;
  const row = (label, value) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#4A5568;vertical-align:top">${label}</td><td style="padding:6px 0">${value}</td></tr>`;
  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D">
  <h2 style="margin:0 0 12px">New estimate request${number}</h2>
  <table style="border-collapse:collapse">
    ${row("Name", `<strong>${esc(e.name)}</strong>`)}
    ${row("Phone", `<a href="${tel}">${esc(e.phone)}</a>`)}
    ${row("Email", e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : "(not given)")}
    ${row("Service", esc(e.service))}
    ${row("Message", esc(e.message || "(none)").replace(/\n/g, "<br>"))}
    ${row("Photos", photoCount ? `${photoCount} attached` : "none")}
  </table>
  <p style="color:#4A5568;font-size:13px;margin-top:16px">Received ${esc(when)} (Mountain Time) from the website.</p>
</div>`;
}
