// Turn a phone number like '719-377-0734' into links that open the dialer or messages app.
// US numbers only: adds the +1 country code.
const digits = (phone) => phone.replace(/\D/g, '');

export const toTel = (phone) => `tel:+1${digits(phone)}`;
export const toSms = (phone) => `sms:+1${digits(phone)}`;

/** '7193573933' or '+1 719-357-3933' -> '(719) 357-3933'. Anything else stays as typed. */
export function formatPhone(phone) {
  const d = digits(phone || '').replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : phone;
}
