// Calls to the admin API (/api/admin/...). Only works for signed-in admins.
// Each function returns the JSON answer, or throws an Error with `status`
// (401 = not signed in, 403 = not on the admin list).

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api/admin${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      // Cloudflare Access sends a sign-in page instead of data when a session ends.
      // 'manual' stops fetch from following it, so we can show "sign in again".
      redirect: 'manual',
    });
  } catch {
    throw Object.assign(new Error('Could not reach the server. Check your connection.'), { status: 0 });
  }

  if (res.type === 'opaqueredirect') {
    throw Object.assign(new Error('Your sign-in has ended. Reload the page to sign in again.'), { status: 401 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: res.status });
  }
  return data;
}

export const getMe = () => request('/me');

export const getEstimates = (status) =>
  request(`/estimates${status ? `?status=${encodeURIComponent(status)}` : ''}`);

export const updateEstimate = (id, changes) =>
  request(`/estimates/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });

export const getEstimate = (id) => request(`/estimates/${id}`);

export const deleteEstimate = (id) => request(`/estimates/${id}`, { method: 'DELETE' });

// ---- Quotes ----

export const getQuotes = (status) =>
  request(`/quotes${status ? `?status=${encodeURIComponent(status)}` : ''}`);

export const getQuote = (id) => request(`/quotes/${id}`);

export const createQuote = (quote) =>
  request('/quotes', { method: 'POST', body: JSON.stringify(quote) });

export const saveQuote = (id, quote) =>
  request(`/quotes/${id}`, { method: 'PUT', body: JSON.stringify(quote) });

export const previewQuote = (quote) =>
  request('/quotes/preview', { method: 'POST', body: JSON.stringify(quote) });

export const sendQuote = (id) => request(`/quotes/${id}/send`, { method: 'POST' });

/** Marks the quote sent and answers { quote, text: { phone, body } } to text from your phone. */
export const textQuote = (id) => request(`/quotes/${id}/text`, { method: 'POST' });

export const setQuoteStatus = (id, status) =>
  request(`/quotes/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const deleteQuote = (id) => request(`/quotes/${id}`, { method: 'DELETE' });

// ---- Payments on a quote ----

/** The customer's online pay link (for the "scan to pay" QR). */
export const getPayLink = (quoteId) => request(`/quotes/${quoteId}/pay-link`, { method: 'POST' });

export const addPayment = (quoteId, payment) =>
  request(`/quotes/${quoteId}/payments`, { method: 'POST', body: JSON.stringify(payment) });

export const deletePayment = (quoteId, paymentId) =>
  request(`/quotes/${quoteId}/payments/${paymentId}`, { method: 'DELETE' });

// ---- Schedule ----

export const getJobs = (from, to, assigned) => {
  const params = new URLSearchParams({ from, to });
  if (assigned) params.set('assigned', assigned);
  return request(`/jobs?${params}`);
};

export const getJob = (id) => request(`/jobs/${id}`);

export const createJob = (job) => request('/jobs', { method: 'POST', body: JSON.stringify(job) });

export const saveJob = (id, job) =>
  request(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(job) });

export const setJobStatus = (id, status) =>
  request(`/jobs/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const deleteJob = (id) => request(`/jobs/${id}`, { method: 'DELETE' });

/** The customer's email (from the linked quote) and whether we already asked for a review. */
export const getReviewInfo = (id) => request(`/jobs/${id}/review-info`);

/** via 'email' sends the email; via 'text' only records it (your phone sends the text). */
export const requestReview = (id, via) =>
  request(`/jobs/${id}/review`, { method: 'POST', body: JSON.stringify({ via }) });

// ---- Material orders ----

export const getOrders = (from, to, status) => {
  const params = new URLSearchParams({ from, to });
  if (status) params.set('status', status);
  return request(`/orders?${params}`);
};

export const getOrder = (id) => request(`/orders/${id}`);

export const createOrder = (order) => request('/orders', { method: 'POST', body: JSON.stringify(order) });

export const saveOrder = (id, order) =>
  request(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(order) });

export const setOrderStatus = (id, status) =>
  request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const deleteOrder = (id) => request(`/orders/${id}`, { method: 'DELETE' });

// ---- Price list ----

export const getProducts = () => request('/products');

export const createProduct = (product) =>
  request('/products', { method: 'POST', body: JSON.stringify(product) });

export const saveProduct = (id, product) =>
  request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(product) });

export const deleteProduct = (id) => request(`/products/${id}`, { method: 'DELETE' });

// ---- Warranties ----
/** Search warranties by name, phone, email, address, W-number or quote #. Empty = newest. */
export const getWarranties = (q = '') => request(`/warranties${q ? `?q=${encodeURIComponent(q)}` : ''}`);
export const getWarranty = (id) => request(`/warranties/${id}`);
/** Backup for the automatic one: creates the warranty for a paid-in-full quote. */
export const createWarranty = (quoteId) =>
  request('/warranties', { method: 'POST', body: JSON.stringify({ quote_id: quoteId }) });
export const updateWarranty = (id, notes) =>
  request(`/warranties/${id}`, { method: 'PATCH', body: JSON.stringify({ notes }) });
export const deleteWarranty = (id) => request(`/warranties/${id}`, { method: 'DELETE' });

// ---- Invoices and receipts ----
/** type 'invoices' (money still owed) or 'receipts' (paid in full); q searches name, phone, address, #. */
export const getBilling = (type, q = '') =>
  request(`/billing?type=${type}${q ? `&q=${encodeURIComponent(q)}` : ''}`);
/** Emails the invoice or receipt. `to` is optional when the quote already has an email. */
export const emailInvoice = (quoteId, to) =>
  request(`/billing/${quoteId}/email`, { method: 'POST', body: JSON.stringify({ to }) });

// Reviews customers left on /review: approve them to show on the home page, or hide them
export const getAdminReviews = (status) =>
  request(`/reviews${status ? `?status=${encodeURIComponent(status)}` : ''}`);

export const setReviewStatus = (id, status) =>
  request(`/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const deleteReview = (id) => request(`/reviews/${id}`, { method: 'DELETE' });
