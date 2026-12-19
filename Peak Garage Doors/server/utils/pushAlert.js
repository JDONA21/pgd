// Phone alert for new estimate requests, sent through Pushover
// (https://pushover.net). Each team member has the Pushover app; the alert goes
// to a Pushover "group", so adding or removing people happens in the Pushover
// dashboard, not in code.
//
// Secrets (never in code, never committed):
//   PUSHOVER_TOKEN  the app's API token (from pushover.net > Create an Application)
//   PUSHOVER_USER   the group key (or one person's user key for testing)
//
// Express comparison: same as calling an outside API with fetch() from a route;
// the keys come from c.env here instead of process.env.

const API_URL = "https://api.pushover.net/1/messages.json";
const MAX_MESSAGE = 1024; // Pushover's limit for the message body
const MAX_ATTACHMENT_CHARS = 6_900_000; // about 5 MB once decoded, Pushover's limit

/**
 * Sends "New estimate" to the team's phones. Returns true if Pushover accepted it.
 * Never throws: an alert problem must not stop the estimate from being saved or emailed.
 * `adminUrl` is the admin page link shown in the alert.
 */
export async function sendEstimateAlert(env, estimate, photos, adminUrl) {
  if (!env.PUSHOVER_TOKEN || !env.PUSHOVER_USER) return false; // not set up: skip quietly

  const lines = [
    estimate.service,
    `Phone: ${estimate.phone}`,
    estimate.email && `Email: ${estimate.email}`,
    estimate.message && `\n${estimate.message}`,
    photos.length > 0 && `\n${photos.length} photo${photos.length === 1 ? "" : "s"} attached`,
  ].filter(Boolean);

  // URLSearchParams sends the form the way Pushover expects
  // (like a regular HTML form post).
  const form = new URLSearchParams({
    token: env.PUSHOVER_TOKEN,
    user: env.PUSHOVER_USER,
    title: `New estimate${estimate.id ? ` #${estimate.id}` : ""}: ${estimate.name}`.slice(0, 250),
    message: lines.join("\n").slice(0, MAX_MESSAGE),
    url: adminUrl,
    url_title: "Open in admin",
  });

  // One picture per alert: the first photo, already a small JPEG from the form.
  const first = photos[0]?.content;
  if (first && first.length <= MAX_ATTACHMENT_CHARS) {
    form.set("attachment_base64", first);
    form.set("attachment_type", "image/jpeg");
  }

  try {
    const res = await fetch(API_URL, { method: "POST", body: form });
    if (!res.ok) {
      console.error("Pushover alert failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Pushover alert failed:", err);
    return false;
  }
}

/**
 * Sends "New review" to the team's phones so someone approves it.
 * Same rules as sendEstimateAlert: returns true/false and never throws.
 */
export async function sendReviewAlert(env, review, adminUrl) {
  if (!env.PUSHOVER_TOKEN || !env.PUSHOVER_USER) return false;

  const form = new URLSearchParams({
    token: env.PUSHOVER_TOKEN,
    user: env.PUSHOVER_USER,
    title: `New ${review.stars}-star review: ${review.name}`.slice(0, 250),
    message: `${"★".repeat(review.stars)}${"☆".repeat(5 - review.stars)}\n${review.text}\n\nApprove it to show it on the website.`.slice(0, MAX_MESSAGE),
    url: adminUrl,
    url_title: "Review it in admin",
  });

  try {
    const res = await fetch(API_URL, { method: "POST", body: form });
    if (!res.ok) {
      console.error("Pushover alert failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Pushover alert failed:", err);
    return false;
  }
}

/**
 * Sends "Quote approved" to the team's phones when a customer approves a quote
 * on their quote page (from the text or email link). The deposit may still be owed.
 * Same rules as sendEstimateAlert: returns true/false and never throws.
 */
export async function sendQuoteApprovedAlert(env, quote, adminUrl) {
  if (!env.PUSHOVER_TOKEN || !env.PUSHOVER_USER) return false;

  const total = `$${(quote.total_cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const form = new URLSearchParams({
    token: env.PUSHOVER_TOKEN,
    user: env.PUSHOVER_USER,
    title: `Quote #${quote.id} approved: ${quote.customer_name}`.slice(0, 250),
    message: [
      `Total ${total}`,
      quote.customer_address,
      quote.customer_phone && `Phone: ${quote.customer_phone}`,
      "\nApproved online. Check whether the deposit was paid before scheduling.",
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, MAX_MESSAGE),
    url: adminUrl,
    url_title: "Open the quote",
  });

  try {
    const res = await fetch(API_URL, { method: "POST", body: form });
    if (!res.ok) {
      console.error("Pushover alert failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Pushover alert failed:", err);
    return false;
  }
}
