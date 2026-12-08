import { useState } from 'react';
import { business, phoneHref, smsHref } from '../../../data/business.js';
import { serviceOptions } from '../../../data/services.js';
import { submitEstimate } from '../../../services/estimates.js';
import PhotoPicker from './PhotoPicker.jsx';
import './Estimate.css';

// `company` is a honeypot: hidden from people, but bots fill it in.
const blankForm = (service) => ({ name: '', phone: '', email: '', service, message: '', company: '' });

// `defaultService` picks the service in the dropdown (used on service pages).
export default function Estimate({ defaultService = serviceOptions[0] }) {
  const emptyForm = blankForm(serviceOptions.includes(defaultService) ? defaultService : serviceOptions[0]);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState([]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    setError('');
    try {
      await submitEstimate({ ...form, photos: photos.map((p) => ({ content: p.content })) });
      setStatus('sent');
      setForm(emptyForm);
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPhotos([]);
    } catch (err) {
      // Keep what they typed so they can try again, and show the phone number.
      setError(err.message);
      setStatus('error');
    }
  };

  const sending = status === 'sending';

  return (
    <section id="estimate" className="section">
      <div className="container split">
        <div>
          <h2 className="section-title">Get your free estimate</h2>
          <p className="body-lg">
            Tell us what's going on and we'll get back to you {business.responseTime}.
          </p>
          <div className="contact-list">
            <span className="strong">{business.owner}, {business.ownerTitle}</span>
            <span className="call-or-text">
              <a href={phoneHref} className="strong">Call</a> or <a href={smsHref} className="strong">text</a>{' '}
              <a href={phoneHref} className="strong">{business.phone}</a>
            </span>
            <a href={`mailto:${business.email}`}>{business.email}</a>
            <span className="muted">{business.hours}</span>
            <span className="strong">{business.emergencyNote}</span>
            <span lang="es" className="call-or-text">
              Se habla español. Llame al <a href={phoneHref} className="strong">{business.phone}</a>
            </span>
          </div>
        </div>

        <div className="form-box">
          {status === 'sent' ? (
            <div className="thanks" role="status">
              <h3>Thanks, we got it!</h3>
              <p>We'll be in touch soon. Need help right now? Call {business.phone}.</p>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="hp" aria-hidden="true">
                <label>
                  Company
                  <input name="company" type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={update} />
                </label>
              </div>
              <label>
                Name
                <input name="name" type="text" required autoComplete="name" value={form.name} onChange={update} />
              </label>
              <label>
                Phone
                <input name="phone" type="tel" required autoComplete="tel" value={form.phone} onChange={update} />
              </label>
              <label>
                Email
                <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
              </label>
              <label>
                Service needed
                <select name="service" value={form.service} onChange={update}>
                  {serviceOptions.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="full">
                What's going on?
                <textarea name="message" rows="4" value={form.message} onChange={update} />
              </label>
              <PhotoPicker photos={photos} onChange={setPhotos} disabled={sending} />
              {status === 'error' && (
                <div className="form-error full" role="alert">
                  <strong>{error}</strong> Please call or text{' '}
                  <a href={phoneHref}>{business.phone}</a> and we'll take care of you.
                </div>
              )}
              <button type="submit" className="btn btn-primary btn-lg full" disabled={sending}>
                {sending ? 'Sending...' : 'Request My Estimate'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
