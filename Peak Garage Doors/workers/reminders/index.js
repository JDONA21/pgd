// Daily reminder: emails the team about material orders that need picking up.
//
// Runs every morning (see crons in wrangler.toml). It looks for orders still marked
// "Ordered" that are late, due today, or due tomorrow, and emails one summary to
// NOTIFY_EMAIL. On days with nothing due, it sends nothing.
//
// Settings (Worker secrets): RESEND_API_KEY, FROM_EMAIL, NOTIFY_EMAIL

const SCHEDULE_URL = "https://peakgaragedoorsco.com/admin/schedule";

// Dates are Colorado dates, like '2026-12-07'
const coloradoToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Denver" });
const addDays = (ymd, days) =>
  new Date(new Date(`${ymd}T12:00:00Z`).getTime() + days * 86400000).toISOString().slice(0, 10);
const formatDay = (ymd) =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** Orders still waiting that are late, due today, or due tomorrow, grouped. */
export async function findDueOrders(db, today) {
  const { results } = await db
    .prepare(
      `SELECT * FROM orders
       WHERE status = 'ordered' AND expected_date <= ?
       ORDER BY expected_date, id`,
    )
    .bind(addDays(today, 1))
    .all();
  return {
    late: results.filter((o) => o.expected_date < today),
    today: results.filter((o) => o.expected_date === today),
    tomorrow: results.filter((o) => o.expected_date === addDays(today, 1)),
  };
}

/** The email's subject, text and HTML. Returns null when nothing is due. */
export function buildReminder(groups) {
  const total = groups.late.length + groups.today.length + groups.tomorrow.length;
  if (total === 0) return null;

  const parts = [
    groups.today.length && `${groups.today.length} today`,
    groups.tomorrow.length && `${groups.tomorrow.length} tomorrow`,
    groups.late.length && `${groups.late.length} late`,
  ].filter(Boolean);
  const subject = `Material arriving: ${parts.join(", ")}`;

  const describe = (o) =>
    [o.customer_name && `for ${o.customer_name}`, o.supplier, o.order_number && `#${o.order_number}`]
      .filter(Boolean)
      .join(" · ");

  const sections = [
    ["Late (still not marked arrived)", groups.late, "#B91C1C"],
    ["Arriving today", groups.today, "#C2410C"],
    ["Arriving tomorrow", groups.tomorrow, "#92400E"],
  ].filter(([, list]) => list.length);

  const text = [
    "Material orders to plan pickup for:",
    "",
    ...sections.flatMap(([title, list]) => [
      `${title}:`,
      ...list.map((o) => `- ${o.item} (${formatDay(o.expected_date)})${describe(o) ? `, ${describe(o)}` : ""}`),
      "",
    ]),
    `Open the schedule: ${SCHEDULE_URL}`,
    "When it's in, mark it Arrived, then Picked up, and these reminders stop.",
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D;max-width:560px">
  <h2 style="margin:0 0 4px">📦 Material to pick up</h2>
  <p style="margin:0 0 16px;color:#4A5568">Plan the pickups, then update each order on the schedule.</p>
  ${sections
    .map(
      ([title, list, color]) => `
  <h3 style="margin:16px 0 6px;color:${color};font-size:15px">${esc(title)}</h3>
  ${list
    .map(
      (o) => `<div style="padding:10px 12px;margin-bottom:6px;background:#FFFBEB;border-left:4px solid ${color};border-radius:6px">
    <strong>${esc(o.item)}</strong><br>
    <span style="color:#4A5568;font-size:13px">${esc(formatDay(o.expected_date))}${describe(o) ? ` · ${esc(describe(o))}` : ""}</span>
  </div>`,
    )
    .join("")}`,
    )
    .join("")}
  <p style="margin:20px 0 0"><a href="${SCHEDULE_URL}" style="display:inline-block;background:#C2410C;color:#fff;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:6px">Open the schedule</a></p>
  <p style="margin:14px 0 0;color:#4A5568;font-size:13px">When an order is in, mark it Arrived, then Picked up, and these reminders stop.</p>
</div>`;

  return { subject, text, html };
}

async function sendReminder(env) {
  const email = buildReminder(await findDueOrders(env.DB, coloradoToday()));
  if (!email) return; // nothing due today

  const to = String(env.NOTIFY_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL || to.length === 0) {
    console.error("Reminder not sent: set RESEND_API_KEY, FROM_EMAIL and NOTIFY_EMAIL.");
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.FROM_EMAIL, to, ...email }),
  });
  if (!res.ok) console.error("Resend error", res.status, await res.text());
}

export default {
  // Cloudflare calls this on the cron schedule in wrangler.toml
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendReminder(env));
  },
};
