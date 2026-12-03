import { serviceOptions } from "../../src/data/services.js";

// Photos are shrunk to JPEG in the browser before they are sent, so each one
// should be well under these limits. Sizes are of the base64 text.
export const MAX_PHOTOS = 5;
const MAX_PHOTO_CHARS = 800_000; // about 600 KB per photo
const MAX_TOTAL_PHOTO_CHARS = 3_000_000; // about 2.2 MB for all photos (keeps the request fast)

const LIMITS = { name: 100, phone: 30, email: 254, service: 50, message: 2000 };

/** Trims every field and caps its length. */
export function cleanEstimate(body) {
  const field = (key) =>
    String(body?.[key] ?? "")
      .trim()
      .slice(0, LIMITS[key]);
  return {
    name: field("name"),
    phone: field("phone"),
    email: field("email"),
    service: field("service"),
    message: field("message"),
  };
}

/** Returns an error message, or null when everything is valid. */
export function validateEstimate({ name, phone, email, service }) {
  if (!name) return "Please enter your name.";
  if (phone.replace(/\D/g, "").length < 10)
    return "Please enter a phone number with area code.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Please enter a valid email or leave it blank.";
  if (!serviceOptions.includes(service)) return "Please choose a service.";
  return null;
}

/**
 * Checks the optional photos sent with an estimate.
 * Returns { photos, error }: photos is a clean list, error is a message or null.
 */
export function validatePhotos(photos) {
  if (photos === undefined || photos === null)
    return { photos: [], error: null };
  if (!Array.isArray(photos))
    return { photos: [], error: "Photos were not sent correctly." };
  if (photos.length > MAX_PHOTOS) {
    return {
      photos: [],
      error: `Please attach no more than ${MAX_PHOTOS} photos.`,
    };
  }

  let total = 0;
  for (const photo of photos) {
    const content = photo?.content;
    // Every photo is converted to JPEG in the browser, and a JPEG in base64
    // always starts with "/9j/". Checking the start is cheap and blocks other files.
    if (typeof content !== "string" || !content.startsWith("/9j/")) {
      return {
        photos: [],
        error:
          "One of the photos could not be read. Please try a different one.",
      };
    }
    if (content.length > MAX_PHOTO_CHARS) {
      return {
        photos: [],
        error: "One of the photos is too large. Please try a different one.",
      };
    }
    total += content.length;
  }
  if (total > MAX_TOTAL_PHOTO_CHARS) {
    return {
      photos: [],
      error:
        "The photos are too large together. Please remove one and try again.",
    };
  }

  // We name the files ourselves, never trusting names from the browser.
  return {
    photos: photos.map((photo, i) => ({
      filename: `photo-${i + 1}.jpg`,
      content: photo.content,
    })),
    error: null,
  };
}
