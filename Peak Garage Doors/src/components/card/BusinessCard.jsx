import { useState } from 'react';
import { Link } from 'react-router';
import { business } from '../../data/business.js';
import { teamCards } from '../../data/cards.js';
import { toTel, toSms } from '../../utils/phone.js';
import QrCode from './QrCode.jsx';
import './BusinessCard.css';

const Icon = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const icons = {
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  text: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z',
  save: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4',
  share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
};

/** The digital business card: the company's, or one team member's. */
export default function BusinessCard({ card }) {
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);

  // The QR and Share use the address the page is on, so they switch to the
  // real domain automatically once the site moves there.
  const cardUrl = `${window.location.origin}/card${card.slug ? `/${card.slug}` : ''}`;
  const vcardUrl = `/api/vcard${card.slug ? `/${card.slug}` : ''}`;
  const whose = card.isCompany ? 'our' : `${card.first}’s`;

  const share = async () => {
    const data = { title: card.name, text: `${card.name}, ${business.name}`, url: cardUrl };
    try {
      if (navigator.share) {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(cardUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // The person closed the share sheet: nothing to do
    }
  };

  return (
    <div className="bcard-page">
      <article className="bcard">
        <header className="bcard-top">
          <img src="/logo-white.webp" alt={business.name} className="bcard-logo" width="198" height="84" />
          {card.isCompany ? (
            <p className="bcard-tagline">{business.tagline}</p>
          ) : (
            <>
              <h1 className="bcard-name">{card.name}</h1>
              <p className="bcard-title">{card.title}</p>
              {card.note && <p className="bcard-note">{card.note}</p>}
            </>
          )}
        </header>

        <div className="bcard-body">
          {card.isCompany && <h1 className="bcard-sr-only">{business.name}</h1>}

          <a href={vcardUrl} className="bcard-save">
            <Icon d={icons.save} /> Save to Contacts
          </a>

          <div className="bcard-actions">
            <a href={toTel(card.phone)} className="bcard-action">
              <Icon d={icons.phone} />
              <span>Call</span>
            </a>
            {card.canText && (
              <a href={toSms(card.phone)} className="bcard-action">
                <Icon d={icons.text} />
                <span>Text</span>
              </a>
            )}
            <button type="button" className="bcard-action" onClick={() => setShowQr(true)}>
              <Icon d={icons.qr} />
              <span>Show QR</span>
            </button>
            <button type="button" className="bcard-action" onClick={share}>
              <Icon d={icons.share} />
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>

          <ul className="bcard-info">
            <li>
              <span>{card.usesOfficeLine ? 'Office' : card.isCompany ? 'Phone' : 'Direct'}</span>
              <a href={toTel(card.phone)}>{card.phone}</a>
            </li>
            {!card.isCompany && card.phone !== business.phone && (
              <li>
                <span>Office</span>
                <a href={toTel(business.phone)}>{business.phone}</a>
              </li>
            )}
            {card.email && (
              <li>
                <span>Email</span>
                <a href={`mailto:${card.email}`}>
                  {card.email.split('@')[0]}@<wbr />
                  {card.email.split('@')[1]}
                </a>
              </li>
            )}
            <li>
              <span>{card.email ? 'Office' : 'Email'}</span>
              {/* <wbr> lets a long email wrap after the @ instead of mid-word */}
              <a href={`mailto:${business.email}`}>
                {business.email.split('@')[0]}@<wbr />
                {business.email.split('@')[1]}
              </a>
            </li>
            <li>
              <span>Hours</span>
              {business.hours}
            </li>
            <li>
              <span>24/7</span>
              Emergency service, call or text anytime
            </li>
            <li>
              <span>Area</span>
              {business.city} and the Pikes Peak region
            </li>
          </ul>

          <p className="bcard-badges">
            <span lang="es">Se habla español</span>
            <span>Military discount</span>
            <span>Since {business.founded}</span>
          </p>

          <div className="bcard-links">
            <Link to="/#estimate" className="btn btn-primary">Get a Free Estimate</Link>
            <Link to="/our-work" className="btn bcard-btn-outline">See Our Work</Link>
          </div>

          {card.isCompany && teamCards.length > 0 && (
            <nav className="bcard-team" aria-label="Team cards">
              <h2>Our team</h2>
              <ul>
                {teamCards.map((m) => (
                  <li key={m.slug}>
                    <Link to={`/card/${m.slug}`}>
                      <strong>{m.name}</strong>
                      <span>{m.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <p className="bcard-site">
            <Link to="/">Visit our website</Link>
          </p>
        </div>
      </article>

      {showQr && (
        <div className="bcard-qr-screen" role="dialog" aria-modal="true" aria-label="QR code" onClick={() => setShowQr(false)}>
          <div className="bcard-qr-box">
            <QrCode value={cardUrl} size={280} label={`QR code for ${card.name}'s card`} />
            <p className="bcard-qr-name">{card.name}</p>
            <p className="bcard-qr-hint">Scan with your phone camera to save {whose} contact</p>
            <button type="button" className="btn btn-primary" onClick={() => setShowQr(false)} autoFocus>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
