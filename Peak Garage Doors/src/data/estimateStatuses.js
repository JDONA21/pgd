// The stages an estimate request moves through, in order.
// Used by the admin page (labels, filters) and by the backend (only these are allowed).
// Must match the CHECK on estimates.status in server/db/migrations/0001_create_estimates.sql.
export const estimateStatuses = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'quoted', label: 'Quoted' },
  { id: 'won', label: 'Won' },
  { id: 'lost', label: 'Lost' },
];

export const statusIds = estimateStatuses.map((s) => s.id);
