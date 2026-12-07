import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { doorDesigners } from '../../../data/doorDesigners.js';
import { markDesigning } from '../../../utils/designReturn.js';
import './DesignYourDoor.css';

const steps = [
  'Pick a brand below. The designer opens in a new tab.',
  'Upload a photo of the front of your house and try door styles on it.',
  'Take a screenshot of the one you like.',
  'Add the screenshot as a photo on your free estimate request.',
];

// "Design your door" section: links to each manufacturer's free door designer.
// Plain <a> tags (not <Link>) because these go to other websites.
// target="_blank" opens a new tab; rel="noreferrer" keeps that site from
// controlling our tab (same idea as any external link in an Express-rendered page).
export default function DesignYourDoor() {
  const { hash, key } = useLocation();
  const sectionRef = useRef(null);

  // The Our Work page loads lazily, so Layout's #hash scroll runs before this
  // section exists. Scroll here once it's on the page (for /our-work#design).
  useEffect(() => {
    if (hash === '#design') sectionRef.current?.scrollIntoView();
  }, [hash, key]);

  return (
    <section ref={sectionRef} id="design" className="section gray design" aria-labelledby="design-title">
      <div className="container">
        <p className="eyebrow">TRY BEFORE YOU BUY</p>
        <h2 id="design-title" className="section-title">See a new door on your house</h2>
        <p className="body-lg design-intro">
          Our door brands have free designers. Upload a photo of your home and try styles,
          windows and colors before you call us.
        </p>

        <ol className="design-steps">
          {steps.map((step, i) => (
            <li key={step}>
              <span className="design-step-num" aria-hidden="true">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <ul className="design-brands">
          {doorDesigners.map((d) => (
            <li key={d.brand} className="design-card">
              <h3>{d.brand}</h3>
              <p className="muted">{d.note}</p>
              <a
                href={d.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary design-btn"
                onClick={() => markDesigning(d.brand)}
              >
                Open {d.brand} designer
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="design-foot muted">
          Colors on screen are close, not exact.{' '}
          <Link to="/#estimate">Request a free estimate</Link>
        </p>
      </div>
    </section>
  );
}
