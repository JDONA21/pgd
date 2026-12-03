// POST /api/estimate
// Receives an estimate request from the website form, saves it to the
// database (when one is connected) and emails it to the business.
//
// Runs on Cloudflare Pages Functions. Settings come from `env`:
//   RESEND_API_KEY  secret: Resend API key (set in Cloudflare, never in code)
//   NOTIFY_EMAIL    who receives requests; separate several with commas
//                   (extra addresses need a verified domain in Resend)
//   FROM_EMAIL      optional sender; defaults to Resend's test sender
//   DB              optional D1 database binding

import { serviceOptions } from '../../src/data/services.js';

const LIMITS = { name: 100, phone: 30, email: 254, service: 50, message: 2000 };
const DEFAULT_FROM = 'Peak Garage Doors Website <onboarding@resend.dev>';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  // Honeypot: a hidden field real visitors never see. Bots fill it in.
  // Pretend it worked so the bot moves on, but don't save or send anything.
  if (body?.company) return json({ ok: true });

  const estimate = clean(body);
  const error = validate(estimate);
  if (error) return json({ ok: false, error }, 400);

  const createdAt = new Date().toISOString();

  // 1. Save the request so no lead is ever lost, even if email fails.
  let id = null;
  if (env.DB) {
    try {
      const result = await env.DB.prepare(
        'INSERT INTO estimates (name, phone, email, service, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(estimate.name, estimate.phone, estimate.email, estimate.service, estimate.message, createdAt)
        .run();
      id = result.meta?.last_row_id ?? null;
    } catch (err) {
      console.error('Could not save estimate:', err);
    }
  }

  // 2. Email it to the business.
  const emailed = await sendEmail(env, estimate, createdAt);

  if (emailed && id !== null) {
    await env.DB.prepare('UPDATE estimates SET emailed = 1 WHERE id = ?').bind(id).run().catch(() => {});
  }

  if (!emailed) {
    // Tell the visitor so they call instead of waiting for a reply that may never come.
    return json({ ok: false, error: 'We could not send your request right now.' }, 502);
  }

  return json({ ok: true });
}

// Trim every field and cap its length.
function clean(body) {
  const field = (key) => String(body?.[key] ?? '').trim().slice(0, LIMITS[key]);
  return {
    name: field('name'),
    phone: field('phone'),
    email: field('email'),
    service: field('service'),
    message: field('message'),
  };
}

// Returns an error message, or null when everything is valid.
function validate({ name, phone, email, service }) {
  if (!name) return 'Please enter your name.';
  if (phone.replace(/\D/g, '').length < 10) return 'Please enter a phone number with area code.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email or leave it blank.';
  if (!serviceOptions.includes(service)) return 'Please choose a service.';
  return null;
}

async function sendEmail(env, e, createdAt) {
  const recipients = String(env.NOTIFY_EMAIL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!env.RESEND_API_KEY || recipients.length === 0) {
    console.error('Email is not configured: set RESEND_API_KEY and NOTIFY_EMAIL.');
    return false;
  }

  const when = new Date(createdAt).toLocaleString('en-US', { timeZone: 'America/Denver' });
  const lines = [
    `Name:    ${e.name}`,
    `Phone:   ${e.phone}`,
    `Email:   ${e.email || '(not given)'}`,
    `Service: ${e.service}`,
    '',
    'Message:',
    e.message || '(none)',
    '',
    `Received ${when} (Mountain Time) from the website.`,
  ];

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL || DEFAULT_FROM,
        to: recipients,
        // Hitting "Reply" answers the customer directly when they gave an email.
        ...(e.email ? { reply_to: e.email } : {}),
        subject: `New estimate request: ${e.service} (${e.name})`,
        text: lines.join('\n'),
        html: toHtml(e, when),
      }),
    });
    if (!res.ok) {
      console.error('Resend error', res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error('Could not reach Resend:', err);
    return false;
  }
}

function toHtml(e, when) {
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tel = `tel:+1${e.phone.replace(/\D/g, '').slice(-10)}`;
  const row = (label, value) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#4A5568;vertical-align:top">${label}</td><td style="padding:6px 0">${value}</td></tr>`;
  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F1B2D">
  <h2 style="margin:0 0 12px">New estimate request</h2>
  <table style="border-collapse:collapse">
    ${row('Name', `<strong>${esc(e.name)}</strong>`)}
    ${row('Phone', `<a href="${tel}">${esc(e.phone)}</a>`)}
    ${row('Email', e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : '(not given)')}
    ${row('Service', esc(e.service))}
    ${row('Message', esc(e.message || '(none)').replace(/\n/g, '<br>'))}
  </table>
  <p style="color:#4A5568;font-size:13px;margin-top:16px">Received ${esc(when)} (Mountain Time) from the website.</p>
</div>`;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
