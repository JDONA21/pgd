// Financing (buy now, pay later) through Stripe: Afterpay, Klarna and Zip.
// (Affirm turned us down: garage door contractors are on its prohibited business list.)
// The customer pays them over time; we're paid the full amount up front (minus Stripe's fee).
//
// Turn `available` on ONLY after Afterpay, Klarna and Zip are switched on in the
// LIVE Stripe dashboard (Settings > Payment methods). While it's false, the site never
// advertises financing, so we never promise something checkout doesn't offer.
// Wording rule: no rates, monthly amounts or "0% APR" claims (those come with lending rules).
// Just say it's available and subject to approval.
export const financing = {
  available: false,
  providers: ['Afterpay', 'Klarna', 'Zip'],
};

export const financingShort = 'Financing available';
export const financingLine = 'Pay over time with Afterpay, Klarna or Zip. Subject to approval.';

// Stripe's names for these payment methods
export const FINANCING_TYPES = ['affirm', 'afterpay_clearpay', 'klarna', 'zip'];
export const isFinancing = (type) => FINANCING_TYPES.includes(type);

// What Stripe calls each payment method -> what we show the team
const STRIPE_METHOD_LABELS = {
  card: 'Card',
  link: 'Card (Link)',
  cashapp: 'Cash App Pay',
  affirm: 'Affirm',
  afterpay_clearpay: 'Afterpay',
  klarna: 'Klarna',
  zip: 'Zip',
};
export const stripeMethodLabel = (type) => STRIPE_METHOD_LABELS[type] || type || 'Online';
