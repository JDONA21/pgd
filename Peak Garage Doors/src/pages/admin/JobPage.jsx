import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { team } from '../../data/team.js';
import { jobStatuses } from '../../data/jobStatuses.js';
import { getJob, getQuote, getEstimate, createJob, saveJob, deleteJob, setJobStatus } from '../../services/admin.js';
import { today, weekStart, formatDay, formatTime, addHours, formatJobTime } from '../../utils/dates.js';
import { formatPhone } from '../../utils/phone.js';
import { mapsHref } from '../../utils/maps.js';
import ReviewRequest from '../../components/admin/ReviewRequest.jsx';

// /admin/schedule/new                 a new job (?date=2026-12-07 picks the day)
// /admin/schedule/new?quote=12        filled in from quote #12
// /admin/schedule/new?estimate=5      filled in from estimate request #5
// /admin/schedule/8                   edit job #8
export default function JobPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const from = {
    quote: !id && params.get('quote') ? Number(params.get('quote')) : null,
    estimate: !id && params.get('estimate') ? Number(params.get('estimate')) : null,
    date: params.get('date'),
  };
  // A new key starts the form fresh when moving between jobs
  return <JobForm key={id || `new-${from.quote}-${from.estimate}-${from.date}`} jobId={id ? Number(id) : null} from={from} />;
}

const blank = (from) => ({
  quote_id: from.quote,
  estimate_id: from.estimate,
  customer_name: '',
  customer_phone: '',
  address: '',
  work: '',
  scheduled_date: from.date || today(),
  time_mode: 'none', // 'none', 'exact', '1' or '2' (hour window); only for the form
  start_time: '',
  end_time: '',
  assigned_to: '',
  notes: '',
});

// A saved job -> what the boxes show (empty boxes instead of null)
const toForm = (job) => ({
  ...Object.fromEntries(Object.entries(blank({})).map(([key]) => [key, job[key] ?? ''])),
  time_mode: !job.start_time ? 'none' : job.window_hours ? String(job.window_hours) : 'exact',
});

// What gets sent to the server: the time boxes that match the chosen kind of time
const toBody = ({ time_mode: mode, ...form }) => ({
  ...form,
  window_hours: mode === '1' || mode === '2' ? Number(mode) : 0,
  start_time: mode === 'none' ? '' : form.start_time,
  end_time: mode === 'exact' ? form.end_time : '', // a window's end is worked out by the server
});

// Quick picks for windows: 8–10, 10–12... (start times, 24-hour)
const WINDOW_STARTS = {
  1: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
  2: ['08:00', '10:00', '12:00', '14:00', '16:00'],
};
const shortHour = (hhmm) => String(Number(hhmm.slice(0, 2)) % 12 || 12);

