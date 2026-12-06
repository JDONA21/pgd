// Team members shown in the "Meet the team" section and on the digital business cards.
// Leave phone as '' to hide a number. Set text: true to show a "Text" link too.
// email is optional: leave it out to show only the phone.
// slug = the end of each person's card address, e.g. /card/joseph (lowercase, no spaces).
export const team = [
  { slug: 'jesus', name: 'Jesus Cardona', role: 'Owner / Operator', note: '25+ years of experience', phone: '719-377-0734' },
  { slug: 'joseph', name: 'Joseph Cardona', role: 'Sales Technician', note: '15+ years of experience', phone: '719-357-3949', text: true, email: 'peakgaragedoorsjoseph@gmail.com' },
  { slug: 'jesus-jr', name: 'Jesus Cardona Jr.', role: 'Sales Technician', note: '15+ years of experience', phone: '719-357-3933', text: true, email: 'peakgaragedoorsjr@gmail.com' },
  { slug: 'ryan', name: 'Ryan Garcia-Cardona', role: 'Technician', phone: '', email: 'garciacardonaryan@gmail.com' },
];

/** A short name for tight spaces: 'Joseph', 'Jesus Jr.', 'Ryan'. */
export function shortName(slug) {
  const person = team.find((m) => m.slug === slug);
  if (!person) return '';
  const first = person.name.split(' ')[0];
  return person.name.endsWith('Jr.') ? `${first} Jr.` : first;
}
