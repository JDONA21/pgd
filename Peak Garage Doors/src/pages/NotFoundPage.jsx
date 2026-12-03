import { Link } from 'react-router';

// Shown for any address that isn't a real page
export default function NotFoundPage() {
  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">PAGE NOT FOUND</p>
        <h1 className="section-title">We couldn&rsquo;t find that page</h1>
        <Link to="/" className="btn btn-primary">Back to Home</Link>
      </div>
    </section>
  );
}
