// The "please leave us a review" wording, shared by the admin Text button (browser)
// and the review email (server), so both say the same thing.
import { business, reviewPath } from '../data/business.js';

/** "Maria Gonzalez" -> "Maria". Empty name -> "there" ("Hi there"). */
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'there';

export const reviewLink = `${business.siteUrl}${reviewPath}`;

export function reviewMessage(customerName) {
  return (
    `Hi ${firstName(customerName)}, thanks for choosing ${business.name}! ` +
    `If you have a minute, a quick ${business.reviewSite} review would mean a lot to our family business: ${reviewLink}`
  );
}
