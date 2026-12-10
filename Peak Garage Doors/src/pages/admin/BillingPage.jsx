import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getBilling } from '../../services/admin.js';
import { warrantyNumber } from '../../data/warranty.js';
import { formatMoney } from '../../utils/money.js';
import { formatTime } from '../../utils/dates.js';
import { formatPhone } from '../../utils/phone.js';

const TEXT = {
  invoices: {
    title: 'Invoices',
    lead: 'Quotes with money still owed. Open one to print, save as PDF or email it.',
    empty: 'No unpaid invoices.',
  },
  receipts: {
    title: 'Receipts',
    lead: 'Quotes paid in full (cash, check, Zelle or online). Each includes its warranty.',
    empty: 'No receipts yet. A quote shows up here once it is paid in full.',
  },
};

// /admin/invoices and /admin/receipts: the same list, split by whether money is still owed.
export default function BillingPage({ type }) {
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const t = TEXT[type];

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      getBilling(type, query.trim())
        .then((data) => {
          if (!current) return;
          setRows(data.rows);
          setError('');
        })
        .catch((err) => current && setError(err.message))
        .finally(() => current && setLoading(false));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [type, query]);

  return (
    <>
      <div className="admin-title-row">
        <h1>{t.title}</h1>
        {type === 'invoices' && <Link to="/admin/quotes/new" className="btn btn-primary admin-save">New invoice</Link>}
      </div>
      <p className="admin-small">{t.lead}</p>

      <input
        type="search"
        className="price-search warranty-search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLoading(true);
        }}
        placeholder="Search by name, phone, address or #"
        aria-label={`Search ${t.title.toLowerCase()}`}
      />

      {error && <p className="admin-error" role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="admin-empty">{query ? 'Nothing matches that search.' : t.empty}</p>
      )}

      <ul className="admin-list">
        {rows.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/quotes/${r.id}/invoice`} className="admin-card admin-quote-row">
              <div>
                <p className="admin-card-meta">
                  {type === 'receipts' ? 'Receipt' : 'Invoice'} #{r.id}
                  {r.last_paid_at ? ` · last paid ${formatTime(r.last_paid_at)}` : ` · ${formatTime(r.sent_at || r.created_at)}`}
                  {r.warranty_id ? ` · ${warrantyNumber(r.warranty_id)}` : ''}
                </p>
                <h2 className="admin-card-name">{r.customer_name}</h2>
                <p className="admin-small">
                  {[r.customer_address, r.customer_phone && formatPhone(r.customer_phone)].filter(Boolean).join(' · ') || 'No address or phone'}
                </p>
              </div>
              <div className="admin-quote-side">
                <span className="admin-quote-total">{formatMoney(r.total_cents)}</span>
                {type === 'receipts' ? (
                  <span className="admin-badge warranty-active">Paid</span>
                ) : (
                  <span className="admin-badge quote-sent">{formatMoney(r.balance_cents)} due</span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
