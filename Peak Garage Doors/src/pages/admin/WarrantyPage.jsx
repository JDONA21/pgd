import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getWarranty, updateWarranty, deleteWarranty } from '../../services/admin.js';
import { warrantyNumber, warrantyLabel, coverageFor } from '../../data/warranty.js';
import { formatLongDate, formatTime, today } from '../../utils/dates.js';
import { formatPhone, toTel } from '../../utils/phone.js';

// /admin/warranties/:id: one warranty: who, when it started, and what's covered until when.
export default function WarrantyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [warranty, setWarranty] = useState(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let current = true;
    getWarranty(id)
      .then((data) => {
        if (!current) return;
        setWarranty(data.warranty);
        setNotes(data.warranty.notes || '');
      })
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [id]);

  const run = async (action) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const saveNotes = () =>
    run(async () => {
      const { warranty: saved } = await updateWarranty(warranty.id, notes);
      setWarranty(saved);
      setNotice('Notes saved.');
    });

  const remove = () =>
    run(async () => {
      await deleteWarranty(warranty.id);
      navigate('/admin/warranties', { replace: true });
    });

  if (!warranty) {
    return (
      <>
        <Link to="/admin/warranties" className="admin-back">← Warranties</Link>
        {error ? <p className="admin-error" role="alert">{error}</p> : <p className="admin-small">Loading…</p>}
      </>
    );
  }

  const now = today();
  const coverage = coverageFor(warranty);

  return (
    <>
      <Link to="/admin/warranties" className="admin-back">← Warranties</Link>
      <div className="admin-title-row">
        <h1>Warranty {warrantyNumber(warranty.id)}</h1>
        <span className={`admin-badge ${warranty.ends_on >= now ? 'warranty-active' : 'warranty-expired'}`}>
          {warranty.ends_on >= now ? 'Active' : 'Expired'}
        </span>
      </div>
      <p className="admin-small">
        Started {formatLongDate(warranty.start_date)} (paid in full)
        {warranty.quote_id && (
          <> · <Link to={`/admin/quotes/${warranty.quote_id}`}>Quote #{warranty.quote_id}</Link></>
        )}
        {' · '}saved {formatTime(warranty.created_at)} by {warranty.created_by}
      </p>

      <section className="admin-card">
        <h2 className="admin-section-title">Customer</h2>
        <p className="admin-card-name">{warranty.customer_name}</p>
        {warranty.customer_address && <p>{warranty.customer_address}</p>}
        <p className="admin-small">
          {warranty.customer_phone && <a href={toTel(warranty.customer_phone)}>{formatPhone(warranty.customer_phone)}</a>}
          {warranty.customer_phone && warranty.customer_email && ' · '}
          {warranty.customer_email}
        </p>
      </section>

      <section className="admin-card">
        <h2 className="admin-section-title">Coverage</h2>
        <ul className="warranty-coverage">
          {coverage.map((c, i) => {
            const active = c.ends_on >= now;
            return (
              <li key={i}>
                <div>
                  <strong>{c.label}</strong>
                  <span className="admin-small">{warrantyLabel(c.months)}</span>
                </div>
                <div className="warranty-coverage-end">
                  <span className={`admin-badge ${active ? 'warranty-active' : 'warranty-expired'}`}>
                    {active ? 'Covered' : 'Ended'}
                  </span>
                  <span className="admin-small">until {formatLongDate(c.ends_on)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="admin-card">
        <h2 className="admin-section-title">Team notes</h2>
        <textarea
          className="warranty-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="e.g. Spring replaced under warranty on 3/4/2027"
          aria-label="Team notes"
        />
        <div className="admin-actions">
          <button type="button" className="btn btn-primary admin-save" onClick={saveNotes} disabled={busy || notes === (warranty.notes || '')}>
            Save notes
          </button>
        </div>
      </section>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="admin-actions">
        {!confirmDelete ? (
          <button type="button" className="admin-text-button admin-danger-text" onClick={() => setConfirmDelete(true)} disabled={busy}>
            Delete warranty
          </button>
        ) : (
          <>
            <span className="admin-small">Delete this warranty for good?</span>
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove} disabled={busy}>Delete</button>
            <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(false)}>Keep it</button>
          </>
        )}
      </div>
    </>
  );
}
