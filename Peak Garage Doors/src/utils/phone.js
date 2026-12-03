// Turn a phone number like '719-377-0734' into links that open the dialer or messages app.
// US numbers only: adds the +1 country code.
const digits = (phone) => phone.replace(/\D/g, '');

export const toTel = (phone) => `tel:+1${digits(phone)}`;
export const toSms = (phone) => `sms:+1${digits(phone)}`;
