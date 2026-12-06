import { useEffect, useState } from 'react';
import { estimateStatuses } from '../../data/estimateStatuses.js';
import { getEstimates, updateEstimate, deleteEstimate } from '../../services/admin.js';
import EstimateCard from '../../components/admin/EstimateCard.jsx';

// /admin: estimate requests from the website, newest first.
export default function EstimatesPage() {
  const [filter, setFilter] = useState(''); // '' = all
  const [estimates, setEstimates] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0); // bump to fetch the list again

  // Fetch the list whenever the filter changes or a reload is asked for.
  // Loading is switched on by whoever asks (tab click, Refresh), not here.
  useEffect(() => {
    let current = true; // false once a newer fetch starts, so a slow old answer is ignored
    getEstimates(filter)
      .then((data) => {
        if (!current) return;
        setEstimates(data.estimates);
        setCounts(data.counts);
        setError('');
      })
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [filter, reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const remove = async (id) => {
    await deleteEstimate(id);
    setReloadKey((k) => k + 1); // refresh the list and the counts
  };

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
    <>
      <div className="admin-title-row">
        <h1>Estimate requests</h1>
        <button type="button" className="admin-refresh" onClick={reload} disabled={loading}>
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

      {error && <p className="admin-error" role="alert">{error}</p>}

      {!loading && !error && estimates.length === 0 && (
        <p className="admin-empty">No {filter ? `${filter} ` : ''}requests yet.</p>
      )}

      <ul className="admin-list">
        {estimates.map((e) => (
          // key includes updated_at so the notes box resets after a save from elsewhere
          <EstimateCard key={`${e.id}-${e.updated_at}`} estimate={e} onSave={save} onDelete={remove} />
        ))}
      </ul>
    </>
  );
}
