// Public reviews API (no sign-in):
//   GET  /api/reviews   approved reviews for the home page
//   POST /api/reviews   a customer leaves a review from /review (saved as pending)
// Admins approve or hide them in /admin/reviews (see server/api/adminReviews.js).
import { Hono } from "hono";
import requireBody from "#middleware/requireBody";
import { cleanReview, validateReview, shortName } from "#utils/validateReview";
import { createReview, listApprovedReviews } from "#db/queries/reviews";
import { sendReviewAlert } from "#utils/pushAlert";

const router = new Hono();
export default router;

router.get("/", async (c) => {
  const rows = c.env.DB ? await listApprovedReviews(c.env.DB) : [];
  // Full names stay private: the site only ever gets "Maria G."
  const reviews = rows.map((r) => ({ ...r, name: shortName(r.name) }));
  // Let browsers and Cloudflare reuse this for 5 minutes so the home page stays fast
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ ok: true, reviews });
});

router.post("/", requireBody(["name", "stars", "text"]), async (c) => {
  const body = await c.req.json();

  // Honeypot, same as the estimate form: bots fill in the hidden field
  if (body.company) return c.json({ ok: true });

  const review = cleanReview(body);
  const error = validateReview(review);
  if (error) return c.json({ ok: false, error }, 400);

  const id = await createReview(c.env.DB, review, new Date().toISOString());

  // Buzz the team so someone approves it (in the background; skipped if Pushover isn't set up)
  const adminUrl = `${new URL(c.req.url).origin}/admin/reviews`;
  const alert = sendReviewAlert(c.env, { ...review, id }, adminUrl);
  try {
    c.executionCtx.waitUntil(alert);
  } catch {
    await alert;
  }

  return c.json({ ok: true }, 201);
});
