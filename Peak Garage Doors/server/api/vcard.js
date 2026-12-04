// GET /api/vcard           → the company's contact file
// GET /api/vcard/:slug     → a team member's contact file, e.g. /api/vcard/joseph
// Opening one on a phone shows "Add to Contacts". Public and read-only: it only
// returns the same details already shown on the website.
import { Hono } from "hono";
import { getCard } from "../../src/data/cards.js";
import { buildVCard } from "#utils/vcard";

const router = new Hono();
export default router;

function sendVCard(c, slug) {
  const card = getCard(slug);
  if (!card) return c.text("Card not found.", 404);

  const siteUrl = new URL(c.req.url).origin;
  const fileName = slug ? `peak-garage-doors-${slug}` : "peak-garage-doors";
  return c.body(buildVCard(card, siteUrl), 200, {
    "Content-Type": "text/vcard; charset=utf-8",
    "Content-Disposition": `inline; filename="${fileName}.vcf"`,
    "Cache-Control": "public, max-age=3600",
  });
}

router.get("/", (c) => sendVCard(c, ""));
router.get("/:slug", (c) => sendVCard(c, c.req.param("slug")));
