import { Link } from 'react-router';
import { business, reviewPath } from '../../data/business.js';
import QrCode from '../../components/card/QrCode.jsx';
import './ReviewQrPage.css';

// /admin/review-qr: a printable "Scan to leave a review" sign.
// Print it for the truck, leave-behind cards or the invoice clipboard.
// The QR points to /review on our site (not straight to Google), so a printed sign
// keeps working even if the Google link changes later.
export default function ReviewQrPage() {
  // Always the live site, even when this page is opened on localhost or a preview link
  const qrUrl = `${business.siteUrl}${reviewPath}`;

  return (
    <>
      <div className="no-print">
        <Link to="/admin/schedule" className="admin-back">← Schedule</Link>
        <div className="admin-title-row">
          <h1>Review QR</h1>
          <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!business.reviewUrl}>
            Print
          </button>
        </div>
        {!business.reviewUrl && (
          <p className="admin-error" role="alert">
            The Google review link isn&rsquo;t set yet. Add it as reviewUrl in src/data/business.js, then this sign works.
          </p>
        )}
      </div>

      <div className="review-sign">
        <img src="/logo-dark.webp" alt={business.name} className="review-sign-logo" />
        <h2>Happy with your door?</h2>
        <QrCode value={qrUrl} size={260} label="QR code to leave us a Google review" />
        <p className="review-sign-cta">Scan to leave us a Google review</p>
        <p className="review-sign-small">Thank you for choosing {business.name}! <span className="nowrap">{business.phone}</span></p>
      </div>
    </>
  );
}
