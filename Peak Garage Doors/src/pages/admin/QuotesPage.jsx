import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { quoteStatuses } from '../../data/quoteStatuses.js';
import { getQuotes } from '../../services/admin.js';
import { formatMoney } from '../../utils/money.js';
import { formatTime } from '../../utils/dates.js';

// /admin/quotes: every quote, newest first.
export default function QuotesPage() {
  const [filter, setFilter] = useState(''); // '' = all
  const [quotes, setQuotes] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    getQuotes(filter)
      .then((data) => {
        if (!current) return;
        setQuotes(data.quotes);
        setCounts(data.counts);
        setError('');
      })
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [filter]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [{ id: '', label: 'All', count: total }, ...quoteStatuses.map((s) => ({ ...s, count: counts[s.id] || 0 }))];

  return (
    <>
      <div className="admin-title-row">
        <h1>Quotes</h1>
        <Link to="/admin/quotes/new" className="btn btn-primary admin-save">New quote</Link>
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

      {error && <p className="admin-error" role="alert">{error}</p>}

      {!loading && !error && quotes.length === 0 && (
        <p className="admin-empty">
          No {filter ? `${filter} ` : ''}quotes yet. Start one with <strong>New quote</strong>, or
          with <strong>Create quote</strong> on an estimate request.
        </p>
      )}

      <ul className="admin-list">
        {quotes.map((q) => (
          <li key={q.id}>
            <Link to={`/admin/quotes/${q.id}`} className={`admin-card admin-quote-row quote-${q.status}`}>
              <div>
                <p className="admin-card-meta">
                  Quote #{q.id} · {formatTime(q.created_at)}
                  {q.estimate_id ? ` · from request #${q.estimate_id}` : ''}
                </p>
                <h2 className="admin-card-name">{q.customer_name}</h2>
                <p className="admin-small">
                  {q.sent_at ? `Sent ${formatTime(q.sent_at)} by ${q.sent_by}` : `Started by ${q.created_by}`}
                </p>
              </div>
              <div className="admin-quote-side">
                <span className="admin-quote-total">{formatMoney(q.total_cents)}</span>
                <span className={`admin-badge quote-${q.status}`}>
                  {quoteStatuses.find((s) => s.id === q.status)?.label}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
