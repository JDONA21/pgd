import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { business } from '../../data/business.js';
import { getReviewInfo, requestReview } from '../../services/admin.js';
import { toSmsWithBody } from '../../utils/phone.js';
import { reviewMessage } from '../../utils/reviewMessage.js';
import { formatTime } from '../../utils/dates.js';

// Job page, once a job is Done: "Ask for a review" by text or email.
//   Text:  opens Messages on YOUR phone with the note already typed (free, no text service needed)
//   Email: the server sends it through Resend to the email on the linked quote
export default function ReviewRequest({ job }) {
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    getReviewInfo(job.id)
      .then((data) => current && setInfo(data))
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [job.id]);

  if (!business.reviewUrl) {
    return (
      <section className="admin-card">
        <h2 className="admin-section-title">Ask for a review</h2>
        <p className="admin-small">Add the Google review link (reviewUrl in src/data/business.js) to turn this on.</p>
      </section>
    );
  }

  const ask = async (via) => {
    setBusy(true);
    setError('');
    try {
      const { job: saved } = await requestReview(job.id, via);
      setInfo((i) => ({ ...i, requested_at: saved.review_requested_at, requested_via: via }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-card">
      <h2 className="admin-section-title">Ask for a review</h2>
      {info?.requested_at && (
        <p className="admin-small">
          ✓ Asked by {info.requested_via} on {formatTime(info.requested_at)}. You can send it again if needed.
        </p>
      )}
      <div className="admin-actions">
        {job.customer_phone && (
          // A real link so the phone opens Messages; the click also records that we asked
          <a
            href={toSmsWithBody(job.customer_phone, reviewMessage(job.customer_name))}
            className="admin-button-light"
            onClick={() => ask('text')}
          >
            Text a review link
          </a>
        )}
        {info?.email ? (
          <button type="button" className="admin-button-light" onClick={() => ask('email')} disabled={busy}>
            {busy ? 'Sending…' : `Email ${info.email}`}
          </button>
        ) : (
          info && <span className="admin-small">No email on file (add one on the quote to email).</span>
        )}
        <Link to="/admin/review-qr" className="admin-button-light">Printable QR</Link>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </section>
  );
}
