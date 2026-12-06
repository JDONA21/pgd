// The stages of a scheduled job, in order.
// Must match the CHECK on jobs.status in server/db/migrations/0006_create_jobs.sql.
export const jobStatuses = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'on_the_way', label: 'On the way' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
  { id: 'canceled', label: 'Canceled' },
];

export const jobStatusIds = jobStatuses.map((s) => s.id);
