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
