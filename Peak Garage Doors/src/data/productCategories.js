// Price list categories (admin only). The ids match the CHECK in migration 0011.
export const productCategories = [
  { id: 'doors', label: 'Doors' },
  { id: 'openers', label: 'Openers' },
  { id: 'springs', label: 'Springs' },
  { id: 'parts', label: 'Parts' },
  { id: 'labor', label: 'Labor' },
  { id: 'other', label: 'Other' },
];

export const productCategoryIds = productCategories.map((c) => c.id);

export const categoryLabel = (id) => productCategories.find((c) => c.id === id)?.label || 'Other';
