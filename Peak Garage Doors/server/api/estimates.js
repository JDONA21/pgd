// POST /api/estimate: receives an estimate request from the website form,
// saves it to the database and emails it to the business.
//
// Hono router, used like an Express router:
//   Express: const router = express.Router();   Hono: const router = new Hono();
//   Express: router.post("/", (req, res) => …)  Hono: router.post("/", (c) => …)
import { Hono } from "hono";
import requireBody from "#middleware/requireBody";
import {
  cleanEstimate,
  validateEstimate,
  validatePhotos,
} from "#utils/validateEstimate";
import { sendEstimateEmail } from "#utils/email";
import { createEstimate, markEstimateEmailed, markPhotosStored } from "#db/queries/estimates";
import { savePhotos } from "#utils/photoStore";
import { sendEstimateAlert } from "#utils/pushAlert";

const router = new Hono();
export default router;

router.post("/", requireBody(["name", "phone", "service"]), async (c) => {
  const body = await c.req.json();

  // Honeypot: a hidden field real visitors never see. Bots fill it in.
  // Pretend it worked so the bot moves on, but don't save or send anything.
  if (body.company) return c.json({ ok: true });

  const estimate = cleanEstimate(body);
  const error = validateEstimate(estimate);
  if (error) return c.json({ ok: false, error }, 400);

  // Optional photos of the problem, attached to the email.
  const { photos, error: photoError } = validatePhotos(body.photos);
  if (photoError) return c.json({ ok: false, error: photoError }, 400);

  const createdAt = new Date().toISOString();
  // Express: process.env    Hono on Cloudflare: c.env (secrets and the DB binding)
  const { DB } = c.env;

  // 1. Save the request so no lead is ever lost, even if email fails.
  let id = null;
  if (DB) {
    try {
      id = await createEstimate(DB, estimate, photos.length, createdAt);
    } catch (err) {
      console.error("Could not save estimate:", err);
    }
  }

  // 2. Keep the photos so the admin page can show them (the email has them too).
  // A storage problem never stops the request: the photos are still in the email.
  if (id !== null && photos.length && c.env.PHOTOS) {
    const stored = await savePhotos(c.env.PHOTOS, id, photos);
    if (stored) await markPhotosStored(DB, id, stored).catch(() => {});
  }

  // 3. Buzz the team's phones (Pushover). Runs in the background so the customer
  // isn't kept waiting; skipped if the Pushover secrets aren't set.
  const adminUrl = `${new URL(c.req.url).origin}/admin`;
  const alert = sendEstimateAlert(c.env, { ...estimate, id }, photos, adminUrl);
  try {
    // waitUntil = "finish this after the response is sent" (Cloudflare only;
    // in Express you'd just not await it).
    c.executionCtx.waitUntil(alert);
  } catch {
    await alert; // no executionCtx (some local tests): just wait for it
  }

  // 4. Email it to the business.
  // The id goes in the email ("Estimate #12") so you can find it in the database.
  const emailed = await sendEstimateEmail(
    c.env,
    { ...estimate, id },
    createdAt,
    photos,
  );
  if (emailed && id !== null) await markEstimateEmailed(DB, id).catch(() => {});

  if (!emailed) {
    // Tell the visitor so they call instead of waiting for a reply that may never come.
    return c.json(
      { ok: false, error: "We could not send your request right now." },
      502,
    );
  }

  return c.json({ ok: true });
});
