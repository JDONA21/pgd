// Business details: name, contact info, hours and location.
// Change the phone number, email or hours here and it updates across the whole site.
import { toTel, toSms } from "../utils/phone.js";

export const business = {
  name: "Peak Garage Doors",
  siteUrl: "https://peakgaragedoorsco.com", // the live site (used in printed QR codes and customer emails)
  phone: "719-377-0734",
  email: "office@peakgaragedoorsco.com", // forwards to the whole team (workers/office-email)
  owner: "Jesus Cardona",
  ownerTitle: "Owner / Operator",
  tagline: "Quality service you can rely on",
  address: "", // street address (optional). Leave '' to show only city + zip.
  city: "Colorado Springs, CO 80916",
  founded: 2015,
  hours: "Mon–Fri, 8am–5pm",
  emergencyNote: "24/7 emergency service. Call or text anytime.",
  responseTime: "in a timely manner",
  // Outside review site, offered after someone leaves a review on our own form (/review):
  // "Mind posting it on BBB too?". BBB for now. Once the Google Business Profile is verified:
  // Google Business Profile -> "Ask for reviews" -> copy the link (starts with https://g.page/r/),
  // paste it here and change reviewSite to "Google". Leave '' to skip that step.
  reviewUrl: "https://www.bbb.org/us/co/colorado-springs/profile/garage-doors/peak-garage-doors-0785-1000034137/leave-a-review",
  reviewSite: "BBB", // change to "Google" when reviewUrl is switched to the g.page link
};

// Ready-made call and text links for the main business number
export const phoneHref = toTel(business.phone);
export const smsHref = toSms(business.phone);

// Our review form. Print this one on QR codes.
export const reviewPath = "/review";
