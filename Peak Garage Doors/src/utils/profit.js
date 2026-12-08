// Profit math for the price list (admin only). Amounts are cents.

/**
 * { profit, margin, markup } for one item, or null when there's no cost.
 * margin = profit / price (share of the sale you keep)
 * markup = profit / cost  (how much was added on top of cost)
 */
export function profitFor(costCents, priceCents) {
  if (costCents == null || priceCents == null) return null;
  const profit = priceCents - costCents;
  return {
    profit,
    margin: priceCents > 0 ? Math.round((profit / priceCents) * 100) : null,
    markup: costCents > 0 ? Math.round((profit / costCents) * 100) : null,
  };
}
