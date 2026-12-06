const LIMITS = { name: 100, item: 300, supplier: 150, orderNumber: 60, notes: 2000 };

const text = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));

const optionalId = (value) => {
  if (value == null || value === "") return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : NaN;
};

/**
 * Checks a material order sent from the admin page and cleans it up.
 * Returns { order, error }.
 */
export function validateOrder(body) {
  const fail = (error) => ({ order: null, error });
  if (!body || typeof body !== "object") return fail("Request body is required.");

  const item = text(body.item, LIMITS.item);
  const ordered = text(body.ordered_date, 10);
  const expected = text(body.expected_date, 10);

  if (!item) return fail("Please describe what was ordered.");
  if (!isDate(expected)) return fail("Please pick the expected arrival date.");
  if (ordered && !isDate(ordered)) return fail("Please pick a valid order date, or leave it blank.");
  if (ordered && expected < ordered) return fail("The arrival date can't be before the order date.");

  const quoteId = optionalId(body.quote_id);
  const jobId = optionalId(body.job_id);
  if (Number.isNaN(quoteId) || Number.isNaN(jobId)) return fail("Unknown quote or job.");

  return {
    order: {
      quote_id: quoteId,
      job_id: jobId,
      customer_name: text(body.customer_name, LIMITS.name) || null,
      item,
      supplier: text(body.supplier, LIMITS.supplier) || null,
      order_number: text(body.order_number, LIMITS.orderNumber) || null,
      ordered_date: ordered || null,
      expected_date: expected,
      notes: text(body.notes, LIMITS.notes) || null,
    },
    error: null,
  };
}
