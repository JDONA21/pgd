// Services offered, shown as cards in the Services section.
// icon is an SVG path drawn at 24x24.
export const services = [
  {
    title: 'Garage Door Repair',
    slug: 'garage-door-repair', // page: /services/garage-door-repair
    body: 'Noisy, stuck, off-track or slow doors fixed fast, usually in a single visit.',
    icon: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
  },
  {
    title: 'New Door Installation',
    slug: 'new-garage-doors', // page: /services/new-garage-doors
    body: 'Steel, insulated, wood-look and modern glass doors installed and dialed in.',
    icon: 'M3 21V8l9-5 9 5v13M7 21v-9h10v9M7 15h10M7 18h10',
  },
  {
    title: 'Spring Replacement',
    slug: 'spring-replacement', // page: /services/spring-replacement
    body: 'Broken torsion and extension springs replaced safely with quality parts.',
    icon: 'M6 4h12M6 20h12M8 4c8 2-8 4 0 6s-8 4 0 6 0 4 0 4M16 4c-8 2 8 4 0 6s8 4 0 6',
  },
  {
    title: 'Openers & Smart Controls',
    slug: 'garage-door-openers', // page: /services/garage-door-openers
    body: 'Opener replacement and repair: quiet belt-drive, wall-mount and Wi-Fi openers, keypads and remotes.',
    icon: 'M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 7v4M10 15h4',
  },
  {
    title: '24/7 Emergency Service',
    slug: 'emergency-garage-door-repair', // page: /services/emergency-garage-door-repair
    body: "Door stuck open or car trapped inside? We're available 24/7. Call or text and we'll get you moving.",
    icon: 'M13 2L4 14h7l-1 8 9-12h-7z',
  },
  {
    title: 'Tune-Ups & Commercial',
    slug: 'commercial-garage-doors', // page: /services/commercial-garage-doors
    body: 'Seasonal maintenance plus service for shops and commercial doors.',
    icon: 'M4 7h16M4 12h16M4 17h10',
  },
];

// Box truck / fleet callout shown below the service cards
export const fleetService = {
  title: 'Box Truck & Fleet Doors',
  slug: 'box-truck-doors', // page: /services/box-truck-doors
  body: 'We also repair roll-up doors on box trucks and delivery trucks, including FedEx contractor trucks. Broken springs, bent panels, stuck or noisy doors, worn straps, cables and seals.',
};

// Choices in the "Service needed" dropdown on the estimate form
export const serviceOptions = ['Repair', 'New door', 'Spring replacement', 'Opener', 'Commercial', 'Box truck / fleet', 'Other'];
