import { useEffect } from 'react';
import { Link } from 'react-router';

// Shown for any address that isn't a real page
export default function NotFoundPage() {
  // The host sends the app for every address, so tell search engines not to
  // list wrong addresses as real pages ("noindex"). Removed when you leave.
  useEffect(() => {
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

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
