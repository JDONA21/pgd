import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { getPayInfo, startCheckout, confirmPayment } from '../services/pay.js';
import { business, phoneHref } from '../data/business.js';
import { formatMoney } from '../utils/money.js';
import { financing, financingLine } from '../data/financing.js';
import './PayPage.css';

// /pay/:token  The customer's page for paying a quote online: the deposit, or the
// whole thing (pay in full / the rest after a deposit, with financing when it's on).
// The "Pay deposit" button in the quote email and the "scan to pay" QR both open it.
// Stripe sends the customer back here afterwards:
//   ?status=success&session_id=cs_...  paid (we double-check with Stripe)
//   ?status=canceled                   they backed out, nothing was charged
export default function PayPage() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const returned = params.get('status');
  const sessionId = params.get('session_id');

  const [info, setInfo] = useState(null); // { online, quote }
  const [paid, setPaid] = useState(null); // { amount_cents, quote } after a payment
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(''); // 'deposit' | 'full' while opening Stripe
  const [error, setError] = useState('');

  // A private page: keep it out of search results
  useEffect(() => {
    document.title = 'Pay your quote | Peak Garage Doors';
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

  useEffect(() => {
    let current = true;
    // Back from Stripe after paying: ask the server to check with Stripe
    const load =
      returned === 'success' && sessionId
        ? confirmPayment(sessionId).then((result) => {
            if (!current) return null;
            if (result.paid) setPaid(result);
            return getPayInfo(token);
          })
        : getPayInfo(token);

    load
      .then((data) => current && data && setInfo(data))
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [token, returned, sessionId]);

  const pay = async (option) => {
    setStarting(option);
    setError('');
    try {
      const { url } = await startCheckout(token, option);
      window.location.assign(url); // Stripe's secure payment page
    } catch (err) {
      setError(err.message);
      setStarting('');
    }
  };

  const quote = paid?.quote || info?.quote;
  const callUs = (
    <p className="pay-help">
      Questions? Call or text <a href={phoneHref}>{business.phone}</a>.
    </p>
  );

  let body;
  if (loading) {
    body = <p className="pay-lead">{returned === 'success' ? 'Checking your payment…' : 'Loading…'}</p>;
  } else if (paid) {
    body = (
      <>
        <p className="pay-icon" aria-hidden="true">✓</p>
        <h1>Thank you{quote?.first_name ? `, ${quote.first_name}` : ''}!</h1>
        <p className="pay-lead">
          We received your {formatMoney(paid.amount_cents)} {paid.kind === 'balance' ? 'payment' : 'deposit'} for quote #{quote.id}
          {quote.state === 'paid' ? ', and your quote is paid in full' : ''}. You&apos;ll get a receipt by email.
        </p>
        <p>We&apos;ll be in touch about scheduling your job.</p>
        {callUs}
      </>
    );
  } else if (!quote) {
    body = (
      <>
        <h1>Payment link not found</h1>
        <p className="pay-lead">{error || "This link isn't valid anymore."}</p>
        {callUs}
      </>
    );
  } else if (quote.state !== 'due') {
    const messages = {
      paid: ['Paid in full', 'Thank you! This quote is fully paid. Nothing else is due.'],
      closed: ['This quote is closed', 'Please call us if you would still like to go ahead.'],
      expired: ['This quote has expired', 'Prices may have changed. Call us for an updated quote.'],
    };
    const [title, text] = messages[quote.state] || messages.closed;
    body = (
      <>
        <h1>{title}</h1>
        <p className="pay-lead">{text}</p>
        {callUs}
      </>
    );
  } else {
    body = (
      <>
        {returned === 'success' && (
          // Bank (ACH) payments take a few business days to clear, so this can stay "processing" for days
          <p className="pay-note">
            Thank you! Your payment is processing. Bank payments take a few business days to clear. You don&apos;t
            need to do anything else, and we&apos;ll be in touch once it goes through.
          </p>
        )}
        {returned === 'canceled' && <p className="pay-note">Payment canceled. You weren&apos;t charged.</p>}
        <h1>
          {quote.paid_cents > 0 ? 'Pay your balance' : 'Approve your quote'}
          {quote.first_name ? `, ${quote.first_name}` : ''}
        </h1>
        <p className="pay-lead">Quote #{quote.id}{quote.address ? ` · ${quote.address}` : ''}</p>
        <dl className="pay-summary">
          <div><dt>Quote total</dt><dd>{formatMoney(quote.total_cents)}</dd></div>
          {quote.paid_cents > 0 && <div><dt>Already paid</dt><dd>{formatMoney(quote.paid_cents)}</dd></div>}
          <div className="pay-due"><dt>Balance</dt><dd>{formatMoney(quote.balance_cents)}</dd></div>
        </dl>
        {info.online ? (
          <div className="pay-options">
            {quote.deposit_due_cents > 0 && (
              <div className="pay-option">
                <button type="button" className="btn btn-primary pay-button" onClick={() => pay('deposit')} disabled={Boolean(starting)}>
                  {starting === 'deposit'
                    ? 'Opening secure checkout…'
                    : `Pay ${formatMoney(quote.deposit_due_cents)} deposit (${quote.deposit_percent}%)`}
                </button>
                <p className="pay-small">Card, Apple Pay or Google Pay. The rest is due when the job is done.</p>
              </div>
            )}
            <div className="pay-option">
              <button
                type="button"
                className={`btn ${quote.deposit_due_cents > 0 ? 'btn-outline-dark' : 'btn-primary'} pay-button`}
                onClick={() => pay('full')}
                disabled={Boolean(starting)}
              >
                {starting === 'full'
                  ? 'Opening secure checkout…'
                  : `Pay ${formatMoney(quote.balance_cents)} ${quote.paid_cents > 0 ? 'balance' : 'in full'}`}
              </button>
              {financing.available && <p className="pay-small pay-financing">{financingLine}</p>}
            </div>
            <p className="pay-small">
              {quote.paid_cents > 0 ? '' : 'Paying approves this quote. '}Secure checkout by Stripe. Card numbers never touch our site.
            </p>
          </div>
        ) : (
          <p className="pay-lead">Online payment isn&apos;t available right now. Please call us to pay.</p>
        )}
        {error && <p className="pay-error" role="alert">{error}</p>}
        {callUs}
      </>
    );
  }

  return (
    <section className="section pay-page">
      <div className="container pay-card">{body}</div>
    </section>
  );
}
