// Reviews copied from Google or BBB, shown on the home page next to the reviews
// customers leave on our own form (those live in the database: approve them in /admin/reviews).
// Real reviews only: copy them word for word from Google (or BBB) with the customer's
// first name and last initial. Never write or edit a review yourself.
//
// Format:
//   { name: 'Maria G.', stars: 5, text: 'Fixed our spring the same day...', source: 'Google', date: '2026-12' }
//
export const reviews = [];
