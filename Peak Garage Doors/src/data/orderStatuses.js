// The stages of a material order.
// Must match the CHECK on orders.status in server/db/migrations/0007_create_orders.sql.
export const orderStatuses = [
  { id: 'ordered', label: 'Ordered' },
  { id: 'arrived', label: 'Arrived' },
  { id: 'picked_up', label: 'Picked up' },
  { id: 'canceled', label: 'Canceled' },
];

export const orderStatusIds = orderStatuses.map((s) => s.id);
