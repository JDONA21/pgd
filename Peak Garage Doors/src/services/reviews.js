// Talks to the public reviews API (server/api/reviews.js). No sign-in needed.

/** Approved reviews for the home page. Resolves to [] if anything goes wrong. */
export async function getReviews() {
  try {
    const res = await fetch('/api/reviews');
    const data = await res.json();
    return data.ok ? data.reviews : [];
  } catch {
    return [];
  }
}

/**
 * Sends a review from the /review form.
 * Resolves on success; throws an Error with a message safe to show the customer.
 */
export async function submitReview(form) {
  let res;
  try {
    res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
  } catch {
    throw new Error('Could not connect. Please check your internet connection.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Something went wrong sending your review.');
  }
}
