// Warranty rules (used by the admin pages and the server).
//
// Every job: 1-year craftsmanship (labor) warranty, as Peak has always offered.
// On top of that, a price list item can carry its own warranty (e.g. a 10,000-cycle
// spring with 3 years). Set it per item under Prices; it travels onto the quote line
// and into the warranty that's saved when the quote is paid in full.

export const CRAFTSMANSHIP_MONTHS = 12;

// The lengths you can pick for a price list item (in months)
export const warrantyMonthValues = [12, 24, 36, 60];
export const warrantyOptions = [
  { months: 0, label: 'No item warranty' },
  ...warrantyMonthValues.map((m) => ({ months: m, label: warrantyLabel(m) })),
];

/** 12 -> '1 year', 36 -> '3 years', 6 -> '6 months' */
export function warrantyLabel(months) {
  if (months % 12 === 0) return `${months / 12} year${months === 12 ? '' : 's'}`;
  return `${months} month${months === 1 ? '' : 's'}`;
}

/** A valid item warranty length in months, or null (none / not allowed). */
export function cleanWarrantyMonths(value) {
  const n = Number(value);
  return warrantyMonthValues.includes(n) ? n : null;
}

/** Warranty id 7 -> 'W-00007' (what the team searches for and reads to customers). */
export const warrantyNumber = (id) => `W-${String(id).padStart(5, '0')}`;

/** '2026-12-09' plus 36 months -> '2029-12-09'. Done at noon UTC so it never slips a day. */
export function addMonths(ymd, months) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, d, 12)).toISOString().slice(0, 10);
}

/**
 * Everything a warranty covers, with end dates:
 * [{ label, months, ends_on }] - craftsmanship first, then each item.
 */
export function coverageFor(warranty) {
  const start = warranty.start_date;
  return [
    { label: 'Craftsmanship (labor)', months: warranty.craftsmanship_months },
    ...(warranty.items || []).map((i) => ({ label: i.description, months: i.months })),
  ].map((c) => ({ ...c, ends_on: addMonths(start, c.months) }));
}
