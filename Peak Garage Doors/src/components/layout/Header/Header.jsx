import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { business, phoneHref, smsHref } from '../../../data/business.js';
import './Header.css';

// "/#services" means: go to the home page, then scroll to the services section.
// That way the links also work from the Our Work page.
const links = [
  { to: '/#services', label: 'Services & Repair' },
  { to: '/our-work', label: 'Our Work', page: true },
  { to: '/#why', label: 'About' },
  { to: '/#area', label: 'Service Area' },
  { to: '/#estimate', label: 'Contact' },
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
        <Link to="/" className="logo" onClick={close} aria-label={`${business.name} home`}>
          <img src="/logo-dark.webp" alt="Peak Garage Doors" className="header-logo" width="198" height="84" fetchPriority="high" />
        </Link>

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
            {links.map((l) =>
              l.page ? (
                // NavLink adds the "active" class while you're on that page
                <NavLink key={l.to} to={l.to} onClick={close}>
                  {l.label}
                </NavLink>
              ) : (
                <Link key={l.to} to={l.to} onClick={close}>
                  {l.label}
                </Link>
              ),
            )}
          </div>
          <div className="nav-actions">
            <a href={phoneHref} className="btn btn-ghost" onClick={close}>Schedule Repair</a>
            <Link to="/#estimate" className="btn btn-ghost" onClick={close}>Get a Quote</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
