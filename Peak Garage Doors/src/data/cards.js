// Digital business cards: the company card (/card) and one per team member (/card/joseph).
// Used by the card page AND by the backend that builds the "Save to Contacts" file,
// so a change to business.js or team.js updates both.
import { business } from './business.js';
import { team } from './team.js';

/** Splits "Jesus Cardona Jr." into first "Jesus", last "Cardona", suffix "Jr.". */
function splitName(fullName) {
  const words = fullName.trim().split(/\s+/);
  const suffix = /^(jr|sr|ii|iii)\.?$/i.test(words.at(-1)) ? words.pop() : '';
  const last = words.length > 1 ? words.pop() : '';
  return { first: words.join(' '), last, suffix };
}

/** The company card. */
export const companyCard = {
  slug: '',
  isCompany: true,
  name: business.name,
  title: business.tagline,
  phone: business.phone,
  canText: true,
};

/**
 * Returns the card for a team member's slug, or the company card when slug is empty.
 * Returns null when no one has that slug.
 */
export function getCard(slug = '') {
  if (!slug) return companyCard;
  const person = team.find((m) => m.slug === slug);
  if (!person) return null;

  // No personal number (or none listed) → use the main office line, which takes texts.
  const phone = person.phone || business.phone;
  return {
    slug: person.slug,
    isCompany: false,
    name: person.name,
    ...splitName(person.name),
    title: person.role,
    note: person.note || '',
    phone,
    email: person.email || '',
    canText: Boolean(person.text) || phone === business.phone,
    usesOfficeLine: !person.phone,
  };
}

/** Team members who have a card, for the list on the company card. */
export const teamCards = team.filter((m) => m.slug).map((m) => getCard(m.slug));
