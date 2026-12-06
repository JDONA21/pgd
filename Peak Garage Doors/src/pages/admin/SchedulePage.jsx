import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { team } from '../../data/team.js';
import { getJobs, setJobStatus, getOrders, setOrderStatus } from '../../services/admin.js';
import { today, addDays, weekStart, formatDay, formatShortDate } from '../../utils/dates.js';
import JobCard from '../../components/admin/JobCard.jsx';
import OrderCard from '../../components/admin/OrderCard.jsx';

const UPCOMING_DAYS = 56; // "Next 8 weeks"

// /admin/schedule: jobs and material orders.
//   ?view=week (default)  one week, Monday to Sunday. ?week=2026-12-07 picks the week.
//   ?view=upcoming        everything in the next 8 weeks, as one list
//   ?who=joseph           only that person's jobs (orders always show)
// Keeping these in the address means Back, Refresh and shared links keep your place.
// Phones see a day-by-day list; computers see a 7-column week grid (switched in Admin.css).
export default function SchedulePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const view = params.get('view') === 'upcoming' ? 'upcoming' : 'week';
  const week = params.get('week') || weekStart(today());
  const who = params.get('who') || '';
  const from = view === 'week' ? week : today();
  const to = view === 'week' ? addDays(week, 6) : addDays(today(), UPCOMING_DAYS - 1);

  const [jobs, setJobs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [soon, setSoon] = useState([]); // orders still waiting, due by tomorrow (late ones too)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const notice = location.state?.notice || '';

  useEffect(() => {
    let current = true;
    Promise.all([
      getJobs(from, to, who),
      getOrders(from, to),
      getOrders('2000-01-01', addDays(today(), 1), 'ordered'),
    ])
      .then(([j, o, s]) => {
        if (!current) return;
        setJobs(j.jobs);
        setOrders(o.orders);
        setSoon(s.orders);
        setError('');
      })
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [from, to, who, reloadKey]);

  // Changes the view, week or person; loading is switched on here, by whoever asks
  const go = (changes) => {
    setLoading(true);
    const next = { view: view === 'week' ? '' : view, week: view === 'week' ? week : '', who, ...changes };
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)));
  };

  const reload = () => setReloadKey((k) => k + 1);
  const changeJob = async (id, status) => {
    await setJobStatus(id, status);
    reload();
  };
  const changeOrder = async (id, status) => {
    await setOrderStatus(id, status);
    reload();
  };

  const jobsOn = (day) => jobs.filter((j) => j.scheduled_date === day);
  const ordersOn = (day) => orders.filter((o) => o.expected_date === day);
  const thisWeek = weekStart(today());
  const dayLabel = (day) => {
    if (day === today()) return `Today · ${formatDay(day)}`;
    if (day === addDays(today(), 1)) return `Tomorrow · ${formatDay(day)}`;
    return formatDay(day);
  };

  // Week: all 7 days. Next 8 weeks: today, then only days with something on them.
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const listDays =
    view === 'week'
      ? weekDays
      : [...new Set([today(), ...jobs.map((j) => j.scheduled_date), ...orders.map((o) => o.expected_date)])].sort();

  return (
    <>
      <div className="admin-title-row">
        <h1>Schedule</h1>
        <div className="admin-actions">
          <Link to="/admin/schedule/orders/new" className="admin-button-light">+ Add order</Link>
          <Link to="/admin/schedule/new" className="btn btn-primary admin-save">+ Add job</Link>
        </div>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Schedule view">
        <button type="button" role="tab" aria-selected={view === 'week'} className={`admin-tab${view === 'week' ? ' active' : ''}`} onClick={() => view !== 'week' && go({ view: '', week: thisWeek })}>
          Week
        </button>
        <button type="button" role="tab" aria-selected={view === 'upcoming'} className={`admin-tab${view === 'upcoming' ? ' active' : ''}`} onClick={() => view !== 'upcoming' && go({ view: 'upcoming', week: '' })}>
          Next 8 weeks
        </button>
      </div>

      <div className="admin-week-bar">
        {view === 'week' ? (
          <div className="admin-actions">
            <button type="button" className="admin-button-light" onClick={() => go({ week: addDays(week, -7) })} aria-label="Previous week">‹</button>
            <button type="button" className="admin-button-light" onClick={() => go({ week: thisWeek })} disabled={week === thisWeek}>This week</button>
            <button type="button" className="admin-button-light" onClick={() => go({ week: addDays(week, 7) })} aria-label="Next week">›</button>
            <strong className="admin-week-label">{formatShortDate(week)} – {formatShortDate(addDays(week, 6))}</strong>
          </div>
        ) : (
          <strong className="admin-week-label">{formatShortDate(from)} – {formatShortDate(to)}</strong>
        )}
        <div className="admin-actions">
          <label className="admin-who">
            <span className="admin-sr-only">Go to date</span>
            <input
              type="date"
              title="Go to the week of a date"
              onChange={(e) => e.target.value && go({ view: '', week: weekStart(e.target.value) })}
            />
          </label>
          <label className="admin-who">
            <span className="admin-sr-only">Show jobs for</span>
            <select value={who} onChange={(e) => go({ who: e.target.value })}>
              <option value="">Everyone</option>
              {team.map((m) => (
                <option key={m.slug} value={m.slug}>{m.name}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading && <p className="admin-small">Loading…</p>}

      {/* Material that's due: plan the pickup */}
      {soon.length > 0 && (
        <section className="admin-soon">
          <h2>📦 Arriving soon ({soon.length})</h2>
          <p className="admin-small">Due today or tomorrow, or late. Mark them Arrived, then Picked up.</p>
          <ul className="admin-list">
            {soon.map((order) => (
              <OrderCard key={`${order.id}-${order.updated_at}`} order={order} showDate onStatus={changeOrder} />
            ))}
          </ul>
        </section>
      )}

      {/* Phones (and the 8-week view everywhere): one day after another */}
      <div className={`admin-days${view === 'upcoming' ? ' admin-days-always' : ''}`}>
        {listDays.map((day) => {
          const dayJobs = jobsOn(day);
          const dayOrders = ordersOn(day);
          return (
            <section key={day} className={`admin-day${day === today() ? ' is-today' : ''}${day < today() ? ' is-past' : ''}`}>
              <div className="admin-day-head">
                <h2>{dayLabel(day)}</h2>
                <Link to={`/admin/schedule/new?date=${day}`} className="admin-day-add" aria-label={`Add job on ${formatDay(day)}`}>+ Add</Link>
              </div>
              {dayJobs.length + dayOrders.length ? (
                <ul className="admin-list">
                  {dayOrders.map((order) => (
                    <OrderCard key={`o${order.id}-${order.updated_at}`} order={order} onStatus={changeOrder} />
                  ))}
                  {dayJobs.map((job) => (
                    <JobCard key={`${job.id}-${job.updated_at}`} job={job} onStatus={changeJob} />
                  ))}
                </ul>
              ) : (
                <p className="admin-small">Nothing scheduled</p>
              )}
            </section>
          );
        })}
      </div>

      {/* Computers, week view: the whole week side by side */}
      {view === 'week' && (
        <div className="admin-week-grid">
          {weekDays.map((day) => (
            <section key={day} className={`admin-week-col${day === today() ? ' is-today' : ''}`}>
              <div className="admin-week-col-head">
                <span>{formatDay(day)}</span>
                <Link to={`/admin/schedule/new?date=${day}`} aria-label={`Add job on ${formatDay(day)}`}>+</Link>
              </div>
              {ordersOn(day).map((order) => (
                <OrderCard key={`o${order.id}`} order={order} compact />
              ))}
              {jobsOn(day).map((job) => (
                <JobCard key={job.id} job={job} compact />
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
