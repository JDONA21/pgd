// Talks to the backend estimate endpoint (functions/api/estimate.js).

/**
 * Sends an estimate request.
 * Resolves on success; throws an Error with a message safe to show the visitor.
 */
export async function submitEstimate(form) {
  let res;
  try {
    res = await fetch('/api/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
  } catch {
    throw new Error('Could not connect. Please check your internet connection.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Something went wrong sending your request.');
  }
}
