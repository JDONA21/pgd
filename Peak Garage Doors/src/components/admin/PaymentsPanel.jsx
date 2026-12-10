import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getPayLink, addPayment, deletePayment, getQuote, createWarranty } from '../../services/admin.js';
import { paymentMethods, paymentKinds, methodLabel } from '../../data/paymentMethods.js';
import { formatMoney, centsToInput } from '../../utils/money.js';
import { today, formatShortDate } from '../../utils/dates.js';
import QrCode from '../card/QrCode.jsx';
import { isFinancing, stripeMethodLabel } from '../../data/financing.js';
import { warrantyNumber } from '../../data/warranty.js';

const manualMethods = paymentMethods.filter((m) => m.id !== 'stripe');
const kindLabel = (id) => paymentKinds.find((k) => k.id === id)?.label || id;

/**
 * Payments on a quote: what's paid, what's left, the "scan to pay" QR for
 * collecting the deposit in person, and recording Zelle/cash/check payments.
 * `onChange(quote)` gets the quote back from the server after each change.
 */
export default function PaymentsPanel({ quote, onChange }) {
  // Paying in full covers the deposit too, so never more than what's left
  const depositDue = Math.min(Math.max(quote.deposit_cents - quote.deposit_paid_cents, 0), Math.max(quote.balance_cents, 0));
  const [form, setForm] = useState(null); // the "record a payment" form, while open
  const [qr, setQr] = useState(null); // the pay link, while the QR is showing
  const [confirmId, setConfirmId] = useState(null); // payment being removed
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // The pay page offers the deposit and pay-in-full, so it's useful while anything is owed
  const canPayOnline = quote.online_payments && quote.balance_cents > 0 && quote.status !== 'declined';

  // While the QR is showing, check every 5 seconds whether the customer has paid
  useEffect(() => {
    if (!qr) return;
    const startPaid = quote.paid_cents;
    const timer = setInterval(() => {
      getQuote(quote.id)
        .then(({ quote: fresh }) => {
          if (fresh.paid_cents > startPaid) {
            setQr(null);
            setNotice(`Paid! ${formatMoney(fresh.paid_cents - startPaid)} received online.`);
            onChange(fresh);
          }
        })
        .catch(() => {}); // a missed check is fine, the next one tries again
    }, 5000);
    return () => clearInterval(timer);
  }, [qr, quote.id, quote.paid_cents, onChange]);

  const run = async (action) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const showQr = () =>
    run(async () => {
      const { pay_url } = await getPayLink(quote.id);
      setForm(null);
      setQr(pay_url);
    });

  // full = true: "Paid in full" fills in everything still owed (cash, check, Zelle...)
  const openForm = (full = false) => {
    setQr(null);
    setForm({
      full,
      amount: centsToInput(full || depositDue === 0 ? Math.max(quote.balance_cents, 0) : depositDue),
      method: full ? 'cash' : 'zelle',
      kind: full || depositDue === 0 ? 'balance' : 'deposit',
      paid_on: today(),
      note: '',
    });
  };
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const { full, ...payment } = form;
      const { quote: saved } = await addPayment(quote.id, payment);
      setForm(null);
      setNotice(full || saved.balance_cents <= 0 ? 'Paid in full. Warranty saved.' : 'Payment recorded.');
      onChange(saved);
    });
  };

  const remove = (paymentId) =>
    run(async () => {
      const { quote: saved } = await deletePayment(quote.id, paymentId);
      setConfirmId(null);
      onChange(saved);
    });

  // Backup for the automatic warranty (e.g. if saving it failed when the last payment came in)
  const makeWarranty = () =>
    run(async () => {
      await createWarranty(quote.id);
      onChange((await getQuote(quote.id)).quote);
      setNotice('Warranty saved.');
    });
  const paidInFull = quote.total_cents > 0 && quote.balance_cents <= 0;

  const copyLink = () =>
    navigator.clipboard
      ?.writeText(qr)
      .then(() => setNotice('Link copied. You can text it to the customer.'))
      .catch(() => setError("Couldn't copy. Press and hold the link to copy it."));

  return (
    <section className="admin-card admin-payments">
      <h2 className="admin-section-title">Payments</h2>

      <dl className="admin-pay-summary">
        <div><dt>Quote total</dt><dd>{formatMoney(quote.total_cents)}</dd></div>
        <div>
          <dt>Deposit ({quote.deposit_percent}%)</dt>
          <dd>
            {formatMoney(quote.deposit_cents)}{' '}
            {quote.deposit_cents > 0 && (
              <span className={depositDue === 0 ? 'admin-paid' : 'admin-due'}>
                {depositDue === 0 ? 'Paid' : `${formatMoney(depositDue)} due`}
              </span>
            )}
          </dd>
        </div>
        <div><dt>Paid so far</dt><dd>{formatMoney(quote.paid_cents)}</dd></div>
        <div><dt>Balance left</dt><dd><strong>{formatMoney(quote.balance_cents)}</strong></dd></div>
      </dl>

      {/* Saved automatically when the quote is paid in full */}
      {quote.warranty_id ? (
        <p className="admin-warranty-link">
          🛡 Warranty <Link to={`/admin/warranties/${quote.warranty_id}`}>{warrantyNumber(quote.warranty_id)}</Link> saved
        </p>
      ) : (
        paidInFull && (
          <p className="admin-warranty-link">
            Paid in full, but no warranty saved yet.{' '}
            <button type="button" className="admin-button-light" onClick={makeWarranty} disabled={busy}>Create warranty</button>
          </p>
        )
      )}

      {quote.payments.length > 0 && (
        <ul className="admin-pay-list">
          {quote.payments.map((p) => (
            <li key={p.id}>
              <div className="admin-pay-row">
                <span>
                  <strong>{formatMoney(p.amount_cents)}</strong> ·{' '}
                  {p.method === 'stripe' && p.stripe_method ? stripeMethodLabel(p.stripe_method) : methodLabel(p.method)} ·{' '}
                  {kindLabel(p.kind)}
                  {isFinancing(p.stripe_method) && <span className="admin-financed"> Financed</span>}
                </span>
                <span className="admin-small">{formatShortDate(p.paid_at.slice(0, 10))}</span>
              </div>
              {p.note && <p className="admin-small">{p.note}</p>}
              <p className="admin-small">
                {p.recorded_by === 'stripe' ? 'Paid online (Stripe)' : `Recorded by ${p.recorded_by}`}
                {p.method !== 'stripe' && confirmId !== p.id && (
                  <button type="button" className="admin-text-button" onClick={() => setConfirmId(p.id)} disabled={busy}>
                    Remove
                  </button>
                )}
              </p>
              {confirmId === p.id && (
                <div className="admin-actions admin-pay-confirm">
                  <span>Remove this {formatMoney(p.amount_cents)} payment?</span>
                  <button type="button" className="btn btn-primary admin-save admin-danger" onClick={() => remove(p.id)} disabled={busy}>Remove</button>
                  <button type="button" className="admin-button-light" onClick={() => setConfirmId(null)}>Cancel</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {qr && (
        <div className="admin-pay-qr">
          <p>
            <strong>Have the customer scan this</strong> to pay on their phone:{' '}
            {depositDue > 0 ? `the ${formatMoney(depositDue)} deposit or ` : ''}the full {formatMoney(quote.balance_cents)}.
          </p>
          <QrCode value={qr} size={220} label={`Pay link for quote #${quote.id}`} />
          <p className="admin-small">Waiting for payment… this updates by itself when they pay.</p>
          <div className="admin-actions">
            <button type="button" className="admin-button-light" onClick={copyLink}>Copy link</button>
            <button type="button" className="admin-button-light" onClick={() => setQr(null)}>Close</button>
          </div>
        </div>
      )}

      {form && (
        <form className="admin-pay-form" onSubmit={save}>
          {form.full && (
            <p className="admin-pay-full">Paid in full: <strong>{formatMoney(quote.balance_cents)}</strong>. Pick how they paid, then save.</p>
          )}
          <div className="admin-grid">
            <label className="admin-field">
              <span>Amount</span>
              <input inputMode="decimal" value={form.amount} onChange={set('amount')} required />
            </label>
            <label className="admin-field">
              <span>How they paid</span>
              <select value={form.method} onChange={set('method')}>
                {manualMethods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </label>
            <label className="admin-field">
              <span>For</span>
              <select value={form.kind} onChange={set('kind')}>
                {paymentKinds.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </label>
            <label className="admin-field">
              <span>Date paid</span>
              <input type="date" value={form.paid_on} onChange={set('paid_on')} required />
            </label>
            <label className="admin-field admin-span">
              <span>Note (optional)</span>
              <input value={form.note} onChange={set('note')} maxLength={300} placeholder="e.g. Check #1042" />
            </label>
          </div>
          <div className="admin-actions">
            <button type="submit" className="btn btn-primary admin-save" disabled={busy}>{busy ? 'Saving…' : 'Save payment'}</button>
            <button type="button" className="admin-button-light" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {!form && !qr && (
        <div className="admin-actions">
          {canPayOnline && (
            <button type="button" className="btn btn-primary admin-save" onClick={showQr} disabled={busy}>
              Scan to pay
            </button>
          )}
          {quote.status !== 'declined' && quote.balance_cents > 0 && (
            <button type="button" className="btn btn-primary admin-save admin-pay-full-btn" onClick={() => openForm(true)} disabled={busy}>
              Paid in full ({formatMoney(quote.balance_cents)})
            </button>
          )}
          {quote.status !== 'declined' && (
            <button type="button" className="admin-button-light" onClick={() => openForm(false)} disabled={busy}>
              Record a payment
            </button>
          )}
        </div>
      )}

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}
    </section>
  );
}
