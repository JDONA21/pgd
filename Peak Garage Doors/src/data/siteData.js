// All the business details and page copy live here.
// Update this file to change phone, email, services, towns, etc.

export const business = {
  name: 'Peak Garage Doors',
  phone: '719-377-0734',
  email: 'peakgaragedoors@outlook.com',
  owner: 'Jesus Cardona',
  ownerTitle: 'Owner / Operator',
  tagline: 'Quality service you can rely on',
  address: '', // street address (optional). Leave '' to show only city + zip.
  city: 'Colorado Springs, CO 80916',
  founded: 2016,
  hours: 'Mon–Fri, 8am–5pm',
  emergencyNote: '24/7 emergency service. Call or text anytime.',
  responseTime: 'in a timely manner',
  familyStory:
    'Peak Garage Doors is a family business that has served homes, businesses and truck owners across the Pikes Peak region since 2016. Owner Jesus Cardona brings more than 25 years of garage door experience and still handles installs and repairs himself. He works alongside sales technicians Joseph Cardona and Jesus Cardona Jr., who each have 15+ years in the trade, and technician Ryan Garcia-Cardona.',
};

// tel: links need digits only
export const phoneHref = `tel:+1${business.phone.replace(/\D/g, '')}`;
export const smsHref = `sms:+1${business.phone.replace(/\D/g, '')}`;

// Team members shown in the "Meet the team" section.
// Leave phone as '' to hide a number. Set text: true to show a "Text" link too.
export const team = [
  { name: 'Jesus Cardona', role: 'Owner / Operator', note: '25+ years of experience', phone: '719-377-0734' },
  { name: 'Joseph Cardona', role: 'Sales Technician', note: '15+ years of experience', phone: '719-357-3949', text: true },
  { name: 'Jesus Cardona Jr.', role: 'Sales Technician', note: '15+ years of experience', phone: '719-357-3933', text: true },
  { name: 'Ryan Garcia-Cardona', role: 'Technician', phone: '' },
];

export const toTel = (phone) => `tel:+1${phone.replace(/\D/g, '')}`;
export const toSms = (phone) => `sms:+1${phone.replace(/\D/g, '')}`;

export const heroChecks = [
  '24/7 emergency service',
  '25+ years of experience',
  'Residential & commercial',
  'Talk directly with the owner',
  'Se habla español',
  'Military discount',
];

export const services = [
  {
    title: 'Garage Door Repair',
    body: 'Noisy, stuck, off-track or slow doors fixed fast, usually in a single visit.',
    icon: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
  },
  {
    title: 'New Door Installation',
    body: 'Steel, insulated, wood-look and modern glass doors installed and dialed in.',
    icon: 'M3 21V8l9-5 9 5v13M7 21v-9h10v9M7 15h10M7 18h10',
  },
  {
    title: 'Spring Replacement',
    body: 'Broken torsion and extension springs replaced safely with quality parts.',
    icon: 'M6 4h12M6 20h12M8 4c8 2-8 4 0 6s-8 4 0 6 0 4 0 4M16 4c-8 2 8 4 0 6s8 4 0 6',
  },
  {
    title: 'Openers & Smart Controls',
    body: 'Quiet belt-drive, wall-mount and Wi-Fi openers, keypads and remotes.',
    icon: 'M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 7v4M10 15h4',
  },
  {
    title: '24/7 Emergency Service',
    body: "Door stuck open or car trapped inside? We're available 24/7. Call or text and we'll get you moving.",
    icon: 'M13 2L4 14h7l-1 8 9-12h-7z',
  },
  {
    title: 'Tune-Ups & Commercial',
    body: 'Seasonal maintenance plus service for shops and commercial doors.',
    icon: 'M4 7h16M4 12h16M4 17h10',
  },
];

// Highlighted below the service cards
export const fleetService = {
  title: 'Box Truck & Fleet Doors',
  body: 'We also repair roll-up doors on box trucks and delivery trucks, including FedEx contractor trucks. Broken springs, bent panels, stuck or noisy doors, worn straps, cables and seals.',
};

export const reasons = [
  { title: '25+ years of experience', body: 'Owner Jesus Cardona has over 25 years in the trade and still does the work himself, so you deal with the person whose name is on the job.' },
  { title: 'Done right the first time', body: 'Careful installs and repairs, with honest advice along the way.' },
  { title: 'Residential & commercial', body: 'From home garages and shop doors to roll-up doors on box trucks and delivery trucks.' },
  { title: 'Se habla español', body: 'We are happy to help you in English or Spanish.' },
];

export const steps = [
  { title: 'Call or request online', body: "Tell us what's happening with your door. We schedule a time that works for you." },
  { title: 'Honest assessment', body: 'We inspect the door, explain the options and give you a clear price.' },
  { title: 'Fixed and cleaned up', body: 'We do the work, test everything and leave your garage clean.' },
];

export const serviceAreas = [
  'Colorado Springs',
  'Monument',
  'Fountain',
  'Falcon',
  'Peyton',
  'Woodland Park',
  'Manitou Springs',
  'Black Forest',
];

export const serviceOptions = ['Repair', 'New door', 'Spring replacement', 'Opener', 'Commercial', 'Box truck / fleet', 'Other'];
