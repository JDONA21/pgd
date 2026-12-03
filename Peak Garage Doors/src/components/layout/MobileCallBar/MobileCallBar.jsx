import { Link } from 'react-router';
import { phoneHref, smsHref } from '../../../data/business.js';
import './MobileCallBar.css';

// Sticky bar pinned to the bottom of the screen on phones only (hidden on desktop via CSS).
export default function MobileCallBar() {
  return (
    <div className="mobile-bar" role="region" aria-label="Quick contact">
      <a href={phoneHref} className="mobile-bar-call">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
        </svg>
        Call
      </a>
      <a href={smsHref} className="mobile-bar-text">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />
        </svg>
        Text
      </a>
      <Link to="/#estimate" className="mobile-bar-quote">Free Estimate</Link>
    </div>
  );
}
