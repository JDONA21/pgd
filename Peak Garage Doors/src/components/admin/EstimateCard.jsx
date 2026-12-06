import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { estimateStatuses } from '../../data/estimateStatuses.js';
import { toTel, toSms, formatPhone } from '../../utils/phone.js';
import { formatTime } from '../../utils/dates.js';
import PhotoViewer from './PhotoViewer.jsx';

/** One estimate request on the admin page: contact info, status and notes. */
export default function EstimateCard({ estimate, onSave, onDelete }) {
  const [notes, setNotes] = useState(estimate.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null); // which photo is open full size
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remove = async () => {
    setSaving(true);
    setError('');
    try {
      await onDelete(estimate.id);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  // Photos saved for this request, served by the admin API (signed-in team only)
  const photos = Array.from({ length: estimate.photos_stored || 0 }, (_, i) => `/api/admin/estimates/${estimate.id}/photos/${i + 1}`);
  const closeViewer = useCallback(() => setViewing(null), []);
  const movePhoto = useCallback(
    (step) => setViewing((i) => (i + step + photos.length) % photos.length),
    [photos.length],
  );

  const notesChanged = notes.trim() !== (estimate.notes || '');

  const save = async (changes) => {
    setSaving(true);
    setError('');
    try {
      await onSave(estimate.id, changes);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`admin-card status-${estimate.status}`}>
      <div className="admin-card-top">
        <div>
          <p className="admin-card-meta">
            #{estimate.id} · {formatTime(estimate.created_at)}
          </p>
          <h2 className="admin-card-name">{estimate.name}</h2>
          <p className="admin-card-service">{estimate.service}</p>
        </div>
        <label className="admin-status">
          <span className="admin-sr-only">Status for #{estimate.id}</span>
          <select
            value={estimate.status}
            disabled={saving}
            onChange={(e) => save({ status: e.target.value })}
          >
            {estimateStatuses.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      {!estimate.emailed && (
        <p className="admin-warning">The email for this request did not send. Reach out to them directly.</p>
      )}

      <div className="admin-contact">
        <a href={toTel(estimate.phone)}>Call {formatPhone(estimate.phone)}</a>
        <a href={toSms(estimate.phone)}>Text</a>
        {estimate.email && <a href={`mailto:${estimate.email}`}>{estimate.email}</a>}
      </div>

      {estimate.message && <p className="admin-message">{estimate.message}</p>}
      {estimate.photos_stored > 0 ? (
        <div className="admin-photos">
          {photos.map((src, i) => (
            <button key={src} type="button" className="admin-photo" onClick={() => setViewing(i)} aria-label={`Open photo ${i + 1}`}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : (
        estimate.photo_count > 0 && (
          <p className="admin-small">
            {estimate.photo_count} photo{estimate.photo_count > 1 ? 's' : ''} attached to the email
          </p>
        )
      )}
      {viewing !== null && (
        <PhotoViewer
          photos={photos}
          index={viewing}
          onClose={closeViewer}
          onMove={movePhoto}
        />
      )}

      <label className="admin-notes">
        <span>Notes (only the team sees these)</span>
        <textarea
          value={notes}
          maxLength={5000}
          rows={2}
          placeholder="e.g. Called, coming Friday 9am"
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <div className="admin-card-bottom">
        <p className="admin-small">
          {estimate.updated_by
            ? `Updated by ${estimate.updated_by}, ${formatTime(estimate.updated_at)}`
            : 'Not updated yet'}
        </p>
        <div className="admin-actions">
          <Link to={`/admin/quotes/new?estimate=${estimate.id}`} className="admin-button-light">
            Create quote
          </Link>
          <Link to={`/admin/schedule/new?estimate=${estimate.id}`} className="admin-button-light">
            Schedule
          </Link>
          <button
            type="button"
            className="btn btn-primary admin-save"
            disabled={!notesChanged || saving}
            onClick={() => save({ notes })}
          >
            {saving ? 'Saving…' : 'Save notes'}
          </button>
        </div>
      </div>
      {/* Only Lost requests can be deleted, so a real lead can't go by mistake */}
      {estimate.status === 'lost' && !confirmDelete && (
        <button type="button" className="admin-link-danger admin-link-inline" onClick={() => setConfirmDelete(true)} disabled={saving}>
          Delete request
        </button>
      )}
      {confirmDelete && (
        <div className="admin-confirm">
          <p>
            Delete request #{estimate.id} from {estimate.name}
            {estimate.photos_stored ? ` and its ${estimate.photos_stored} photo${estimate.photos_stored > 1 ? 's' : ''}` : ''}?
            This can't be undone. Quotes and jobs made from it are kept.
          </p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove} disabled={saving}>
              {saving ? 'Deleting…' : 'Delete'}
            </button>
            <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(false)} disabled={saving}>Cancel</button>
          </div>
        </div>
      )}
      {error && <p className="admin-error" role="alert">{error}</p>}
    </li>
  );
}
