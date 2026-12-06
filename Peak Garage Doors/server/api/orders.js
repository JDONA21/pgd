// Material orders API: /api/admin/orders/...
// Mounted inside the admin router (server/api/admin.js), so requireAdmin runs first.
//
//   GET    /api/admin/orders?from=2026-12-07&to=2027-01-31&status=ordered
//   GET    /api/admin/orders/:id
//   POST   /api/admin/orders               add an order
//   PUT    /api/admin/orders/:id           save changes
//   PATCH  /api/admin/orders/:id/status    Ordered / Arrived / Picked up / Canceled
//   DELETE /api/admin/orders/:id
import { Hono } from "hono";
import { orderStatusIds } from "../../src/data/orderStatuses.js";
import { validateOrder } from "#utils/validateOrder";
import {
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  setOrderStatus,
  deleteOrder,
} from "#db/queries/orders";

const router = new Hono();
export default router;

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const readId = (c) => {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
};
const findOrder = async (c) => {
  const id = readId(c);
  return id ? getOrder(c.env.DB, id) : null;
};
const notFound = (c) => c.json({ ok: false, error: "Order not found." }, 404);

router.get("/", async (c) => {
  const from = c.req.query("from");
  const to = c.req.query("to");
  const status = c.req.query("status") || null;
  if (!isDate(from) || !isDate(to) || to < from) {
    return c.json({ ok: false, error: "Pick a date range." }, 400);
  }
  if (status && !orderStatusIds.includes(status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  const orders = await listOrders(c.env.DB, from, to, status);
  return c.json({ ok: true, orders });
});

router.get("/:id", async (c) => {
  const order = await findOrder(c);
  return order ? c.json({ ok: true, order }) : notFound(c);
});

router.post("/", async (c) => {
  const { order, error } = validateOrder(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await createOrder(c.env.DB, order, c.get("adminEmail"));
  return c.json({ ok: true, order: saved }, 201);
});

router.put("/:id", async (c) => {
  const current = await findOrder(c);
  if (!current) return notFound(c);
  const { order, error } = validateOrder(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await updateOrder(c.env.DB, current.id, order, c.get("adminEmail"));
  return c.json({ ok: true, order: saved });
});

router.patch("/:id/status", async (c) => {
  const order = await findOrder(c);
  if (!order) return notFound(c);
  const body = await c.req.json().catch(() => null);
  if (!orderStatusIds.includes(body?.status)) {
    return c.json({ ok: false, error: "Unknown status." }, 400);
  }
  const saved = await setOrderStatus(c.env.DB, order.id, body.status, c.get("adminEmail"));
  return c.json({ ok: true, order: saved });
});

router.delete("/:id", async (c) => {
  const order = await findOrder(c);
  if (!order) return notFound(c);
  await deleteOrder(c.env.DB, order.id);
  return c.json({ ok: true });
});
