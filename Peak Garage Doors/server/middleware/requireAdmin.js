/**
 * Lets a request through only if it comes from one of the admins.
 * Like requireAdmin in the capstone, but the login is done by Cloudflare Access:
 *
 * 1. Cloudflare Access stops anyone who isn't signed in before they reach this code.
 * 2. For signed-in people, Access sends a signed token (a JWT) in the
 *    Cf-Access-Jwt-Assertion header. We check its signature with Cloudflare's
 *    public keys, so it can't be faked.
 * 3. We also check the email inside it against ADMIN_EMAILS. So even if the
 *    Access rule were set up wrong, the data stays locked.
 *
 * Settings (Cloudflare secrets, or .dev.vars locally):
 *   ACCESS_TEAM_DOMAIN  your team name, e.g. "peakgaragedoors" (or the full
 *                       https://peakgaragedoors.cloudflareaccess.com)
 *   ACCESS_AUD          the Access application's Audience (AUD) tag
 *   ADMIN_EMAILS        who may use the admin page, separated by commas
 *   ADMIN_DEV_EMAIL     LOCAL TESTING ONLY: pretend to be signed in as this email.
 *                       Works only on localhost. Never set it in Cloudflare.
 */
import { createRemoteJWKSet, jwtVerify } from "jose";

const emailList = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

function teamUrl(domain) {
  const d = String(domain || "").trim().replace(/\/+$/, "");
  if (!d) return "";
  if (d.startsWith("https://")) return d;
  return d.includes(".") ? `https://${d}` : `https://${d}.cloudflareaccess.com`;
}

// Cloudflare's public keys, fetched once and reused (they change every few weeks;
// jose fetches the new ones automatically when needed).
const keySets = new Map();
function keysFor(team) {
  if (!keySets.has(team)) {
    keySets.set(team, createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`)));
  }
  return keySets.get(team);
}

async function emailFromAccess(c) {
  const token = c.req.header("Cf-Access-Jwt-Assertion");
  const team = teamUrl(c.env.ACCESS_TEAM_DOMAIN);
  const audiences = emailList(c.env.ACCESS_AUD);
  if (!token || !team || audiences.length === 0) return null;

  try {
    const { payload } = await jwtVerify(token, keysFor(team), {
      issuer: team,
      audience: audiences,
    });
    return typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  } catch (err) {
    console.error("Access token rejected:", err.message);
    return null;
  }
}

export default async function requireAdmin(c, next) {
  const { hostname } = new URL(c.req.url);
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";

  const email =
    isLocal && c.env.ADMIN_DEV_EMAIL
      ? c.env.ADMIN_DEV_EMAIL.trim().toLowerCase()
      : await emailFromAccess(c);

  if (!email) {
    return c.json({ ok: false, error: "Please sign in." }, 401);
  }
  if (!emailList(c.env.ADMIN_EMAILS).includes(email)) {
    console.warn("Admin access refused for", email);
    return c.json({ ok: false, error: "This account does not have access." }, 403);
  }

  // Express: req.user = …    Hono: c.set(…), read later with c.get(…)
  c.set("adminEmail", email);
  await next();
}
