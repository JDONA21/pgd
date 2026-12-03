import { phoneHref, business } from '../../../data/siteData.js';
import './MilitaryDiscount.css';

export default function MilitaryDiscount() {
  return (
    <section className="military" aria-labelledby="military-title">
      <div className="container military-inner">
        <div className="military-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" />
          </svg>
        </div>
        <div className="military-text">
          <h2 id="military-title">We offer a military discount</h2>
          <p>We love to serve those who have served for us. Call to ask about it. Thank you for your service.</p>
        </div>
        <a href={phoneHref} className="btn btn-primary military-btn">Call {business.phone}</a>
      </div>
    </section>
  );
}
