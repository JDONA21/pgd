import { useState } from 'react';
import { Link } from 'react-router';
import { jobStatuses } from '../../data/jobStatuses.js';
import { shortName } from '../../data/team.js';
import { formatClock, formatJobTime } from '../../utils/dates.js';
import { toTel, toSms, formatPhone } from '../../utils/phone.js';
import { mapsHref } from '../../utils/maps.js';

/**
 * One job on the schedule.
 * Full card (phone list): everything a tech needs in the truck, with call/text/map buttons
 * and a status menu. Compact card (week grid): time, name and who, and tapping opens it.
 */
export default function JobCard({ job, compact = false, onStatus }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (compact) {
    return (
      <Link to={`/admin/schedule/${job.id}`} className={`admin-job-mini job-${job.status}`}>
        <span className="admin-job-time">
          {!job.start_time ? 'No time' : job.window_hours ? `${formatClock(job.start_time)}–${formatClock(job.end_time)}` : formatClock(job.start_time)}
        </span>
        <strong>{job.customer_name}</strong>
        {job.assigned_to && <span className="admin-small">{shortName(job.assigned_to)}</span>}
      </Link>
    );
  }

  const changeStatus = async (status) => {
    setSaving(true);
    setError('');
    try {
      await onStatus(job.id, status);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`admin-card admin-job job-${job.status}`}>
      <div className="admin-card-top">
        <div>
          <p className="admin-job-time">{formatJobTime(job)}</p>
          <h3 className="admin-card-name">{job.customer_name}</h3>
          {job.assigned_to && <p className="admin-small">{shortName(job.assigned_to)}</p>}
        </div>
        <label className="admin-status">
          <span className="admin-sr-only">Status for {job.customer_name}</span>
          <select value={job.status} disabled={saving} onChange={(e) => changeStatus(e.target.value)}>
            {jobStatuses.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      {job.work && <p className="admin-message">{job.work}</p>}

      <div className="admin-contact">
        {job.address && (
          <a href={mapsHref(job.address)} target="_blank" rel="noreferrer">📍 {job.address}</a>
        )}
        {job.customer_phone && <a href={toTel(job.customer_phone)}>Call {formatPhone(job.customer_phone)}</a>}
        {job.customer_phone && <a href={toSms(job.customer_phone)}>Text</a>}
      </div>

      {job.notes && <p className="admin-small admin-job-notes">Note: {job.notes}</p>}

      <div className="admin-card-bottom">
        <p className="admin-small">
          {job.quote_id ? <Link to={`/admin/quotes/${job.quote_id}`}>Quote #{job.quote_id}</Link> : null}
        </p>
        <Link to={`/admin/schedule/${job.id}`} className="admin-button-light">Edit</Link>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </li>
  );
}
