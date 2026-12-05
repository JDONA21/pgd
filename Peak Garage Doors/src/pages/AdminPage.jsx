import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { estimateStatuses } from '../data/estimateStatuses.js';
import { getMe, getEstimates, updateEstimate } from '../services/admin.js';
import EstimateCard from '../components/admin/EstimateCard.jsx';
import '../components/admin/Admin.css';

// Admin page (/admin): estimate requests for the team.
// Cloudflare Access signs people in before this page even loads; the backend
// checks again on every request. This page holds no data of its own.
export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [filter, setFilter] = useState(''); // '' = all
  const [estimates, setEstimates] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { message, status }

  const [reloadKey, setReloadKey] = useState(0); // bump to fetch the list again

  // Fetch who's signed in and the list whenever the filter changes or a reload is asked for.
  // Loading is switched on by whoever asks (tab click, Refresh), not here.
  useEffect(() => {
    let current = true; // false once a newer fetch starts, so a slow old answer is ignored
    Promise.all([getMe(), getEstimates(filter)])
      .then(([me, data]) => {
        if (!current) return;
        setEmail(me.email);
        setEstimates(data.estimates);
        setCounts(data.counts);
        setError(null);
      })
      .catch((err) => {
        if (current) setError({ message: err.message, status: err.status });
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [filter, reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  // Keep the admin page out of search engines, and give the tab its own title
  useEffect(() => {
    const homeTitle = document.title;
    document.title = 'Admin | Peak Garage Doors';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = homeTitle;
      robots.remove();
    };
  }, []);

  const save = async (id, changes) => {
    const { estimate } = await updateEstimate(id, changes);
    // A status change can move it out of the current filter, so reload the list and counts
    if (changes.status !== undefined) {
      setReloadKey((k) => k + 1);
    } else {
      setEstimates((list) => list.map((e) => (e.id === id ? estimate : e)));
    }
  };

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [{ id: '', label: 'All', count: total }, ...estimateStatuses.map((s) => ({ ...s, count: counts[s.id] || 0 }))];

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-wrap admin-header-inner">
          <Link to="/" className="admin-brand">
            <img src="/logo-white.webp" alt="Peak Garage Doors" width="113" height="48" />
            <span>Admin</span>
          </Link>
          {email && (
            <div className="admin-user">
              <span>Signed in as <strong>{email}</strong></span>
              {/* Cloudflare Access's sign-out address */}
              <a href="/cdn-cgi/access/logout">Sign out</a>
            </div>
          )}
        </div>
      </header>

      <main className="admin-wrap admin-main">
        {error?.status === 401 || error?.status === 403 ? (
          <div className="admin-blocked">
            <h1>{error.status === 403 ? 'No access' : 'Please sign in'}</h1>
            <p>{error.message}</p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
          </div>
        ) : (
          <>
            <div className="admin-title-row">
              <h1>Estimate requests</h1>
              <button
                type="button"
                className="admin-refresh"
                onClick={reload}
                disabled={loading}
              >
                {loading ? 'Loading…' : 'Refresh'}
              </button>
            </div>

            <div className="admin-tabs" role="tablist" aria-label="Filter by status">
              {tabs.map((t) => (
                <button
                  key={t.id || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={filter === t.id}
                  className={`admin-tab${filter === t.id ? ' active' : ''}`}
                  onClick={() => {
                    if (t.id === filter) return;
                    setLoading(true);
                    setFilter(t.id);
                  }}
                >
                  {t.label} <span>{t.count}</span>
                </button>
              ))}
            </div>

            {error && <p className="admin-error" role="alert">{error.message}</p>}

            {!loading && !error && estimates.length === 0 && (
              <p className="admin-empty">No {filter ? `${filter} ` : ''}requests yet.</p>
            )}

            <ul className="admin-list">
              {estimates.map((e) => (
                // key includes updated_at so the notes box resets after a save from elsewhere
                <EstimateCard key={`${e.id}-${e.updated_at}`} estimate={e} onSave={save} />
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
