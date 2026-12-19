// Calls to the public pay API (/api/pay/...), used by the customer's pay page.
// No sign-in: the long code in the link is what finds the quote.

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api/pay${path}`, options);
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || 'Something went wrong.');
  return data;
}

/** The quote this link belongs to (lines, totals) and what's due. */
export const getPayInfo = (token) => request(`/${encodeURIComponent(token)}`);

/** The customer approves the quote. Answers { quote } with the new state. */
export const approveQuote = (token) =>
  request(`/${encodeURIComponent(token)}/approve`, { method: 'POST' });

/**
 * Starts Stripe's checkout and returns { url } to send the customer to.
 * option: 'deposit' or 'full' (pay in full / the remaining balance).
 */
export const startCheckout = (token, option = 'deposit') =>
  request(`/${encodeURIComponent(token)}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ option }),
  });

/** After Stripe: was the checkout paid? (This also saves the payment.) */
export const confirmPayment = (sessionId) =>
  request(`/confirm?session_id=${encodeURIComponent(sessionId)}`);
