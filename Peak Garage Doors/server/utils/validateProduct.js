// Checks a price list item from the admin form.
// Express comparison: same job as a validation middleware, returns { product, error }.
import { productCategoryIds } from "../../src/data/productCategories.js";
import { toCents } from "../../src/utils/money.js";
import { cleanWarrantyMonths } from "../../src/data/warranty.js";

const MAX_CENTS = 100_000_00; // $100,000: a typo guard
const text = (value, max) => String(value ?? "").trim().slice(0, max);

export function validateProduct(body) {
  if (!body || typeof body !== "object") return { error: "Missing item." };

  const name = text(body.name, 200);
  if (!name) return { error: "Enter a name." };

  const category = String(body.category || "other");
  if (!productCategoryIds.includes(category)) return { error: "Choose a category." };

  const price = toCents(body.price);
  if (price === null || price < 0) return { error: "Enter the price you charge." };
  if (price > MAX_CENTS) return { error: "That price looks too large." };

  // Cost is optional (labor may not have one)
  let cost = null;
  if (String(body.cost ?? "").trim() !== "") {
    cost = toCents(body.cost);
    if (cost === null || cost < 0) return { error: "Your cost doesn't look right." };
    if (cost > MAX_CENTS) return { error: "That cost looks too large." };
  }

  // Item warranty (optional): 12, 24, 36 or 60 months, or none
  const rawWarranty = String(body.warranty_months ?? "").trim();
  const warrantyMonths = rawWarranty === "" || rawWarranty === "0" ? null : cleanWarrantyMonths(rawWarranty);
  if (rawWarranty !== "" && rawWarranty !== "0" && warrantyMonths === null) return { error: "Choose a warranty length." };

  return {
    product: {
      name,
      category,
      supplier: text(body.supplier, 100) || null,
      cost_cents: cost,
      price_cents: price,
      warranty_months: warrantyMonths,
      notes: text(body.notes, 500) || null,
    },
  };
}
