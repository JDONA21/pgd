import { useEffect } from 'react';
import { business } from '../data/business.js';
import ReviewForm from '../components/sections/Reviews/ReviewForm.jsx';
import '../components/sections/Estimate/Estimate.css';
import '../components/sections/Reviews/Reviews.css';

// /review: the form customers use to leave a review on our own site.
// Printed QR codes, the footer link and review texts/emails all point here.
// Reviews show on the home page once an admin approves them (/admin/reviews).
// After sending, customers can also post the same words on business.reviewUrl (BBB now, Google later).
export default function ReviewPage() {
  useEffect(() => {
    // Keep this short address out of search results
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    const homeTitle = document.title;
    document.title = `Leave a review | ${business.name}`;
    return () => {
      tag.remove();
      document.title = homeTitle;
    };
  }, []);

  return (
    <section className="section">
      <div className="container review-page">
        <p className="eyebrow">REVIEWS</p>
        <h1 className="section-title">How did we do?</h1>
        <p className="body-lg">
          Thanks for choosing {business.name}! A few words about your job helps other families find us.
        </p>
        <div className="form-box">
          <ReviewForm />
        </div>
      </div>
    </section>
  );
}
