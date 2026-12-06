import { team } from "../../src/data/team.js";
import { addHours } from "../../src/utils/dates.js";

const LIMITS = { name: 100, phone: 30, address: 200, work: 1000, notes: 2000 };

const text = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s); // 24-hour "09:00"

const optionalId = (value) => {
  if (value == null || value === "") return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : NaN;
};

/**
 * Checks a job sent from the admin page and cleans it up.
 * Returns { job, error }.
 */
export function validateJob(body) {
  const fail = (error) => ({ job: null, error });
  if (!body || typeof body !== "object") return fail("Request body is required.");

  const name = text(body.customer_name, LIMITS.name);
  const phone = text(body.customer_phone, LIMITS.phone);
  const date = text(body.scheduled_date, 10);
  const start = text(body.start_time, 5);
  let end = text(body.end_time, 5);
  // 0 = exact time, 1 or 2 = an arrival window of that many hours
  const windowHours = body.window_hours == null || body.window_hours === "" ? 0 : Number(body.window_hours);
  const assigned = text(body.assigned_to, 50);

  if (!name) return fail("Please enter the customer's name.");
  if (phone && phone.replace(/\D/g, "").length < 10)
    return fail("Please enter a phone number with area code, or leave it blank.");
  if (!isDate(date)) return fail("Please pick a date.");
  if (start && !isTime(start)) return fail("Please pick a valid start time.");
  if (end && !isTime(end)) return fail("Please pick a valid end time.");
  if (![0, 1, 2].includes(windowHours)) return fail("Pick a 1- or 2-hour window, or an exact time.");
  if (windowHours) {
    // A window's end is always worked out here from its start, so it can't be wrong
    if (!start) return fail("Pick when the arrival window starts.");
    end = addHours(start, windowHours);
    if (!end) return fail("That window would run past midnight. Pick an earlier start.");
  }
  if (end && !start) return fail("Add a start time, or clear the end time.");
  // "09:00" < "11:30" works as text because both are zero-padded
  if (start && end && end <= start) return fail("The end time must be after the start time.");
  if (assigned && !team.some((m) => m.slug === assigned))
    return fail("Pick someone from the team, or leave it unassigned.");

  const quoteId = optionalId(body.quote_id);
  const estimateId = optionalId(body.estimate_id);
  if (Number.isNaN(quoteId) || Number.isNaN(estimateId)) return fail("Unknown quote or estimate.");

  return {
    job: {
      quote_id: quoteId,
      estimate_id: estimateId,
      customer_name: name,
      customer_phone: phone || null,
      address: text(body.address, LIMITS.address) || null,
      work: text(body.work, LIMITS.work) || null,
      scheduled_date: date,
      start_time: start || null,
      end_time: end || null,
      window_hours: windowHours,
      assigned_to: assigned || null,
      notes: text(body.notes, LIMITS.notes) || null,
    },
    error: null,
  };
}
