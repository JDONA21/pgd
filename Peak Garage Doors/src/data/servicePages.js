// One page per service: /services/<slug>. Each is written for the searches people
// make ("garage door spring repair Colorado Springs"), so Google can show that page.
//
// Facts here come from the team. Keep them true: no prices or promises we don't make.
//   - 1-year craftsmanship warranty on all work
//   - springs rated for 10,000 cycles, 1 to 3 year spring warranty, 30 min to 1 hr
//   - LiftMaster and Chamberlain openers; we also install openers customers buy
//   - same-day service, 24/7 emergency
// `estimateService` must match a choice in serviceOptions (src/data/services.js).
// `galleryCategory` shows a few photos from the Our Work page (optional).

export const servicePages = [
  {
    slug: 'garage-door-repair',
    name: 'Garage Door Repair',
    h1: 'Garage Door Repair and Service in Colorado Springs',
    metaTitle: 'Garage Door Repair & Service Colorado Springs | Same-Day | Peak',
    metaDescription:
      'Same-day garage door repair and service in Colorado Springs. Noisy, stuck, off-track or slow doors fixed fast. 1-year craftsmanship warranty.',
    intro:
      "Noisy, stuck, off-track or slow? We fix most garage doors in a single visit, and we offer same-day service so you're not stuck waiting.",
    signs: [
      'The door is loud, grinding or shaking',
      "It won't open or close all the way",
      'The door came off its track or looks crooked',
      'It reverses before it closes',
      'A cable looks loose, frayed or broken',
      'The door moves slowly or jerks',
    ],
    included: [
      'A full look at the door, springs, cables, rollers and opener',
      'A clear price before we start',
      'The repair done right, usually in one visit',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'Timing', value: 'Same-day service available' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'Can you fix my door today?',
        a: 'We offer same-day service, and most repairs are done in a single visit. Call or text and we will let you know the soonest time we can be there.',
      },
      {
        q: 'Should I keep using a door that is off track or making noise?',
        a: "It's safest not to. A door that's off track or straining can get worse or fall. Leave it where it is and call or text us.",
      },
      {
        q: 'What if it turns out to be a spring or the opener?',
        a: 'We handle springs and openers too, so one visit can take care of the whole problem.',
      },
    ],
    estimateService: 'Repair',
    related: ['spring-replacement', 'garage-door-openers', 'emergency-garage-door-repair'],
  },
  {
    slug: 'spring-replacement',
    name: 'Spring Replacement',
    h1: 'Garage Door Spring Replacement in Colorado Springs',
    metaTitle: 'Garage Door Spring Replacement Colorado Springs | Peak',
    metaDescription:
      'Broken garage door spring? Same-day replacement in Colorado Springs, usually in 30–60 minutes. 10,000-cycle springs with a 1–3 year warranty.',
    intro:
      'Heard a loud bang, and now the door won’t lift? That’s usually a broken spring. We replace torsion and extension springs safely, usually in 30 minutes to an hour, with same-day service.',
    signs: [
      'A loud bang from the garage',
      "The door won't lift, or only lifts a few inches",
      'You can see a gap in the spring above the door',
      'The door feels very heavy when you lift it by hand',
      'The door slams shut or closes crooked',
      'The opener runs but the door barely moves',
    ],
    included: [
      'Springs rated for 10,000 cycles',
      'A 1 to 3 year warranty on the springs (depending on the spring)',
      '1-year craftsmanship warranty on our work',
      'We check the door, cables and opener while we are there',
    ],
    facts: [
      { label: 'How long', value: 'Usually 30 minutes to an hour' },
      { label: 'Springs', value: 'Rated for 10,000 cycles' },
      { label: 'Spring warranty', value: '1 to 3 years' },
      { label: 'Timing', value: 'Same-day service available' },
    ],
    faq: [
      {
        q: 'Is it safe to open my door with a broken spring?',
        a: 'Please don’t. Without a working spring the door is very heavy, and it can fall or damage the opener. Leave it closed and call or text us.',
      },
      {
        q: 'How long does a spring replacement take?',
        a: 'Most spring jobs take 30 minutes to an hour.',
      },
      {
        q: 'What warranty do I get?',
        a: 'Our springs are rated for 10,000 cycles and come with a 1 to 3 year warranty, depending on the spring. Our work also has a 1-year craftsmanship warranty.',
      },
      {
        q: 'Can I replace a garage door spring myself?',
        a: 'Garage door springs are under a lot of tension and can cause serious injuries. We recommend having a trained technician do it.',
      },
    ],
    estimateService: 'Spring replacement',
    related: ['garage-door-repair', 'emergency-garage-door-repair', 'garage-door-openers'],
  },
  {
    slug: 'new-garage-doors',
    name: 'New Garage Doors',
    h1: 'New Garage Doors and Installation in Colorado Springs',
    metaTitle: 'New Garage Door Installation Colorado Springs | Peak Garage Doors',
    metaDescription:
      'New garage doors installed in Colorado Springs: steel, insulated, wood-look, carriage house and glass. Amarr and DoorLink dealer.',
    intro:
      'Steel, insulated, wood-look, carriage house or modern glass: we install new garage doors and dial them in so they look great and run smoothly. You can even try a new door on a photo of your house first.',
    signs: [
      'Your door is dented, faded or out of style',
      'You want a quieter, better-insulated garage',
      'Repairs keep adding up on an old door',
      "You're updating the front of your home",
      'You are building a new home or garage',
    ],
    included: [
      'Help picking a style, color and windows',
      'Doors from Amarr and DoorLink, the brands we install most',
      'Professional installation, adjusted to run smoothly',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'Brands', value: 'Amarr and DoorLink' },
      { label: 'Styles', value: 'Steel, insulated, wood-look, carriage house, modern glass' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'Can I see what a new door would look like on my house?',
        a: 'Yes. Use our Design your door tools to upload a photo of your house and try styles, then add a screenshot to your estimate request.',
        link: { to: '/#design', label: 'Design your door' },
      },
      {
        q: 'Which brands do you install?',
        a: 'Most often Amarr and DoorLink. We are a dealer for both.',
      },
      {
        q: 'Do you install doors on new construction?',
        a: 'Yes, we install doors on new homes and garages as well as replacements.',
      },
    ],
    estimateService: 'New door',
    galleryCategory: ['before-after', 'new-construction'],
    related: ['garage-door-openers', 'garage-door-repair', 'commercial-garage-doors'],
  },
  {
    slug: 'garage-door-openers',
    name: 'Garage Door Openers',
    h1: 'Garage Door Opener Replacement and Repair in Colorado Springs',
    metaTitle: 'Garage Door Opener Replacement Colorado Springs | Peak',
    metaDescription:
      'Garage door opener replacement, installation and repair in Colorado Springs. LiftMaster and Chamberlain, Wi-Fi, keypads and remotes.',
    intro:
      'Old opener loud, slow or giving out? We replace, install and repair LiftMaster and Chamberlain openers, including quiet belt-drive, wall-mount and Wi-Fi models, plus remotes and optional keypads. Already bought an opener? We can install it for you.',
    signs: [
      'The opener is loud or the door shakes when it runs',
      'The remote works only sometimes',
      'The door starts, then stops or reverses',
      'You want to open the garage from your phone',
      'Your opener is old and you want something quieter',
    ],
    included: [
      'LiftMaster and Chamberlain openers',
      'Installing an opener you already bought',
      'Remotes included, keypads available as an add-on',
      'Simple, easy Wi-Fi setup',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'Brands', value: 'LiftMaster and Chamberlain' },
      { label: 'Your own opener', value: 'We can install it' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'Can you install an opener I bought myself?',
        a: 'Yes. Let us know the brand and model when you request an estimate and we will install it.',
      },
      {
        q: 'Should I repair or replace my garage door opener?',
        a: 'If it is a small fix, we repair it. If your opener is old, loud or keeps acting up, a replacement is often the better deal. We install LiftMaster and Chamberlain, including quiet belt-drive, wall-mount and Wi-Fi models you can control from your phone.',
      },
      {
        q: 'My door reverses before it closes. Is it the opener?',
        a: 'Often it is the safety sensors near the floor being blocked or out of line. If that is not it, we can check the opener and the door.',
      },
    ],
    estimateService: 'Opener',
    related: ['garage-door-repair', 'new-garage-doors', 'spring-replacement'],
  },
  {
    slug: 'emergency-garage-door-repair',
    name: '24/7 Emergency Service',
    h1: '24/7 Emergency Garage Door Repair in Colorado Springs',
    metaTitle: '24/7 Emergency Garage Door Repair Colorado Springs | Peak',
    metaDescription:
      'Garage door stuck open or car trapped inside? 24/7 emergency garage door repair in Colorado Springs. Call or text 719-377-0734 any time.',
    intro:
      "Door stuck open, car trapped inside, or a spring just snapped? We're available 24/7. Call or text and we'll get you moving.",
    signs: [
      'The door is stuck open and you can’t secure your home',
      'Your car is trapped inside',
      'A spring or cable just broke',
      'The door came off its track or is hanging crooked',
      'The door was hit by a vehicle',
    ],
    included: [
      'Call or text any time, day or night',
      'Same-day service',
      'Getting your door working or safely secured',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'Available', value: '24/7, call or text' },
      { label: 'Timing', value: 'Same-day service' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'Are you really available 24/7?',
        a: 'Yes. Call or text 719-377-0734 any time, including nights and weekends.',
      },
      {
        q: 'What should I do while I wait?',
        a: 'Keep people and cars away from the door, and don’t try to force it or lift it by hand, especially if a spring is broken.',
      },
    ],
    estimateService: 'Repair',
    related: ['spring-replacement', 'garage-door-repair', 'box-truck-doors'],
  },
  {
    slug: 'commercial-garage-doors',
    name: 'Tune-Ups & Commercial',
    h1: 'Garage Door Tune-Ups and Commercial Service in Colorado Springs',
    metaTitle: 'Commercial Garage Door Service & Tune-Ups Colorado Springs | Peak',
    metaDescription:
      'Garage door tune-ups and commercial door service for shops and businesses in Colorado Springs. Same-day service and a 1-year craftsmanship warranty.',
    intro:
      'Seasonal tune-ups keep your door quiet and catch small problems before they become big ones. We also service doors for shops and businesses.',
    signs: [
      "It's been a year or more since anyone looked at your door",
      'The door is getting louder or slower',
      'Your shop door is used many times a day',
      'You want fewer surprise breakdowns',
    ],
    included: [
      'Checking springs, cables, rollers, hinges and tracks',
      'Lubricating moving parts and adjusting the door',
      'Testing the opener and safety sensors',
      'Service for shops and commercial doors',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'For', value: 'Homes, shops and businesses' },
      { label: 'Timing', value: 'Same-day service available' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'How often should a garage door get a tune-up?',
        a: 'Once a year is a good habit for most homes. Busy shop doors may need it more often.',
      },
      {
        q: 'Do you work on commercial doors?',
        a: 'Yes, we service doors for shops and businesses. Tell us about your door in the estimate request and we will follow up.',
      },
    ],
    estimateService: 'Commercial',
    galleryCategory: ['commercial'],
    related: ['box-truck-doors', 'garage-door-repair', 'spring-replacement'],
  },
  {
    slug: 'box-truck-doors',
    name: 'Box Truck & Fleet Doors',
    h1: 'Box Truck and Fleet Roll-Up Door Repair in Colorado Springs',
    metaTitle: 'Box Truck Roll-Up Door Repair Colorado Springs | Peak Garage Doors',
    metaDescription:
      'Roll-up door repair for box trucks and delivery trucks in Colorado Springs, including FedEx contractor trucks: springs, panels, stuck or noisy doors.',
    intro:
      'We repair roll-up doors on box trucks and delivery trucks, including FedEx contractor trucks. Truck doors vary a lot, so we take a look first and give you a clear quote before we start.',
    signs: [
      "The door won't roll up, or comes down too fast",
      'A broken spring',
      'Bent panels',
      'The door is stuck or noisy',
      'Worn straps, cables or seals',
    ],
    included: [
      'A look at the door first, then a clear quote',
      'Springs, panels, straps, cables and seals',
      'Help keeping fleet trucks on the road',
      '1-year craftsmanship warranty on our work',
    ],
    facts: [
      { label: 'Trucks', value: 'Box trucks, delivery trucks, FedEx contractor trucks' },
      { label: 'Quote', value: 'We look first, then give you a clear price' },
      { label: 'Warranty', value: '1-year craftsmanship warranty' },
    ],
    faq: [
      {
        q: 'Do you work on FedEx contractor trucks?',
        a: 'Yes. We repair roll-up doors on FedEx contractor trucks and other delivery fleets.',
      },
      {
        q: 'How long does a truck door repair take?',
        a: 'Truck doors vary a lot, so we look at it first and tell you what it needs and how long it will take before we start.',
      },
      {
        q: 'Can you work on several trucks?',
        a: 'Yes. Tell us how many trucks and what is going on with each, and we will plan the work with you.',
      },
    ],
    estimateService: 'Box truck / fleet',
    related: ['commercial-garage-doors', 'emergency-garage-door-repair', 'spring-replacement'],
  },
];

export const findServicePage = (slug) => servicePages.find((p) => p.slug === slug);
export const servicePath = (slug) => `/services/${slug}`;
