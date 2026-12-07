// How a payment was made. Must match the CHECK on payments.method in
// server/db/migrations/0010_create_payments.sql.
// 'stripe' is added automatically for online payments; the rest are recorded by hand.
export const paymentMethods = [
  { id: 'stripe', label: 'Card (online)' },
  { id: 'zelle', label: 'Zelle' },
  { id: 'venmo', label: 'Venmo' },
  { id: 'cashapp', label: 'Cash App' },
  { id: 'cash', label: 'Cash' },
  { id: 'check', label: 'Check' },
  { id: 'other', label: 'Other' },
];

export const paymentKinds = [
  { id: 'deposit', label: 'Deposit' },
  { id: 'balance', label: 'Balance' },
  { id: 'other', label: 'Other' },
];

export const methodLabel = (id) => paymentMethods.find((m) => m.id === id)?.label || id;
