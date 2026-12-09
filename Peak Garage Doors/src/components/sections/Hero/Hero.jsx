import { business, phoneHref, smsHref } from '../../../data/business.js';
import { heroChecks } from '../../../data/content.js';
import { financing, financingShort, financingLine } from '../../../data/financing.js';
import './Hero.css';

export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="container hero-inner">
        <div className="hero-text">
          <p className="eyebrow light">FAMILY-OWNED SINCE {business.founded} · COLORADO SPRINGS · SE HABLA ESPAÑOL</p>
          <h1>{business.tagline}.</h1>
          <p className="lead">
            Family-owned garage door repair and installation for homes and businesses across the Pikes Peak
            region. Honest advice, clean work, and a crew that treats your home like ours.
          </p>
          <div className="btn-row">
            <a href="#estimate" className="btn btn-primary btn-lg">Get a Free Estimate</a>
            <a href={phoneHref} className="btn btn-outline btn-lg">Call {business.phone}</a>
          </div>
          {/* Shows only once financing is switched on (src/data/financing.js) */}
          {financing.available && (
            <p className="hero-financing">
              <span className="hero-financing-badge">{financingShort}</span>
              <span>{financingLine}</span>
            </p>
          )}
        </div>

        <aside className="hero-card">
          <h2>Door stuck? Spring snapped?</h2>
          <p>
            Call or text {business.owner} directly at <a href={phoneHref} className="hero-phone">{business.phone}</a>, day or
            night. You'll reach the owner, not a call center.
          </p>
          <div className="hero-card-actions">
            <a href={phoneHref} className="btn btn-primary">Call Now</a>
            <a href={smsHref} className="btn btn-outline">Send a Text</a>
          </div>
          <ul className="checks">
            {heroChecks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
