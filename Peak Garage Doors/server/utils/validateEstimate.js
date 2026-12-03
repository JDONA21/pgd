import { serviceOptions } from "../../src/data/services.js";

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
