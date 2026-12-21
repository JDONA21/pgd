import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { getPayInfo, startCheckout, confirmPayment, approveQuote } from '../services/pay.js';
import { business, phoneHref } from '../data/business.js';
import { formatMoney } from '../utils/money.js';
import { formatLongDate } from '../utils/dates.js';
import { financing } from '../data/financing.js';
import FinancingEstimate from '../components/FinancingEstimate.jsx';
import './PayPage.css';

// /pay/:token  The customer's quote page. They see the whole quote, approve it, then
// pay online: the deposit, or the whole thing (pay in full / the rest after a
// deposit, with financing when it's on).
// The link in the quote email, the quote text message and the "scan to pay" QR all open it.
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
  const [starting, setStarting] = useState(''); // 'deposit' | 'full' | 'financing' while opening Stripe
  const [approving, setApproving] = useState(false);
  const [justApproved, setJustApproved] = useState(false);
  const [error, setError] = useState('');

  // A private page: keep it out of search results
  useEffect(() => {
    document.title = 'Your quote | Peak Garage Doors';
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

  const approve = async () => {
    setApproving(true);
    setError('');
    try {
      const { quote: updated } = await approveQuote(token);
      setInfo((current) => ({ ...current, quote: updated }));
      setJustApproved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setApproving(false);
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
    // Approving comes first. Anything already paid (a deposit) means it's approved.
    const needsApproval = !quote.approved && quote.paid_cents === 0;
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
        {returned === 'financing_canceled' && (
          <p className="pay-note">
            No charge was made. You can try another financing option, or approve below and pay your deposit by card.
          </p>
        )}
        <h1>
          {needsApproval ? 'Your quote' : quote.paid_cents > 0 ? 'Pay your balance' : 'Your quote is approved'}
          {quote.first_name ? `, ${quote.first_name}` : ''}
        </h1>
        <p className="pay-lead">Quote #{quote.id}{quote.address ? ` · ${quote.address}` : ''}</p>

        <QuoteDetails quote={quote} />

        {needsApproval ? (
          <div className="pay-approve">
            <button type="button" className="btn btn-primary pay-button" onClick={approve} disabled={approving}>
              {approving ? 'Approving…' : 'Approve quote'}
            </button>
            <p className="pay-small">
              By approving, you accept this quote
              {quote.deposit_cents > 0
                ? `. A ${quote.deposit_percent}% deposit (${formatMoney(quote.deposit_cents)}) is due upon approval`
                : ''}
              . You can pay online on the next step.
            </p>

            {/* Check financing BEFORE approving: the lender decides on its own page, and
                backing out charges nothing. Finishing pays in full, which approves the quote. */}
            {financing.available && info.online && (
              <div className="pay-financing-check">
                <h2>Want to pay over time?</h2>
                <FinancingEstimate publishableKey={info.messaging_key} amountCents={quote.balance_cents} />
                <button
                  type="button"
                  className="btn btn-outline-dark pay-button"
                  onClick={() => pay('financing')}
                  disabled={Boolean(starting) || approving}
                >
                  {starting === 'financing' ? 'Opening secure checkout…' : 'See if you qualify for financing'}
                </button>
                <p className="pay-small">
                  Apply with {listOr(financing.providers)} and get their decision first. You&apos;re not charged unless
                  you accept their offer. If you do, your quote is approved and paid in full, and you pay the lender
                  over time. Subject to approval.
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            {justApproved && (
              <p className="pay-approved" role="status">
                ✓ Thank you! Your quote is approved and we&apos;ve let our team know.
                {quote.deposit_due_cents > 0 && info.online ? ' Pay your deposit below, or we\'ll reach out to collect it.' : ''}
              </p>
            )}
            {quote.paid_cents > 0 && (
              <dl className="pay-summary">
                <div><dt>Quote total</dt><dd>{formatMoney(quote.total_cents)}</dd></div>
                <div><dt>Already paid</dt><dd>{formatMoney(quote.paid_cents)}</dd></div>
                <div className="pay-due"><dt>Balance</dt><dd>{formatMoney(quote.balance_cents)}</dd></div>
              </dl>
            )}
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
                  {financing.available && (
                    <FinancingEstimate publishableKey={info.messaging_key} amountCents={quote.balance_cents} />
                  )}
                  {financing.available && (
                    <p className="pay-small pay-financing">
                      Want to pay over time? Choose this option, then pick {listOr(financing.providers)} at checkout.
                      Subject to approval.
                    </p>
                  )}
                </div>
                <p className="pay-small">Secure checkout by Stripe. Card numbers never touch our site.</p>
              </div>
            ) : (
              <p className="pay-lead">
                Online payment isn&apos;t available right now. We&apos;ll reach out about {quote.deposit_due_cents > 0 ? 'your deposit' : 'payment'}.
              </p>
            )}
          </>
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

// ['Affirm', 'Klarna', 'Zip'] -> 'Affirm, Klarna or Zip'
const listOr = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0] || '');

// Everything on the quote: what the job is, each line and price, totals, terms and notes.
function QuoteDetails({ quote }) {
  return (
    <div className="pay-quote">
      {quote.job_description && <p className="pay-job">{quote.job_description}</p>}
      {quote.items?.length > 0 && (
        <ul className="pay-items">
          {quote.items.map((item, i) => (
            <li key={i}>
              <span>{item.description}</span>
              <span className="pay-price">{formatMoney(item.price_cents)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="pay-summary">
        {quote.tax_cents > 0 && (
          <>
            <div><dt>Subtotal</dt><dd>{formatMoney(quote.subtotal_cents)}</dd></div>
            <div><dt>Tax ({quote.tax_percent}%)</dt><dd>{formatMoney(quote.tax_cents)}</dd></div>
          </>
        )}
        <div className="pay-due"><dt>Total</dt><dd>{formatMoney(quote.total_cents)}</dd></div>
        {quote.deposit_cents > 0 && (
          <div><dt>{quote.deposit_percent}% deposit due upon approval</dt><dd>{formatMoney(quote.deposit_cents)}</dd></div>
        )}
      </dl>
      {quote.valid_until && !quote.approved && quote.paid_cents === 0 && (
        <p className="pay-small pay-left">Valid until {formatLongDate(quote.valid_until)}</p>
      )}
      {quote.notes && <p className="pay-notes">{quote.notes}</p>}
    </div>
  );
}
