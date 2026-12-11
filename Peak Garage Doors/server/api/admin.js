// Admin API: /api/admin/...  Only for the people in ADMIN_EMAILS.
// Every route below goes through requireAdmin first, like router.use(requireAdmin) in Express.
//
//   GET   /api/admin/me                  who is signed in
//   GET   /api/admin/estimates           estimate requests, newest first (?status=new to filter)
//   GET   /api/admin/estimates/:id       one request
//   PATCH /api/admin/estimates/:id       change its status and notes
//   GET   /api/admin/estimates/:id/photos/:n   one of the customer's photos (n = 1, 2, 3...)
//   DELETE /api/admin/estimates/:id      delete a request marked Lost (and its photos)
//   /api/admin/quotes/...                quotes (see server/api/quotes.js)
//   /api/admin/jobs/...                  the job schedule (see server/api/jobs.js)
//   /api/admin/orders/...                material orders (see server/api/orders.js)
//   /api/admin/products/...              the price list (see server/api/products.js)
//   /api/admin/reviews/...               approve or hide customer reviews (see server/api/adminReviews.js)
import { Hono } from "hono";
import requireAdmin from "#middleware/requireAdmin";
import { photoKey, deletePhotos } from "#utils/photoStore";
import quotesRouter from "#api/quotes";
import jobsRouter from "#api/jobs";
import ordersRouter from "#api/orders";
import productsRouter from "#api/products";
import warrantiesRouter from "#api/warranties";
import billingRouter from "#api/billing";
import adminReviewsRouter from "#api/adminReviews";
import { statusIds } from "../../src/data/estimateStatuses.js";
import {
  listEstimates,
  countEstimatesByStatus,
  getEstimate,
  updateEstimate,
  deleteEstimate,
} from "#db/queries/estimates";

const router = new Hono();
export default router;

router.use("*", requireAdmin);

// Admin answers are private: browsers and Cloudflare must never cache them.
router.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

// Quotes get their own file. Mounted after requireAdmin, so they're protected too.
// Express: router.use("/quotes", quotesRouter)
router.route("/quotes", quotesRouter);
router.route("/jobs", jobsRouter);
router.route("/orders", ordersRouter);
router.route("/products", productsRouter);
router.route("/warranties", warrantiesRouter);
router.route("/billing", billingRouter);
router.route("/reviews", adminReviewsRouter);

router.get("/me", (c) => c.json({ ok: true, email: c.get("adminEmail") }));

router.get("/estimates", async (c) => {
  const status = c.req.query("status") || null;
  if (status && !statusIds.includes(status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  const [estimates, counts] = await Promise.all([
    listEstimates(c.env.DB, status),
    countEstimatesByStatus(c.env.DB),
  ]);
  return c.json({ ok: true, estimates, counts });
});

// Express: req.params.id    Hono: c.req.param("id")
const readId = (c) => {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
};

router.get("/estimates/:id", async (c) => {
  const id = readId(c);
  const estimate = id && (await getEstimate(c.env.DB, id));
  if (!estimate) return c.json({ ok: false, error: "Not found." }, 404);
  return c.json({ ok: true, estimate });
});

// Sends the photo straight from storage. Only reachable after requireAdmin,
// so photo addresses are useless to anyone who isn't signed in.
router.get("/estimates/:id/photos/:n", async (c) => {
  const id = readId(c);
  const n = Number(c.req.param("n"));
  const estimate = id && (await getEstimate(c.env.DB, id));
  if (!estimate || !Number.isInteger(n) || n < 1 || n > estimate.photos_stored || !c.env.PHOTOS) {
    return c.json({ ok: false, error: "Photo not found." }, 404);
  }
  const photo = await c.env.PHOTOS.get(photoKey(id, n));
  if (!photo) return c.json({ ok: false, error: "Photo not found." }, 404);
  return new Response(photo.body, {
    headers: { "Content-Type": photo.httpMetadata?.contentType || "image/jpeg" },
  });
});

// Only requests marked Lost can be deleted, so a real lead can't be removed by one wrong tap.
router.delete("/estimates/:id", async (c) => {
  const id = readId(c);
  const estimate = id && (await getEstimate(c.env.DB, id));
  if (!estimate) return c.json({ ok: false, error: "Not found." }, 404);
  if (estimate.status !== "lost") {
    return c.json({ ok: false, error: "Mark it Lost first, then delete it." }, 400);
  }
  if (estimate.photos_stored && c.env.PHOTOS) {
    // If storage is down, still delete the request; the photos would just stay unseen
    await deletePhotos(c.env.PHOTOS, id, estimate.photos_stored).catch((err) =>
      console.error(`Could not delete photos of estimate ${id}:`, err),
    );
  }
  await deleteEstimate(c.env.DB, id);
  return c.json({ ok: true });
});

router.patch("/estimates/:id", async (c) => {
  const id = readId(c);
  const current = id && (await getEstimate(c.env.DB, id));
  if (!current) return c.json({ ok: false, error: "Not found." }, 404);

  const body = await c.req.json().catch(() => null);
  if (!body) return c.json({ ok: false, error: "Request body is required." }, 400);

  // Only change what was sent; keep the rest as it is.
  const status = body.status ?? current.status;
  const notes = body.notes === undefined ? current.notes : String(body.notes);
  if (!statusIds.includes(status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  if (notes && notes.length > 5000) {
    return c.json({ ok: false, error: "Notes are too long (5,000 characters max)." }, 400);
  }

  const estimate = await updateEstimate(
    c.env.DB,
    id,
    { status, notes: notes?.trim() },
    c.get("adminEmail"),
  );
  return c.json({ ok: true, estimate });
});
