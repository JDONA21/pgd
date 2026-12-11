// Admin API: /api/admin/reviews/...  (mounted after requireAdmin in admin.js)
//
//   GET    /api/admin/reviews?status=pending   reviews, newest first, plus counts per status
//   PATCH  /api/admin/reviews/:id              { status: "approved" | "hidden" | "pending" }
//   DELETE /api/admin/reviews/:id
import { Hono } from "hono";
import {
  listReviews,
  countReviewsByStatus,
  getReview,
  setReviewStatus,
  deleteReview,
} from "#db/queries/reviews";

const router = new Hono();
export default router;

const STATUSES = ["pending", "approved", "hidden"];
const notFound = (c) => c.json({ ok: false, error: "Review not found." }, 404);

async function findReview(c) {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? getReview(c.env.DB, id) : null;
}

router.get("/", async (c) => {
  const status = c.req.query("status") || null;
  if (status && !STATUSES.includes(status)) return c.json({ ok: false, error: "Unknown status." }, 400);
  const [reviews, counts] = await Promise.all([
    listReviews(c.env.DB, status),
    countReviewsByStatus(c.env.DB),
  ]);
  return c.json({ ok: true, reviews, counts });
});

router.patch("/:id", async (c) => {
  const review = await findReview(c);
  if (!review) return notFound(c);
  const body = await c.req.json().catch(() => null);
  if (!STATUSES.includes(body?.status)) return c.json({ ok: false, error: "Pick approved, hidden or pending." }, 400);
  const saved = await setReviewStatus(c.env.DB, review.id, body.status, c.get("adminEmail"));
  return c.json({ ok: true, review: saved });
});

router.delete("/:id", async (c) => {
  const review = await findReview(c);
  if (!review) return notFound(c);
  await deleteReview(c.env.DB, review.id);
  return c.json({ ok: true });
});