function JobForm({ jobId, from }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => blank(from));
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(Boolean(jobId || from.quote || from.estimate));
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  // Load the job, or the quote/estimate to start from
  useEffect(() => {
    let current = true;
    let load = null;
    if (jobId) {
      load = getJob(jobId).then(({ job }) => {
        if (!current) return;
        setSaved(job);
        setForm(toForm(job));
      });
    } else if (from.quote) {
      load = getQuote(from.quote).then(({ quote }) => {
        if (!current) return;
        setForm((f) => ({
          ...f,
          estimate_id: quote.estimate_id,
          customer_name: quote.customer_name,
          customer_phone: quote.customer_phone || '',
          address: quote.customer_address || '',
          // The job description if there is one, otherwise the quote's lines
          work: quote.job_description || quote.items.filter((i) => i.price_cents > 0).map((i) => i.description).join(', '),
        }));
      });
    } else if (from.estimate) {
      load = getEstimate(from.estimate).then(({ estimate }) => {
        if (!current) return;
        setForm((f) => ({
          ...f,
          customer_name: estimate.name,
          customer_phone: formatPhone(estimate.phone),
          work: [estimate.service, estimate.message].filter(Boolean).join(': '),
        }));
      });
    }
    load
      ?.catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [jobId, from.quote, from.estimate]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const backToWeek = (date, notice) =>
    navigate(`/admin/schedule?week=${weekStart(date)}`, { state: notice ? { notice } : undefined });

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const { job } = saved ? await saveJob(saved.id, toBody(form)) : await createJob(toBody(form));
      backToWeek(job.scheduled_date, `${saved ? 'Saved' : 'Added'}: ${job.customer_name}, ${formatDay(job.scheduled_date)}.`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteJob(saved.id);
      backToWeek(saved.scheduled_date, `Removed ${saved.customer_name} from the schedule.`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (loading) return <p className="admin-empty">Loading…</p>;
  if (jobId && !saved) {
    return (
      <>
        <Link to="/admin/schedule" className="admin-back">← Schedule</Link>
        <p className="admin-error" role="alert">{error || 'Job not found.'}</p>
      </>
    );
  }

  return (
    <>
      <Link to={`/admin/schedule?week=${weekStart(form.scheduled_date || today())}`} className="admin-back">← Schedule</Link>
      <div className="admin-title-row">
        <h1>{saved ? 'Edit job' : 'Add job'}</h1>
      </div>
      {saved && (
        <p className="admin-small">
          Added by {saved.created_by}, {formatTime(saved.created_at)}
          {saved.updated_by && ` · Updated by ${saved.updated_by}, ${formatTime(saved.updated_at)}`}
        </p>
      )}
      {(form.quote_id || form.estimate_id) && (
        <p className="admin-small">
          From{' '}
          {form.quote_id ? <Link to={`/admin/quotes/${form.quote_id}`}>quote #{form.quote_id}</Link> : `estimate request #${form.estimate_id}`}
        </p>
      )}

      <fieldset className="admin-quote" disabled={busy}>
        <section className="admin-card">
          <h2 className="admin-section-title">When and who</h2>
          <div className="admin-grid">
            <label className="admin-field">
              <span>Date</span>
              <input type="date" value={form.scheduled_date} onChange={set('scheduled_date')} />
            </label>
            <label className="admin-field">
              <span>Time</span>
              <select value={form.time_mode} onChange={set('time_mode')}>
                <option value="none">No time yet</option>
                <option value="exact">Exact time</option>
                <option value="1">1-hour arrival window</option>
                <option value="2">2-hour arrival window</option>
              </select>
            </label>
          </div>

          {form.time_mode === 'exact' && (
            <div className="admin-grid">
              <label className="admin-field">
                <span>Start time</span>
                <input type="time" value={form.start_time} onChange={set('start_time')} step="900" />
              </label>
              <label className="admin-field">
                <span>End time (optional)</span>
                <input type="time" value={form.end_time} onChange={set('end_time')} step="900" />
              </label>
            </div>
          )}

          {(form.time_mode === '1' || form.time_mode === '2') && (
            <div className="admin-window">
              <div className="admin-window-picks" role="group" aria-label="Pick a window">
                {WINDOW_STARTS[form.time_mode].map((start) => (
                  <button
                    key={start}
                    type="button"
                    className={`admin-tab${form.start_time === start ? ' active' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, start_time: start }))}
                  >
                    {shortHour(start)}–{shortHour(addHours(start, Number(form.time_mode)))}
                  </button>
                ))}
              </div>
              <label className="admin-field admin-window-other">
                <span>Or the window starts at</span>
                <input type="time" value={form.start_time} onChange={set('start_time')} step="900" />
              </label>
              {form.start_time && addHours(form.start_time, Number(form.time_mode)) && (
                <p className="admin-small">
                  {formatJobTime({ start_time: form.start_time, end_time: addHours(form.start_time, Number(form.time_mode)), window_hours: Number(form.time_mode) })}
                </p>
              )}
            </div>
          )}
          <div className="admin-grid">
            <label className="admin-field">
              <span>Assigned to</span>
              <select value={form.assigned_to} onChange={set('assigned_to')}>
                <option value="">Not assigned yet</option>
                {team.map((m) => (
                  <option key={m.slug} value={m.slug}>{m.name}</option>
                ))}
              </select>
            </label>
            {saved && (
              <label className="admin-field">
                <span>Status</span>
                <select
                  value={saved.status}
                  onChange={(e) => {
                    setError('');
                    setJobStatus(saved.id, e.target.value)
                      .then(({ job }) => setSaved(job))
                      .catch((err) => setError(err.message));
                  }}
                >
                  {jobStatuses.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </section>

        <section className="admin-card">
          <h2 className="admin-section-title">Customer and job</h2>
          <div className="admin-grid">
            <label className="admin-field">
              <span>Name</span>
              <input value={form.customer_name} onChange={set('customer_name')} maxLength={100} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Phone</span>
              <input type="tel" value={form.customer_phone} onChange={set('customer_phone')} maxLength={30} autoComplete="off" />
            </label>
            <label className="admin-field admin-span">
              <span>
                Address
                {form.address && (
                  <> · <a href={mapsHref(form.address)} target="_blank" rel="noreferrer">Open in Maps</a></>
                )}
              </span>
              <input value={form.address} onChange={set('address')} maxLength={200} autoComplete="off" placeholder="e.g. 4360 Zircon Dr, Colorado Springs" />
            </label>
            <label className="admin-field admin-span">
              <span>Work</span>
              <textarea value={form.work} onChange={set('work')} rows={2} maxLength={1000} placeholder="e.g. Install 9×7 door and opener" />
            </label>
            <label className="admin-field admin-span">
              <span>Team notes (gate code, pets, parking…)</span>
              <textarea value={form.notes} onChange={set('notes')} rows={2} maxLength={2000} />
            </label>
          </div>
        </section>
      </fieldset>

      {saved?.status === 'done' && <ReviewRequest job={saved} />}

      {error && <p className="admin-error" role="alert">{error}</p>}

      {confirmDelete ? (
        <div className="admin-confirm">
          <p>Remove this job from the schedule? This can't be undone.</p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove} disabled={busy}>Remove</button>
            <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="admin-actions admin-quote-actions">
          <button type="button" className="btn btn-primary admin-save" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : saved ? 'Save changes' : 'Add to schedule'}
          </button>
          {saved && (
            <Link to={`/admin/schedule/orders/new?job=${saved.id}`} className="admin-button-light">+ Material order</Link>
          )}
          {saved && (
            <button type="button" className="admin-link-danger" onClick={() => setConfirmDelete(true)} disabled={busy}>Remove job</button>
          )}
        </div>
      )}
    </>
  );
}
