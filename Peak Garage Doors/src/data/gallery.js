// Photos for the "Our Work" page.
// `featured: true` photos also show in the preview on the home page (keep it to 3 or 6 so the rows fill).
// Images live in public/gallery/. Each photo has a large version (name.webp)
// and a small one for the grid (name-thumb.webp).
// To add a photo: drop both files in public/gallery/ and add a line below.

export const galleryFilters = [
  { id: 'all', label: 'All Work' },
  { id: 'before-after', label: 'Before & After' },
  { id: 'install', label: 'Installs' },
  { id: 'new-construction', label: 'New Construction' },
  { id: 'commercial', label: 'Commercial' },
];

export const categoryLabels = {
  'before-after': 'Before & After',
  install: 'Install',
  'new-construction': 'New Construction',
  commercial: 'Commercial',
};

export const galleryItems = [
  // Before & after: `before` and `after` are image names
  {
    id: 'ba-black-modern',
    category: 'before-after',
    featured: true,
    title: 'Raised panel to black modern',
    caption: 'Cream raised-panel doors replaced with black modern doors and offset windows.',
    before: 'ba-black-modern-before',
    after: 'ba-black-modern-after',
  },
  {
    id: 'ba-cedar-carriage',
    category: 'before-after',
    title: 'Custom cedar carriage doors',
    caption: 'Plain flush doors replaced with custom cedar arched-top doors.',
    before: 'ba-cedar-carriage-before',
    after: 'ba-cedar-carriage-after',
  },
  {
    id: 'ba-woodgrain-glass',
    category: 'before-after',
    title: 'Wood-grain with decorative glass',
    caption: 'Worn brown doors replaced with wood-grain doors and decorative glass.',
    before: 'ba-woodgrain-glass-before',
    after: 'ba-woodgrain-glass-after',
  },
  {
    id: 'ba-white-long-panel',
    category: 'before-after',
    title: 'Fresh white long panel',
    caption: 'A dated flush door replaced with a white long-panel door and grid windows.',
    before: 'ba-white-long-panel-before',
    after: 'ba-white-long-panel-after',
  },

  // Installs
  { id: 'i-carriage-prairie', category: 'install', image: 'install-carriage-prairie', title: 'Dark carriage doors with prairie glass' },
  { id: 'i-mahogany-carriage', category: 'install', image: 'install-mahogany-carriage', title: 'Mahogany wood-grain carriage door' },
  { id: 'i-white-carriage-stucco', category: 'install', image: 'install-white-carriage-stucco', title: 'White carriage-style doors with grid windows' },
  { id: 'i-black-carriage', category: 'install', image: 'install-black-carriage', title: 'Black wood-grain door with windows' },
  { id: 'i-white-carriage-hardware', category: 'install', image: 'install-white-carriage-hardware', title: 'White carriage door with grid windows and hardware' },
  { id: 'i-black-cedar', category: 'install', image: 'install-black-modern-cedar', title: 'Black textured modern door' },
  { id: 'i-walnut-windows', category: 'install', image: 'install-walnut-windows', title: 'Walnut wood-grain with windows' },
  { id: 'i-woodlook-offset', category: 'install', image: 'install-woodlook-offset-windows', title: 'Wood-look modern door with offset glass' },
  { id: 'i-white-sunburst', category: 'install', image: 'install-white-sunburst', title: 'White raised panel with sunburst windows' },
  { id: 'i-carriage-tan-brick', category: 'install', image: 'install-carriage-tan-brick', title: 'Wood-grain carriage doors with hardware' },
  { id: 'i-woodlook-gray', category: 'install', image: 'install-woodlook-gray-brick', title: 'Wood-look modern door' },
  { id: 'i-white-carriage', category: 'install', image: 'install-white-carriage', title: 'White carriage door with black hardware' },
  { id: 'i-grid-white-brick', category: 'install', image: 'install-woodgrain-grid-white-brick', title: 'Wood-grain door with grid windows' },
  { id: 'i-white-modern-stucco', category: 'install', image: 'install-white-modern-stucco', title: 'White modern door with offset glass' },
  { id: 'i-dark-carriage', category: 'install', image: 'install-dark-carriage-brick', title: 'Dark brown carriage-style door' },
  { id: 'i-white-long-panel', category: 'install', image: 'install-white-long-panel', title: 'White long panel with clear windows' },
  { id: 'i-tan-windows', category: 'install', image: 'install-tan-windows', title: 'Tan raised panel with windows' },

  // New construction
  { id: 'n-glass-pair', category: 'new-construction', image: 'newc-full-view-glass-pair', title: 'Black full-view glass doors', featured: true },
  { id: 'n-woodgrain-modern', category: 'new-construction', image: 'newc-woodgrain-modern-pair', title: 'Dark wood-grain modern doors with offset glass', featured: true },
  { id: 'n-black-cedar', category: 'new-construction', image: 'newc-black-modern-cedar', title: 'Black modern doors with cedar trim', featured: true },
  { id: 'n-frosted-glass', category: 'new-construction', image: 'newc-frosted-glass-pair', title: 'Frosted full-view glass doors' },
  { id: 'n-glass-install', category: 'new-construction', image: 'newc-glass-door-install', title: 'Full-view glass door going in' },
  { id: 'n-stucco-pair', category: 'new-construction', image: 'newc-stucco-modern-pair', title: 'White modern doors with offset glass' },
  { id: 'n-pole-barn', category: 'new-construction', image: 'newc-pole-barn-woodgrain', title: 'Wood-grain doors on a pole barn' },
  { id: 'n-pole-barn-almond', category: 'new-construction', image: 'newc-pole-barn-almond', title: 'Raised-panel doors on a pole barn' },
  { id: 'n-white-offset', category: 'new-construction', image: 'newc-white-modern-offset', title: 'White modern door with offset windows' },
  { id: 'n-osb-flush', category: 'new-construction', image: 'newc-osb-white-flush', title: 'White flush modern door' },
  { id: 'n-wrapped', category: 'new-construction', image: 'newc-wrapped-white-raised', title: 'White raised-panel door' },
  { id: 'n-osb-raised', category: 'new-construction', image: 'newc-osb-white-raised', title: 'White raised-panel door' },
  { id: 'n-roll-up', category: 'new-construction', image: 'newc-roll-up-door', title: 'Roll-up door' },

  // Commercial
  { id: 'c-red-shop', category: 'commercial', image: 'commercial-red-shop-woodgrain', title: 'Wood-grain door on a metal shop', featured: true },
  { id: 'c-full-view-glass', category: 'commercial', image: 'commercial-full-view-glass', title: 'Clear full-view glass door for a shop', featured: true },
  { id: 'c-storage-units', category: 'commercial', image: 'commercial-storage-units', title: 'Doors for a row of storage units' },
  { id: 'c-metal-shop', category: 'commercial', image: 'newc-commercial-shop-door', title: 'Commercial door for a metal shop' },
];

export const featuredItems = galleryItems.filter((item) => item.featured);

export const largeSrc = (name) => `/gallery/${name}.webp`;
export const thumbSrc = (name) => `/gallery/${name}-thumb.webp`;
