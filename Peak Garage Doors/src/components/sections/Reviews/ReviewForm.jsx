import { useState } from 'react';
import { business } from '../../../data/business.js';
import { submitReview } from '../../../services/reviews.js';
import StarPicker from './StarPicker.jsx';

// `company` is a honeypot, same as the estimate form: hidden from people, bots fill it in.
const emptyForm = { stars: 0, name: '', town: '', text: '', email: '', company: '' };

// The review form on /review. Reviews are saved as pending until an admin approves them.
export default function ReviewForm() {
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');
  const [sentText, setSentText] = useState('');
  const [copied, setCopied] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.stars) {
      setError('Please pick 1 to 5 stars.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      await submitReview(form);
      setSentText(form.text);
      setStatus('sent');
      setForm(emptyForm);
    } catch (err) {
      setError(err.message); // keep what they typed so they can try again
      setStatus('error');
    }
  };

  // After a review, offer to post the same words on Google/BBB (one tap to copy them)
  const copyAndOpen = async () => {
    try {
      await navigator.clipboard.writeText(sentText);
      setCopied(true);
    } catch {
      // Copy can fail on some browsers: the link still opens
    }
  };

  if (status === 'sent') {
    return (
      <div className="thanks" role="status">
        <h2>Thank you!</h2>
        <p>We got your review. It will show on our website once our team takes a look.</p>
        {business.reviewUrl && (
          <div className="review-also">
            <p>
              Mind posting it on {business.reviewSite} too? It helps other families find us.
              We&rsquo;ll copy your review so you can paste it there.
            </p>
            <a
              href={business.reviewUrl}
              className="btn btn-primary"
              target="_blank"
              rel="noopener"
              onClick={copyAndOpen}
            >
              Copy my review &amp; open {business.reviewSite}
            </a>
            {copied && <p className="muted">Copied! Paste it on the {business.reviewSite} page.</p>}
          </div>
        )}
      </div>
    );
  }

  const sending = status === 'sending';

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="hp" aria-hidden="true">
        <label>
          Company
          <input name="company" type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={update} />
        </label>
      </div>
      <StarPicker value={form.stars} onChange={(stars) => setForm({ ...form, stars })} disabled={sending} />
      <label>
        Name
        <input name="name" type="text" required maxLength={60} autoComplete="name" value={form.name} onChange={update} />
        <span className="muted review-hint">We only show your first name and last initial.</span>
      </label>
      <label>
        <span>Town <span className="muted review-optional">(optional)</span></span>
        <input name="town" type="text" maxLength={40} autoComplete="address-level2" placeholder="Colorado Springs" value={form.town} onChange={update} />
      </label>
      <label className="full">
        Your review
        <textarea
          name="text"
          rows="5"
          required
          minLength={10}
          maxLength={1500}
          placeholder="What did we fix or install? How did it go?"
          value={form.text}
          onChange={update}
        />
      </label>
      <label className="full">
        <span>Email <span className="muted review-optional">(optional, never shown)</span></span>
        <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
      </label>
      {status === 'error' && (
        <div className="form-error full" role="alert">
          <strong>{error}</strong>
        </div>
      )}
      <button type="submit" className="btn btn-primary btn-lg full" disabled={sending}>
        {sending ? 'Sending...' : 'Send My Review'}
      </button>
    </form>
  );
}
