import { business } from '../../../data/business.js';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <img src="/logo-white.png" alt="Peak Garage Doors" className="footer-logo" />
        <span>{business.address ? `${business.address} · ` : ''}{business.city}</span>
        <span>Hours: {business.hours}</span>
        <span>© {new Date().getFullYear()} {business.name}. {business.tagline}.</span>
      </div>
    </footer>
  );
}
