// Builds a vCard (.vcf): the standard contact file phones open with "Add to Contacts".
// iPhone and Android both read vCard 3.0.
import { business } from "../../src/data/business.js";
import { contactPhotoJpeg } from "./contactPhoto.js";

// vCard text must escape \ , ; and new lines
const esc = (s) =>
  String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");

const e164 = (phone) => `+1${phone.replace(/\D/g, "").slice(-10)}`;

// The standard says lines longer than 75 characters are split, and each extra
// piece starts with a space. Long lines like the photo depend on this.
function fold(line) {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  for (let i = 75; i < line.length; i += 74) parts.push(" " + line.slice(i, i + 74));
  return parts.join("\r\n");
}

/**
 * Returns the vCard text for a card from src/data/cards.js.
 * siteUrl is the site's address (for example https://peakgaragedoors.com),
 * taken from the request so it is always the address the visitor used.
 */
export function buildVCard(card, siteUrl) {
  const cityMatch = business.city.match(/^(.+),\s*([A-Z]{2})\s+(\d{5})$/);
  const [, city = "", state = "", zip = ""] = cityMatch || [];
  const cardUrl = `${siteUrl}/card${card.slug ? `/${card.slug}` : ""}`;

  const lines = ["BEGIN:VCARD", "VERSION:3.0"];

  if (card.isCompany) {
    lines.push(`N:;;;;`, `FN:${esc(business.name)}`, `ORG:${esc(business.name)}`);
    lines.push("X-ABShowAs:COMPANY"); // iPhone: show it as a business, not a person
    lines.push(`TEL;TYPE=WORK,VOICE:${e164(business.phone)}`);
  } else {
    lines.push(
      `N:${esc(card.last)};${esc(card.first)};;;${esc(card.suffix)}`,
      `FN:${esc(card.name)}`,
      `ORG:${esc(business.name)}`,
      `TITLE:${esc(card.title)}`,
    );
    if (!card.usesOfficeLine && card.phone !== business.phone) {
      lines.push(`TEL;TYPE=CELL,VOICE:${e164(card.phone)}`);
    }
    lines.push(`TEL;TYPE=WORK,VOICE:${e164(business.phone)}`);
  }

  // A person's own email first (phones use the first one by default), then the office's
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET,WORK,PREF:${esc(card.email)}`);
  lines.push(
    `EMAIL;TYPE=INTERNET,WORK:${esc(business.email)}`,
    `URL:${esc(siteUrl)}`,
    `ADR;TYPE=WORK:;;${esc(business.address)};${esc(city)};${esc(state)};${esc(zip)};USA`,
    `NOTE:${esc(
      `Garage door repair and installation, residential and commercial. ` +
        `${business.hours}. ${business.emergencyNote} Se habla español. ` +
        `Military discount available. Card: ${cardUrl}`,
    )}`,
    `PHOTO;ENCODING=b;TYPE=JPEG:${contactPhotoJpeg}`,
    "END:VCARD",
  );

  return lines.map(fold).join("\r\n") + "\r\n";
}
