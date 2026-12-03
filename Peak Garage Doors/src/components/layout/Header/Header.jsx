import { useState } from 'react';
import { business, phoneHref, smsHref } from '../../../data/business.js';
import './Header.css';

const links = [
  { href: '#services', label: 'Services & Repair' },
  { href: '#why', label: 'About' },
  { href: '#area', label: 'Service Area' },
  { href: '#estimate', label: 'Contact' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="top-strip">
        <div className="container top-strip-inner">
          <span className="top-strip-note">24/7 Emergency Service</span>
          <span>
            <a href={phoneHref}>Call</a> or <a href={smsHref}>text</a>{' '}
            <a href={phoneHref} className="top-strip-phone">{business.phone}</a>
          </span>
          <span className="top-strip-divider" aria-hidden="true">|</span>
          <span lang="es">
            Se habla español: <a href={phoneHref}>llame</a> o <a href={smsHref}>envíe un texto</a>
            <span className="top-strip-es-phone">
              {' '}al <a href={phoneHref} className="top-strip-phone">{business.phone}</a>
            </span>
          </span>
        </div>
      </div>
      <div className="container header-inner">
        <a href="#top" className="logo" onClick={close} aria-label={`${business.name} home`}>
          <img src="/logo-dark.webp" alt="Peak Garage Doors" className="header-logo" width="198" height="84" fetchPriority="high" />
        </a>

        <button
          className="menu-toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>

        <nav className={`main-nav${open ? ' open' : ''}`} aria-label="Main">
          <div className="nav-links">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={close}>
                {l.label}
              </a>
            ))}
          </div>
          <div className="nav-actions">
            <a href={phoneHref} className="btn btn-ghost" onClick={close}>Schedule Repair</a>
            <a href="#estimate" className="btn btn-ghost" onClick={close}>Get a Quote</a>
          </div>
        </nav>
      </div>
    </header>
  );
}
