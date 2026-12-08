// Price list API: /api/admin/products/...
// Mounted inside the admin router (server/api/admin.js), so requireAdmin runs first.
// Team only: this is the one place your cost is stored. Quotes only copy the
// name and selling price.
//
//   GET    /api/admin/products        every item
//   POST   /api/admin/products        add an item
//   PUT    /api/admin/products/:id    save changes
//   DELETE /api/admin/products/:id    remove an item
import { Hono } from "hono";
import { validateProduct } from "#utils/validateProduct";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "#db/queries/products";

const router = new Hono();
export default router;

const findProduct = async (c) => {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) && id > 0 ? getProduct(c.env.DB, id) : null;
};
const notFound = (c) => c.json({ ok: false, error: "Item not found." }, 404);

router.get("/", async (c) => {
  return c.json({ ok: true, products: await listProducts(c.env.DB) });
});

router.post("/", async (c) => {
  const { product, error } = validateProduct(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await createProduct(c.env.DB, product, c.get("adminEmail"));
  return c.json({ ok: true, product: saved }, 201);
});

router.put("/:id", async (c) => {
  const current = await findProduct(c);
  if (!current) return notFound(c);
  const { product, error } = validateProduct(await c.req.json().catch(() => null));
  if (error) return c.json({ ok: false, error }, 400);
  const saved = await updateProduct(c.env.DB, current.id, product, c.get("adminEmail"));
  return c.json({ ok: true, product: saved });
});

router.delete("/:id", async (c) => {
  const current = await findProduct(c);
  if (!current) return notFound(c);
  await deleteProduct(c.env.DB, current.id);
  return c.json({ ok: true });
});
