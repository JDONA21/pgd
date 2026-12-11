import { business, reviewPath } from '../../../data/business.js';
import { reviews } from '../../../data/reviews.js';
import './Reviews.css';

// Home page: real customer reviews plus a "Leave a review" button.
// No review markup (schema) on purpose: Google doesn't allow a business to mark up
// reviews of itself on its own site, so the stars here are just for people.
export default function Reviews() {
  // Nothing to show yet: no reviews and no review link
  if (reviews.length === 0 && !business.reviewUrl) return null;

  return (
    <section className="section" id="reviews">
      <div className="container">
        <p className="eyebrow">REVIEWS</p>
        <h2 className="section-title">{reviews.length > 0 ? 'What our customers say' : 'Worked with us?'}</h2>

        {reviews.length > 0 && (
          <div className="reviews-grid">
            {reviews.map((r) => (
              <figure key={`${r.name}-${r.date}`} className="review-card">
                <div className="review-stars" aria-label={`${r.stars} out of 5 stars`}>
                  {'★'.repeat(r.stars)}
                  <span className="review-stars-empty">{'★'.repeat(5 - r.stars)}</span>
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>
                  {r.name}
                  {r.source && <span> · {r.source}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {business.reviewUrl && (
          <div className="reviews-cta">
            <p>Had us out for a job? A quick {business.reviewSite} review helps other Colorado Springs families find us.</p>
            {/* Goes through /review, which forwards to Google (same link the printed QR uses) */}
            <a href={reviewPath} className="btn btn-primary" target="_blank" rel="noopener">
              Leave a review
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
