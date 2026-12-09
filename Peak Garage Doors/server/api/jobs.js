// Schedule API: /api/admin/jobs/...
// Mounted inside the admin router (server/api/admin.js), so requireAdmin runs first.
//
//   GET    /api/admin/jobs?from=2026-12-07&to=2026-12-13&assigned=joseph
//   GET    /api/admin/jobs/:id
//   POST   /api/admin/jobs               add a job
//   PUT    /api/admin/jobs/:id           save changes
//   PATCH  /api/admin/jobs/:id/status    change status only
//   DELETE /api/admin/jobs/:id           remove from the schedule
//   POST   /api/admin/jobs/:id/review    ask the customer for a review ({ via: 'email' | 'text' })
import { Hono } from "hono";
import { jobStatusIds } from "../../src/data/jobStatuses.js";
import { validateJob } from "#utils/validateJob";
import { listJobs, getJob, createJob, updateJob, setJobStatus, deleteJob, markReviewRequested } from "#db/queries/jobs";
import { getQuote, markQuoteReviewRequested } from "#db/queries/quotes";
import { sendReviewEmail } from "#utils/reviewEmail";
import { askForReviewIfPaidInFull } from "#utils/reviewRequest";
import { business } from "../../src/data/business.js";

const router = new Hono();
export default router;

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const readId = (c) => {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
};
const findJob = async (c) => {
  const id = readId(c);
  return id ? getJob(c.env.DB, id) : null;
};
const notFound = (c) => c.json({ ok: false, error: "Job not found." }, 404);

router.get("/", async (c) => {
  const from = c.req.query("from");
  const to = c.req.query("to");
  if (!isDate(from) || !isDate(to) || to < from) {
    return c.json({ ok: false, error: "Pick a date range." }, 400);
  }
  const jobs = await listJobs(c.env.DB, from, to, c.req.query("assigned") || null);
  return c.json({ ok: true, jobs });
});

router.get("/:id", async (c) => {
  const job = await findJob(c);
  return job ? c.json({ ok: true, job }) : notFound(c);
});

router.post("/", async (c) => {
  const { job, error } = validateJob(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await createJob(c.env.DB, job, c.get("adminEmail"));
  return c.json({ ok: true, job: saved }, 201);
});

router.put("/:id", async (c) => {
  const current = await findJob(c);
  if (!current) return notFound(c);
  const { job, error } = validateJob(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await updateJob(c.env.DB, current.id, job, c.get("adminEmail"));
  return c.json({ ok: true, job: saved });
});

router.patch("/:id/status", async (c) => {
  const job = await findJob(c);
  if (!job) return notFound(c);
  const body = await c.req.json().catch(() => null);
  if (!jobStatusIds.includes(body?.status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  const saved = await setJobStatus(c.env.DB, job.id, body.status, c.get("adminEmail"));
  // Just finished and already paid in full? Email the review request (after replying)
  if (body.status === "done" && saved.quote_id) {
    c.executionCtx.waitUntil(askForReviewIfPaidInFull(c.env, saved.quote_id));
  }
  return c.json({ ok: true, job: saved });
});

router.delete("/:id", async (c) => {
  const job = await findJob(c);
  if (!job) return notFound(c);
  await deleteJob(c.env.DB, job.id);
  return c.json({ ok: true });
});

// GET /:id/review-info: the customer's email (from the linked quote) and whether
// they were already asked, so the job page can show the right buttons.
router.get("/:id/review-info", async (c) => {
  const job = await findJob(c);
  if (!job) return notFound(c);
  const quote = job.quote_id ? await getQuote(c.env.DB, job.quote_id) : null;
  return c.json({
    ok: true,
    email: quote?.customer_email || null,
    requested_at: job.review_requested_at || quote?.review_requested_at || null,
    requested_via: job.review_requested_via || (quote?.review_requested_at ? "email" : null),
  });
});

// POST /:id/review  { via: "email" }  sends the email now
//                   { via: "text" }   just records it (the admin's phone sends the text)
router.post("/:id/review", async (c) => {
  const job = await findJob(c);
  if (!job) return notFound(c);
  if (!business.reviewUrl) {
    return c.json({ ok: false, error: "Add the Google review link (reviewUrl in business.js) first." }, 400);
  }
  const body = await c.req.json().catch(() => null);
  const via = body?.via;
  if (via !== "email" && via !== "text") return c.json({ ok: false, error: "Pick email or text." }, 400);

  const quote = job.quote_id ? await getQuote(c.env.DB, job.quote_id) : null;
  if (via === "email") {
    if (!quote?.customer_email) {
      return c.json({ ok: false, error: "No email for this customer. Add it on the quote, or send a text." }, 400);
    }
    const sent = await sendReviewEmail(c.env, { to: quote.customer_email, customerName: job.customer_name });
    if (!sent.ok) return c.json({ ok: false, error: sent.error }, 502);
  }

  const saved = await markReviewRequested(c.env.DB, job.id, via, c.get("adminEmail"));
  if (quote) await markQuoteReviewRequested(c.env.DB, quote.id);
  return c.json({ ok: true, job: saved });
});
