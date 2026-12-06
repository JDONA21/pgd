// Money helpers, shared by the admin page and the backend so both do the same math.
// Amounts are kept in CENTS (whole numbers): $1,450.00 is 145000.

/**
 * Reads what someone typed ("1450", "$1,450.50", "-50") as cents.
 * Returns null when it isn't a valid amount.
 */
export function toCents(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 100) : null;
  }
  const text = String(value ?? '').replace(/[$,\s]/g, '');
  if (!/^-?\d*(\.\d{0,2})?$/.test(text) || !/\d/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

/** 145000 -> "$1,450.00"   -5000 -> "-$50.00" */
export function formatMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  const dollars = (Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}$${dollars}`;
}

/** 145000 -> "1450.00", for filling a price box when editing. */
export const centsToInput = (cents) => (cents / 100).toFixed(2);

/** The deposit for a total: 50% of $3,339.11 is $1,669.56 (rounded to the cent). */
export const depositFor = (totalCents, percent) => Math.round((totalCents * (percent || 0)) / 100);

/**
 * Subtotal, tax and total for a list of lines like [{ price_cents: 145000 }, ...].
 * Tax is rounded to the nearest cent.
 */
export function quoteTotals(items, taxPercent = 0) {
  const subtotal = items.reduce((sum, item) => sum + (item.price_cents || 0), 0);
  const tax = Math.round((subtotal * (taxPercent || 0)) / 100);
  return { subtotal, tax, total: subtotal + tax };
}
