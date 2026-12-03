import { useState } from 'react';
import { business, phoneHref, smsHref } from '../../../data/business.js';
import { serviceOptions } from '../../../data/services.js';
import './Estimate.css';

const emptyForm = { name: '', phone: '', email: '', service: serviceOptions[0], message: '' };

export default function Estimate() {
  const [form, setForm] = useState(emptyForm);
  const [sent, setSent] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: send `form` somewhere so you actually receive it,
    // e.g. fetch('https://formspree.io/f/YOUR_ID', { method: 'POST', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } })
    console.log('Estimate request:', form);
    setSent(true);
    setForm(emptyForm);
  };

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
          {sent ? (
            <div className="thanks" role="status">
              <h3>Thanks, we got it!</h3>
              <p>We'll be in touch soon. Need help right now? Call {business.phone}.</p>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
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
              <button type="submit" className="btn btn-primary btn-lg full">Request My Estimate</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
