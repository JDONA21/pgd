import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getWarranties } from '../../services/admin.js';
import { warrantyNumber } from '../../data/warranty.js';
import { formatLongDate, today } from '../../utils/dates.js';
import { formatPhone } from '../../utils/phone.js';

// /admin/warranties: search every saved warranty.
// Warranties are created automatically when a quote is paid in full.
export default function WarrantiesPage() {
  const [query, setQuery] = useState('');
  const [warranties, setWarranties] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search as you type, waiting until typing pauses (like a debounce in any search box)
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      getWarranties(query.trim())
        .then((data) => {
          if (!current) return;
          setWarranties(data.warranties);
          setTotal(data.total);
          setError('');
        })
        .catch((err) => current && setError(err.message))
        .finally(() => current && setLoading(false));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  const now = today();

  return (
    <>
      <div className="admin-title-row">
        <h1>Warranties</h1>
      </div>
      <p className="admin-small">
        Saved automatically when a quote is paid in full: 1-year craftsmanship plus any item warranties from the price list.
      </p>

      <input
        type="search"
        className="price-search warranty-search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLoading(true);
        }}
        placeholder="Search by name, phone, address, email, W-number or quote #"
        aria-label="Search warranties"
        autoFocus
      />

      {error && <p className="admin-error" role="alert">{error}</p>}

      {!loading && !error && warranties.length === 0 && (
        <p className="admin-empty">
          {total === 0
            ? 'No warranties yet. One is saved automatically each time a quote is paid in full.'
            : 'No warranties match that search.'}
        </p>
      )}

      <ul className="admin-list">
        {warranties.map((w) => {
          const active = w.ends_on >= now;
          return (
            <li key={w.id}>
              <Link to={`/admin/warranties/${w.id}`} className="admin-card admin-quote-row">
                <div>
                  <p className="admin-card-meta">
                    {warrantyNumber(w.id)} · started {formatLongDate(w.start_date)}
                    {w.quote_id ? ` · quote #${w.quote_id}` : ''}
                  </p>
                  <h2 className="admin-card-name">{w.customer_name}</h2>
                  <p className="admin-small">
                    {[w.customer_address, w.customer_phone && formatPhone(w.customer_phone)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="admin-quote-side">
                  <span className={`admin-badge ${active ? 'warranty-active' : 'warranty-expired'}`}>
                    {active ? 'Active' : 'Expired'}
                  </span>
                  <span className="admin-small">until {formatLongDate(w.ends_on)}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
