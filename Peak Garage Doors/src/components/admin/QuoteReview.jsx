import { useEffect, useRef } from 'react';

/**
 * "Review before sending": shows the exact email the customer will get.
 * The email is built by the server (the same code that sends it), so what you
 * see here is what they see. Nothing is sent until "Send it" is pressed.
 */
export default function QuoteReview({ review, canSend, changed, busy, onSend, onBack }) {
  const box = useRef(null);
  const frame = useRef(null);

  // Bring the review into view when it opens (the form above can be long)
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Make the frame as tall as the email, so there's no scrollbar inside a scrollbar.
  // The frame can finish loading before React is listening, so measure on mount
  // too, and again once the logo picture loads (it makes the email taller).
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => {
      const body = el.contentDocument?.body;
      if (body) el.style.height = `${body.scrollHeight + 24}px`;
    };
    fit();
    el.addEventListener('load', fit);
    const timer = setTimeout(fit, 500);
    return () => {
      el.removeEventListener('load', fit);
      clearTimeout(timer);
    };
  }, [review.html]);

  return (
    <div className="admin-review" ref={box}>
      <h2 className="admin-section-title">Review before sending</h2>
      <dl className="admin-review-meta">
        <dt>To</dt>
        <dd>{review.to || <em>No email yet: add the customer's email to send</em>}</dd>
        <dt>Subject</dt>
        <dd>{review.subject}</dd>
      </dl>

      {/* sandbox with no scripts: the email is shown as a picture of the page, nothing runs */}
      <iframe
        className="admin-review-frame"
        title="Email preview"
        sandbox="allow-same-origin"
        srcDoc={`<!DOCTYPE html><html><body style="margin:0;padding:12px 0;background:#fff">${review.html}</body></html>`}
        ref={frame}
      />
      <p className="admin-small">
        The logo loads from the live site, so it may be missing here until the site is updated.
      </p>

      <div className="admin-actions">
        {canSend && (
          <button type="button" className="btn btn-primary admin-save" onClick={onSend} disabled={busy}>
            {busy ? 'Sending…' : `Send it to ${review.to}`}
          </button>
        )}
        <button type="button" className="admin-button-light" onClick={onBack} disabled={busy}>
          Back to edit
        </button>
      </div>
      {canSend && changed && <p className="admin-small">Your changes will be saved when you send.</p>}
    </div>
  );
}
