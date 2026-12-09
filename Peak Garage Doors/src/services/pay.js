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

/** What's due on the quote this link belongs to. */
export const getPayInfo = (token) => request(`/${encodeURIComponent(token)}`);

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
