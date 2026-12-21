// The backend app, like app.js in an Express project.
// Hono works almost exactly like Express:
//   Express: const app = express();      Hono: const app = new Hono();
//   Express: app.use("/users", router);  Hono: app.route("/users", router);
import { Hono } from "hono";
import estimatesRouter from "#api/estimates";
import vcardRouter from "#api/vcard";
import adminRouter from "#api/admin";
import payRouter from "#api/pay";
import stripeWebhookRouter from "#api/stripeWebhook";
import reviewsRouter from "#api/reviews";

// basePath("/api") means every route below starts with /api
const app = new Hono().basePath("/api");
export default app;

app.get("/", (c) => c.text("Hello, World!"));

app.route("/estimate", estimatesRouter);
app.route("/vcard", vcardRouter);
app.route("/admin", adminRouter);
app.route("/pay", payRouter); // customers paying a deposit (no sign-in)
app.route("/stripe", stripeWebhookRouter); // payment notices from Stripe
app.route("/reviews", reviewsRouter); // customers leaving reviews (no sign-in)

// Unknown /api route. Express: app.use((req, res) => res.status(404)...)
app.notFound((c) => c.text("Not found.", 404));

// Errors thrown in any route end up here.
// Express: app.use((err, req, res, next) => { ... })
app.onError((err, c) => {
  console.error(err);
  // The customer quote page shows this text, so a short reason helps find the cause
  // (no customer details are in these messages: they're code errors).
  if (c.req.path.startsWith("/api/pay/")) {
    return c.text(`Server error in ${c.req.method} pay: ${err?.name || "Error"}: ${String(err?.message || "").slice(0, 100)}`, 500);
  }
  return c.text("Sorry! Something went wrong.", 500);
});
