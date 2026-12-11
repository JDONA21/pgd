import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getAdminReviews, setReviewStatus, deleteReview } from '../../services/admin.js';
import { formatTime } from '../../utils/dates.js';

const TABS = [
  { id: 'pending', label: 'Waiting' },
  { id: 'approved', label: 'On the website' },
  { id: 'hidden', label: 'Hidden' },
];

// /admin/reviews: reviews customers left on /review. Approve to show them on the home page.
export default function ReviewsPage() {
  const [filter, setFilter] = useState('pending');
  const [reviews, setReviews] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let current = true;
    getAdminReviews(filter)
      .then((data) => {
        if (!current) return;
        setReviews(data.reviews);
        setCounts(data.counts);
        setError('');
      })
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [filter, reloadKey]);

  const act = async (id, fn) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
      setConfirmDelete(null);
      setReloadKey((k) => k + 1); // it moves to another tab, so refresh the list and counts
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="admin-title-row">
        <h1>Reviews</h1>
        <Link to="/admin/review-qr" className="admin-button-light">Printable QR</Link>
      </div>
      <p className="admin-small">
        Reviews customers leave at peakgaragedoorsco.com/review. Approve them to show them on the home page.
        Hide only spam, fakes, or reviews with private info or bad language. Honest bad reviews should stay
        up: reply to the customer and make it right instead.
      </p>

      <div className="admin-tabs" role="tablist" aria-label="Filter reviews">
        {TABS.map((t) => (
          <button
            key={t.id}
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
            {t.label} <span>{counts[t.id] || 0}</span>
          </button>
        ))}
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {!loading && !error && reviews.length === 0 && (
        <p className="admin-empty">
          {filter === 'pending' ? 'No reviews waiting. New ones show up here.' : 'Nothing here yet.'}
        </p>
      )}

      <ul className="admin-list">
        {reviews.map((r) => {
          const busy = busyId === r.id;
          return (
            <li key={r.id} className={`admin-card review-${r.status}`}>
              <div className="admin-card-top">
                <div>
                  <p className="admin-card-meta">
                    {formatTime(r.created_at)}
                    {r.decided_by && ` · ${r.status === 'approved' ? 'approved' : 'hidden'} by ${r.decided_by}`}
                  </p>
                  <h2 className="admin-card-name">{r.name}</h2>
                  <p className="admin-small">{[r.town, r.email].filter(Boolean).join(' · ')}</p>
                </div>
                <span className="review-admin-stars" aria-label={`${r.stars} out of 5 stars`}>
                  {'★'.repeat(r.stars)}
                  <span>{'★'.repeat(5 - r.stars)}</span>
                </span>
              </div>
              <p className="admin-message">{r.text}</p>

              <div className="admin-card-bottom">
                <div className="admin-actions">
                  {r.status !== 'approved' && (
                    <button type="button" className="btn btn-primary admin-save" disabled={busy} onClick={() => act(r.id, () => setReviewStatus(r.id, 'approved'))}>
                      Approve
                    </button>
                  )}
                  {r.status !== 'hidden' && (
                    <button type="button" className="admin-button-light" disabled={busy} onClick={() => act(r.id, () => setReviewStatus(r.id, 'hidden'))}>
                      Hide
                    </button>
                  )}
                </div>
                <button type="button" className="admin-link-danger admin-link-inline" disabled={busy} onClick={() => setConfirmDelete(r.id)}>
                  Delete
                </button>
              </div>

              {confirmDelete === r.id && (
                <div className="admin-confirm">
                  <p>Delete this review for good? Use Hide instead if you might want it back.</p>
                  <div className="admin-actions">
                    <button type="button" className="btn btn-primary admin-save admin-danger" disabled={busy} onClick={() => act(r.id, () => deleteReview(r.id))}>
                      Delete
                    </button>
                    <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(null)} disabled={busy}>Cancel</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
