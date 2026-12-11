import { useEffect } from 'react';
import { Link } from 'react-router';
import { business } from '../data/business.js';

// /review: forwards to the Google review page.
// Printed QR codes, the footer link and review texts/emails all point here, so if the
// Google link ever changes you update business.reviewUrl once and everything still works.
// (Express version: app.get('/review', (req, res) => res.redirect(302, REVIEW_URL)))
export default function ReviewPage() {
  useEffect(() => {
    // Keep this short address out of search results
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    document.title = `Leave a review | ${business.name}`;

    // replace() so the Back button doesn't bounce them here again
    if (business.reviewUrl) window.location.replace(business.reviewUrl);
    return () => tag.remove();
  }, []);

  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">REVIEWS</p>
        {business.reviewUrl ? (
          <>
            <h1 className="section-title">Taking you to {business.reviewSite}…</h1>
            <a href={business.reviewUrl} className="btn btn-primary">Open the review page</a>
          </>
        ) : (
          <>
            <h1 className="section-title">Reviews are coming soon</h1>
            <p>Thanks for thinking of us! Our review page isn&rsquo;t ready yet.</p>
            <Link to="/" className="btn btn-primary">Back to Home</Link>
          </>
        )}
      </div>
    </section>
  );
}
