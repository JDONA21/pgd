import { useState } from 'react';
import { Link } from 'react-router';
import { business, reviewPath } from '../../../data/business.js';
import QrCode from '../../card/QrCode.jsx';
import './Footer.css';

// Computers get a QR to scan with a phone; phones get a button (you can't scan your own screen).
const isWideScreen = () => window.matchMedia('(min-width: 900px)').matches;

export default function Footer() {
  const [wide] = useState(isWideScreen);
  const cardUrl = `${window.location.origin}/card`;

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <img src="/logo-white.webp" alt="Peak Garage Doors" className="footer-logo" width="151" height="64" loading="lazy" decoding="async" />
        <span>{business.address ? `${business.address} · ` : ''}{business.city}</span>
        <span>Hours: {business.hours}</span>
        {wide ? (
          <Link to="/card" className="footer-card">
            <QrCode value={cardUrl} size={72} label="QR code for our contact card" />
            <span>
              <strong>Scan to save our contact</strong>
              Open our contact card
            </span>
          </Link>
        ) : (
          <Link to="/card" className="footer-card-btn">Save our contact card</Link>
        )}
        {business.reviewUrl && (
          <a href={reviewPath} className="footer-card-btn" target="_blank" rel="noopener">Leave us a review</a>
        )}
        <span>© {new Date().getFullYear()} {business.name}. {business.tagline}.</span>
      </div>
    </footer>
  );
}
