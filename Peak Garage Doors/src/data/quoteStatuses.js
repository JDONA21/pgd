// The stages a quote moves through.
// Must match the CHECK on quotes.status in server/db/migrations/0003_create_quotes.sql.
export const quoteStatuses = [
  { id: 'draft', label: 'Draft' },
  { id: 'sent', label: 'Sent' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'declined', label: 'Declined' },
];

export const quoteStatusIds = quoteStatuses.map((s) => s.id);
