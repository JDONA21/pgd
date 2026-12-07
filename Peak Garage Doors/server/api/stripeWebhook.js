// Stripe webhook: POST /api/stripe/webhook
// Stripe calls this when a checkout is paid, even if the customer closed the
// page right after paying. Like an Express route that must read the raw body:
// the signature is checked against the exact text Stripe sent.
//
// Setup (Stripe dashboard > Developers > Webhooks): endpoint
//   https://peakgaragedoorsco.com/api/stripe/webhook
// with the events checkout.session.completed and
// checkout.session.async_payment_succeeded. Its signing secret (whsec_...) goes in
// the STRIPE_WEBHOOK_SECRET secret.
import { Hono } from "hono";
import { verifyStripeSignature } from "#utils/stripe";
import { recordStripeDeposit } from "#utils/stripePayments";

const router = new Hono();
export default router;

const EVENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

router.post("/webhook", async (c) => {
  const body = await c.req.text(); // raw text, not c.req.json()
  const ok = await verifyStripeSignature(
    body,
    c.req.header("Stripe-Signature"),
    c.env.STRIPE_WEBHOOK_SECRET,
  );
  if (!ok) return c.json({ ok: false, error: "Bad signature." }, 400);

  const event = JSON.parse(body);
  if (EVENTS.includes(event.type)) {
    // A failure here answers 500, so Stripe tries again later
    await recordStripeDeposit(c.env, event.data.object, new URL(c.req.url).origin);
  }
  // Every other event: say "got it" so Stripe doesn't keep sending it
  return c.json({ ok: true });
});
