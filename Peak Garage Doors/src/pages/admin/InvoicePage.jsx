import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getQuote, getWarranty, emailInvoice } from '../../services/admin.js';
import { business } from '../../data/business.js';
import { methodLabel } from '../../data/paymentMethods.js';
import { stripeMethodLabel } from '../../data/financing.js';
import { warrantyNumber, warrantyLabel, coverageFor } from '../../data/warranty.js';
import { formatMoney } from '../../utils/money.js';
import { formatLongDate } from '../../utils/dates.js';
import { formatPhone } from '../../utils/phone.js';
import './InvoicePage.css';

// Payments store a time like '2026-12-09T12:00:00.000Z'; show it as 'Dec 9, 2026' in Colorado.
const paidDate = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Denver' });

/**
 * /admin/quotes/:id/invoice: a printable invoice for the quote.
 * While money is owed it's an INVOICE (with the balance due); once the balance
 * reaches $0 it becomes a RECEIPT marked PAID IN FULL, with the warranty coverage.
 * Print it, or "Save as PDF" from the print window to text or email it.
 */
export default function InvoicePage() {
  const { id } = useParams();
  const [quote, setQuote] = useState(null);
  const [warranty, setWarranty] = useState(null);
  const [error, setError] = useState('');
  const [emailTo, setEmailTo] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState('');

  useEffect(() => {
    let current = true;
    getQuote(id)
      .then(async ({ quote: q }) => {
        const w = q.warranty_id ? (await getWarranty(q.warranty_id)).warranty : null;
        if (!current) return;
        setQuote(q);
        setWarranty(w);
        setEmailTo(q.customer_email || '');
        document.title = `${q.balance_cents <= 0 && q.total_cents > 0 ? 'Receipt' : 'Invoice'} #${q.id} | ${business.name}`;
      })
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [id]);

  if (!quote) {
    return (
      <>
        <Link to={`/admin/quotes/${id}`} className="admin-back no-print">← Quote #{id}</Link>
        {error ? <p className="admin-error" role="alert">{error}</p> : <p className="admin-small">Loading…</p>}
      </>
    );
  }

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setSent('');
    try {
      const { to } = await emailInvoice(quote.id, emailTo.trim());
      setSent(`Sent to ${to}. You got a copy too.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const paidInFull = quote.total_cents > 0 && quote.balance_cents <= 0;
  const title = paidInFull ? 'Receipt' : 'Invoice';
  const issued = quote.sent_at || quote.created_at;

  return (
    <>
      <div className="no-print">
        <Link to={`/admin/quotes/${quote.id}`} className="admin-back">← Quote #{quote.id}</Link>
        <div className="admin-title-row">
          <h1>{title} #{quote.id}</h1>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / Save PDF</button>
        </div>
        {/* Email is optional: no email? Print it, or Save as PDF and text the file */}
        <form className="admin-card invoice-send" onSubmit={send}>
          <label className="admin-field">
            <span>Email the {title.toLowerCase()} to the customer</span>
            <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="customer@email.com" />
          </label>
          <button type="submit" className="btn btn-primary admin-save" disabled={sending || !emailTo.trim()}>
            {sending ? 'Sending…' : 'Send email'}
          </button>
          <p className="admin-small invoice-send-tip">
            No email? Hand them a printed copy, or choose <strong>Save as PDF</strong> in the print window and text the file.
          </p>
        </form>
        {sent && <p className="admin-notice" role="status">{sent}</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}
      </div>

      <article className="invoice">
        <div className="invoice-head">
          <div>
            <img src="/logo-dark.webp" alt={business.name} className="invoice-logo" />
            <p className="invoice-biz">
              {business.address && <>{business.address}<br /></>}
              {business.city}<br />
              {business.phone} · {business.email}<br />
              {business.siteUrl.replace('https://', '')}
            </p>
          </div>
          <div className="invoice-title">
            <h2>{title.toUpperCase()}</h2>
            <p>#{quote.id}</p>
            <p>Date: {formatLongDate(paidDate(issued))}</p>
            {paidInFull && <p className="invoice-stamp">PAID IN FULL</p>}
          </div>
        </div>

        <section className="invoice-parties">
          <div>
            <h3>Bill to</h3>
            <p>
              <strong>{quote.customer_name}</strong>
              {quote.customer_phone && <><br />{formatPhone(quote.customer_phone)}</>}
              {quote.customer_email && <><br />{quote.customer_email}</>}
            </p>
          </div>
          {quote.customer_address && (
            <div>
              <h3>Job address</h3>
              <p>{quote.customer_address}</p>
            </div>
          )}
        </section>

        {quote.job_description && <p className="invoice-job">{quote.job_description}</p>}

        <table className="invoice-table">
          <thead>
            <tr><th>Description</th><th className="num">Amount</th></tr>
          </thead>
          <tbody>
            {quote.items.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.description}
                  {item.warranty_months > 0 && item.price_cents >= 0 && (
                    <small> · {warrantyLabel(item.warranty_months)} warranty</small>
                  )}
                </td>
                <td className="num">{formatMoney(item.price_cents)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {quote.tax_cents > 0 && (
              <>
                <tr><td>Subtotal</td><td className="num">{formatMoney(quote.subtotal_cents)}</td></tr>
                <tr><td>Tax ({quote.tax_percent}%)</td><td className="num">{formatMoney(quote.tax_cents)}</td></tr>
              </>
            )}
            <tr className="invoice-total"><td>Total</td><td className="num">{formatMoney(quote.total_cents)}</td></tr>
          </tfoot>
        </table>

        <section className="invoice-payments">
          <h3>Payments</h3>
          {quote.payments.length === 0 ? (
            <p className="invoice-muted">No payments yet.</p>
          ) : (
            <table className="invoice-table invoice-table-small">
              <tbody>
                {quote.payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {formatLongDate(paidDate(p.paid_at))} ·{' '}
                      {p.method === 'stripe' && p.stripe_method ? stripeMethodLabel(p.stripe_method) : methodLabel(p.method)}
                      {p.kind === 'deposit' ? ' · deposit' : ''}
                    </td>
                    <td className="num">−{formatMoney(p.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className={`invoice-balance${paidInFull ? ' paid' : ''}`}>
            {paidInFull ? 'Balance: $0.00, paid in full. Thank you!' : <>Balance due: <strong>{formatMoney(quote.balance_cents)}</strong></>}
          </p>
          {!paidInFull && quote.pay_url && (
            <p className="invoice-muted">Pay online: {quote.pay_url}</p>
          )}
        </section>

        {paidInFull && warranty && (
          <section className="invoice-warranty">
            <h3>Warranty {warrantyNumber(warranty.id)}</h3>
            <p className="invoice-muted">Starts {formatLongDate(warranty.start_date)}</p>
            <ul>
              {coverageFor(warranty).map((c, i) => (
                <li key={i}>
                  <span>{c.label} ({warrantyLabel(c.months)})</span>
                  <span>until {formatLongDate(c.ends_on)}</span>
                </li>
              ))}
            </ul>
            <p className="invoice-muted">Keep this receipt. Call or text {business.phone} for warranty service.</p>
          </section>
        )}

        <footer className="invoice-foot">Thank you for choosing {business.name}!</footer>
      </article>
    </>
  );
}
