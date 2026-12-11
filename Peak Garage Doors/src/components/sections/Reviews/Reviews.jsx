import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { reviewPath } from '../../../data/business.js';
import { reviews as copiedReviews } from '../../../data/reviews.js';
import { getReviews } from '../../../services/reviews.js';
import './Reviews.css';

// Home page: customer reviews plus a "Leave a review" button.
//   - Reviews left on our own site (/review) once an admin approves them
//   - Reviews copied word for word from Google/BBB into src/data/reviews.js
// No review markup (schema) on purpose: Google doesn't allow a business to mark up
// reviews of itself on its own site, so the stars here are just for people.
export default function Reviews() {
  const [siteReviews, setSiteReviews] = useState([]);

  // Loads after the page shows, so reviews never slow down the home page
  useEffect(() => {
    let current = true;
    getReviews().then((list) => current && setSiteReviews(list));
    return () => {
      current = false;
    };
  }, []);

  const all = [
    ...siteReviews.map((r) => ({ key: `site-${r.id}`, name: r.name, town: r.town, stars: r.stars, text: r.text })),
    ...copiedReviews.map((r) => ({ key: `${r.name}-${r.date}`, ...r })),
  ];

  return (
    <section className="section" id="reviews">
      <div className="container">
        <p className="eyebrow">REVIEWS</p>
        <h2 className="section-title">{all.length > 0 ? 'What our customers say' : 'Worked with us?'}</h2>

        {all.length > 0 && (
          <div className="reviews-grid">
            {all.map((r) => (
              <figure key={r.key} className="review-card">
                <div className="review-stars" aria-label={`${r.stars} out of 5 stars`}>
                  {'★'.repeat(r.stars)}
                  <span className="review-stars-empty">{'★'.repeat(5 - r.stars)}</span>
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>
                  {r.name}
                  {r.source && <span> · {r.source}</span>}
                  {r.town && <span className="review-town">{r.town}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        <div className="reviews-cta">
          <p>Had us out for a job? A quick review helps other Colorado Springs families find us.</p>
          <Link to={reviewPath} className="btn btn-primary">
            Leave a review
          </Link>
        </div>
      </div>
    </section>
  );
}
