// Date helpers for the admin pages. Times show in Colorado time (Mountain Time).
const ZONE = 'America/Denver';

/** '2026-12-05T22:23:00.000Z' -> 'Dec 5, 3:23 PM' */
export const formatTime = (iso) =>
  new Date(iso).toLocaleString('en-US', {
    timeZone: ZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** Today plus `days`, as '2027-01-04' (the format a date box uses). */
export function dateFromToday(days) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString('en-CA', { timeZone: ZONE }); // en-CA writes YYYY-MM-DD
}

// ---- Schedule helpers. Dates are 'YYYY-MM-DD' text, times are 'HH:MM' (24-hour). ----
// Math is done at noon UTC so a date never slips to the day before or after.
const atNoon = (ymd) => new Date(`${ymd}T12:00:00Z`);
const toYmd = (date) => date.toISOString().slice(0, 10);

/** Today in Colorado, as '2026-12-07'. */
export const today = () => dateFromToday(0);

/** '2026-12-07' plus 3 days -> '2026-12-10' (use a minus number to go back). */
export const addDays = (ymd, days) => toYmd(new Date(atNoon(ymd).getTime() + days * 86400000));

/** The Monday of the week a date is in. */
export function weekStart(ymd) {
  const day = atNoon(ymd).getUTCDay(); // 0 = Sunday ... 6 = Saturday
  return addDays(ymd, day === 0 ? -6 : 1 - day);
}

/** '2026-12-07' -> 'Mon, Dec 7' */
export const formatDay = (ymd) =>
  atNoon(ymd).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

/** '2026-12-07' -> 'Dec 7' */
export const formatShortDate = (ymd) =>
  atNoon(ymd).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

/** '2026-12-07' -> 'Dec 7, 2026' */
export const formatLongDate = (ymd) =>
  atNoon(ymd).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });

/** '13:30' -> '1:30 PM' */
export function formatClock(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** '08:00' plus 2 hours -> '10:00'. Returns null past midnight. */
export function addHours(hhmm, hours) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h + hours;
  return total > 23 || (total === 23 && m > 59) ? null : `${String(total).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** A job's time for showing: 'Arrive 8:00–10:00 AM (2-hr window)', '9:30 AM – 11:00 AM' or 'No time set'. */
export function formatJobTime(job) {
  if (!job.start_time) return 'No time set';
  if (job.window_hours && job.end_time) {
    const [start, end] = [formatClock(job.start_time), formatClock(job.end_time)];
    // "8:00 AM–10:00 AM" -> "8:00–10:00 AM" when both are AM (or both PM)
    const range = start.slice(-2) === end.slice(-2) ? `${start.slice(0, -3)}–${end}` : `${start}–${end}`;
    return `Arrive ${range} (${job.window_hours}-hr window)`;
  }
  return `${formatClock(job.start_time)}${job.end_time ? ` – ${formatClock(job.end_time)}` : ''}`;
}
