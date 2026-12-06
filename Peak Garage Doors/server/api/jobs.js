// Schedule API: /api/admin/jobs/...
// Mounted inside the admin router (server/api/admin.js), so requireAdmin runs first.
//
//   GET    /api/admin/jobs?from=2026-12-07&to=2026-12-13&assigned=joseph
//   GET    /api/admin/jobs/:id
//   POST   /api/admin/jobs               add a job
//   PUT    /api/admin/jobs/:id           save changes
//   PATCH  /api/admin/jobs/:id/status    change status only
//   DELETE /api/admin/jobs/:id           remove from the schedule
import { Hono } from "hono";
import { jobStatusIds } from "../../src/data/jobStatuses.js";
import { validateJob } from "#utils/validateJob";
import { listJobs, getJob, createJob, updateJob, setJobStatus, deleteJob } from "#db/queries/jobs";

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
  return c.json({ ok: true, job: saved });
});

router.delete("/:id", async (c) => {
  const job = await findJob(c);
  if (!job) return notFound(c);
  await deleteJob(c.env.DB, job.id);
  return c.json({ ok: true });
});
