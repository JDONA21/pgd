/**
 * Checks that the request body is JSON and contains the required fields.
 * Same idea as requireBody in an Express app, written for Hono:
 *   Express: (req, res, next) => { ... next(); }
 *   Hono:    async (c, next) => { ... await next(); }
 */
export default function requireBody(fields) {
  return async (c, next) => {
    // Express: req.body    Hono: await c.req.json()
    const body = await c.req.json().catch(() => null);
    if (!body)
      return c.json({ ok: false, error: "Request body is required." }, 400);

    const missing = fields.filter((field) => !(field in body));
    if (missing.length > 0) {
      return c.json(
        { ok: false, error: `Missing fields: ${missing.join(", ")}` },
        400,
      );
    }

    await next();
  };
}
