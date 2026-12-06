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
