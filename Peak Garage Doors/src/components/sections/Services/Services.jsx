import { Link } from 'react-router';
import { services, fleetService } from '../../../data/services.js';
import { servicePath } from '../../../data/servicePages.js';
import './Services.css';

export default function Services() {
  return (
    <section id="services" className="section gray">
      <div className="container">
        <p className="eyebrow">OUR SERVICES</p>
        <h2 className="section-title">Residential &amp; commercial garage door service</h2>
        <div className="card-grid">
          {services.map((s) => (
            <article key={s.title} className="card">
              <div className="icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={s.icon} />
                </svg>
              </div>
              <h3>
                {/* The whole card is clickable (see .card-link in Services.css) */}
                <Link to={servicePath(s.slug)} className="card-link">{s.title}</Link>
              </h3>
              <p>{s.body}</p>
              <span className="card-more" aria-hidden="true">Learn more →</span>
            </article>
          ))}
        </div>

        <article className="fleet-card">
          <div className="fleet-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 5h12v11H2zM14 9h4l4 4v3h-8z" />
              <circle cx="6" cy="18" r="2" />
              <circle cx="18" cy="18" r="2" />
              <path d="M4 8h8M4 11h8" />
            </svg>
          </div>
          <div className="fleet-text">
            <p className="eyebrow light">TRUCKS TOO</p>
            <h3>{fleetService.title}</h3>
            <p>{fleetService.body}</p>
            <Link to={servicePath(fleetService.slug)} className="fleet-more">Learn about truck door repair →</Link>
          </div>
          <a href="#estimate" className="btn btn-primary fleet-btn">Get a Truck Door Quote</a>
        </article>
      </div>
    </section>
  );
}
