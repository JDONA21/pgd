// Checks a review sent from the /review form, like validateEstimate.js.

const LIMITS = { name: 60, town: 40, email: 254, text: 1500 };

/** Trims every field, caps its length and turns stars into a number. */
export function cleanReview(body) {
  const field = (key) =>
    String(body?.[key] ?? "")
      .trim()
      .slice(0, LIMITS[key]);
  return {
    name: field("name"),
    town: field("town"),
    email: field("email"),
    text: field("text"),
    stars: Number(body?.stars),
  };
}

/** Returns an error message, or null when everything is valid. */
export function validateReview({ name, email, text, stars }) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return "Please pick 1 to 5 stars.";
  if (!name) return "Please enter your name.";
  if (text.length < 10) return "Please write a few words about the job.";
  if (/https?:\/\/|www\./i.test(text)) return "Please leave links out of your review.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Please enter a valid email or leave it blank.";
  return null;
}

/** "Maria Gonzalez" -> "Maria G." so a customer's full name is never shown on the site. */
export function shortName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
