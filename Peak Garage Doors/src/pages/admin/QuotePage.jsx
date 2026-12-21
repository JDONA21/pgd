import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { quoteStatuses } from '../../data/quoteStatuses.js';
import {
  getQuote,
  getEstimate,
  createQuote,
  saveQuote,
  sendQuote,
  textQuote,
  previewQuote,
  setQuoteStatus,
  deleteQuote,
} from '../../services/admin.js';
import { toCents, formatMoney, centsToInput, quoteTotals, depositFor } from '../../utils/money.js';
import { formatTime, dateFromToday } from '../../utils/dates.js';
import { formatPhone, toSmsWithBody } from '../../utils/phone.js';
import MilitaryDiscountForm from '../../components/admin/MilitaryDiscountForm.jsx';
import QuoteReview from '../../components/admin/QuoteReview.jsx';
import PaymentsPanel from '../../components/admin/PaymentsPanel.jsx';
import ProductPicker from '../../components/admin/ProductPicker.jsx';
import { isMilitaryLine } from '../../utils/militaryDiscount.js';
import { warrantyLabel } from '../../data/warranty.js';

// /admin/quotes/new            a blank quote (phone or walk-in customer)
// /admin/quotes/new?estimate=5 a quote filled in from estimate request #5
// /admin/quotes/12             quote #12: edit, send, mark accepted/declined
export default function QuotePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const estimateId = !id && params.get('estimate') ? Number(params.get('estimate')) : null;
  // A new key starts the editor fresh when moving from one quote to another
  return <QuoteEditor key={id || `new-${estimateId || ''}`} quoteId={id ? Number(id) : null} estimateId={estimateId} />;
}

// Each line needs a steady key so React keeps the right box focused while typing
let nextKey = 1;
// warranty_months comes from the price list item (null for lines typed by hand)
const newLine = (description = '', price = '', warranty_months = null) => ({ key: nextKey++, description, price, warranty_months });

// Adds price list items to a quote's lines (name + selling price, never the cost).
// They fill an empty last line, and go above a military discount so that stays last.
const withProducts = (items, products) => {
  const added = products.map((p) => newLine(p.name, centsToInput(p.price_cents), p.warranty_months ?? null));
  let lines = items;
  const last = lines[lines.length - 1];
  if (last && !last.description.trim() && !toCents(last.price)) lines = lines.slice(0, -1);
  const military = lines.findIndex((l) => isMilitaryLine(l));
  return military === -1 ? [...lines, ...added] : [...lines.slice(0, military), ...added, ...lines.slice(military)];
};

const blankForm = (estimateId) => ({
  estimate_id: estimateId,
  customer_name: '',
  customer_phone: '',
  customer_email: '',
  customer_address: '',
  job_description: '',
  items: [newLine()],
  tax_percent: '',
  deposit_percent: '50',
  valid_until: dateFromToday(30),
  notes: '',
});

// A saved quote from the server -> what the form boxes show
const toForm = (q) => ({
  estimate_id: q.estimate_id,
  customer_name: q.customer_name,
  customer_phone: q.customer_phone || '',
  customer_email: q.customer_email || '',
  customer_address: q.customer_address || '',
  job_description: q.job_description || '',
  items: q.items.map((i) => newLine(i.description, centsToInput(i.price_cents), i.warranty_months ?? null)),
  tax_percent: q.tax_percent ? String(q.tax_percent) : '',
  deposit_percent: String(q.deposit_percent ?? 50),
  valid_until: q.valid_until || '',
  notes: q.notes || '',
});

// What gets sent to the server (the line keys are only for React)
const toBody = (form) => ({
  ...form,
  items: form.items.map(({ description, price, warranty_months }) => ({ description, price, warranty_months })),
});

function QuoteEditor({ quoteId, estimateId }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Items picked on the Price list page ("Start a new quote" / "Add to a draft")
  const incoming = location.state?.addItems?.length ? location.state.addItems : null;

  const [form, setForm] = useState(() => {
    const f = blankForm(estimateId);
    return !quoteId && incoming ? { ...f, items: withProducts(f.items, incoming) } : f;
  });
  const [saved, setSaved] = useState(null); // the quote as last saved on the server
  const [savedForm, setSavedForm] = useState(null); // to tell whether anything changed
  const [estimate, setEstimate] = useState(null); // the request it came from, for reference
  const [loading, setLoading] = useState(Boolean(quoteId || estimateId));
  const [busy, setBusy] = useState(''); // which button is working: 'save', 'send'...
  const [confirm, setConfirm] = useState(''); // 'delete' while asking "are you sure?"
  const [review, setReview] = useState(null); // the email to check before sending: { to, subject, html }
  // The text message, ready to open in Messages: { phone, body }. A new quote texted
  // in one tap arrives here through the navigation state after it's saved.
  const [text, setText] = useState(location.state?.text || null);
  const [showMilitary, setShowMilitary] = useState(false);
  const [error, setError] = useState(location.state?.error || '');
  const [notice, setNotice] = useState(
    location.state?.notice ||
      (!quoteId && incoming ? `Added ${incoming.length} item${incoming.length === 1 ? '' : 's'} from the price list.` : ''),
  );

  // New quote from the price list: forget the items once they're in, so a refresh doesn't add them twice
  useEffect(() => {
    if (!quoteId && incoming) navigate(location.pathname + location.search, { replace: true, state: null });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- run once

  // Load the quote (or the estimate request to start from)
  useEffect(() => {
    if (!quoteId && !estimateId) return;
    let current = true;
    const loadEstimate = (eid) =>
      getEstimate(eid).then(({ estimate: e }) => {
        if (current) setEstimate(e);
        return e;
      });

    const load = quoteId
      ? getQuote(quoteId).then(({ quote }) => {
          if (!current) return;
          const f = toForm(quote);
          setSaved(quote);
          setSavedForm(f);
          if (incoming && quote.status === 'draft') {
            // Not saved yet: shows as a change, so Save or Send keeps it
            setForm({ ...f, items: withProducts(f.items, incoming) });
            setNotice(`Added ${incoming.length} item${incoming.length === 1 ? '' : 's'} from the price list. Save to keep them.`);
          } else {
            setForm(f);
            if (incoming) setError('Price list items can only be added to a draft quote.');
          }
          // Forget the items, so refreshing the page doesn't add them twice
          if (incoming) navigate(location.pathname, { replace: true, state: null });
          // The request may have been deleted; the quote still works without it
          if (quote.estimate_id) return loadEstimate(quote.estimate_id).catch(() => null);
        })
      : loadEstimate(estimateId).then((e) => {
          if (!current) return;
          setForm((f) => ({
            ...f,
            customer_name: e.name,
            customer_phone: formatPhone(e.phone),
            customer_email: e.email || '',
            items: [newLine(e.service)],
          }));
        });

    load
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [quoteId, estimateId]); // eslint-disable-line react-hooks/exhaustive-deps -- load once per quote

  // ---- Form helpers ----
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setLine = (key, field, value) =>
    setForm((f) => ({ ...f, items: f.items.map((l) => (l.key === key ? { ...l, [field]: value } : l)) }));
  const addLine = () => setForm((f) => ({ ...f, items: [...f.items, newLine()] }));
  const [showPicker, setShowPicker] = useState(false);
  // "+ From price list": one item at a time
  const addProduct = (product) => setForm((f) => ({ ...f, items: withProducts(f.items, [product]) }));
  const removeLine = (key) => setForm((f) => ({ ...f, items: f.items.filter((l) => l.key !== key) }));
  // Replaces any earlier military discount line with the new one, at the end
  const hasMilitary = form.items.some(isMilitaryLine);
  const removeMilitary = () =>
    setForm((f) => {
      const items = f.items.filter((l) => !isMilitaryLine(l));
      return { ...f, items: items.length ? items : [newLine()] };
    });
  const addMilitary = (description, cents) => {
    setForm((f) => ({
      ...f,
      items: [
        ...f.items.filter((l) => !isMilitaryLine(l) && (l.description || l.price)),
        newLine(description, `-${centsToInput(cents)}`),
      ],
    }));
    setShowMilitary(false);
  };

  // Live totals while typing (the server works them out again when saving)
  const lines = form.items.map((l) => ({ price_cents: toCents(l.price) ?? 0 }));
  const totals = quoteTotals(lines, Number(form.tax_percent) || 0);
  const depositPercent = form.deposit_percent === '' ? 50 : Number(form.deposit_percent) || 0;
  const deposit = depositFor(totals.total, depositPercent);

  const changed = !saved || JSON.stringify(toBody(form)) !== JSON.stringify(toBody(savedForm));
  const closed = saved?.status === 'accepted' || saved?.status === 'declined';
  const status = quoteStatuses.find((s) => s.id === (saved?.status || 'draft'));

  // Shows the server's latest copy of the quote
  const apply = (quote) => {
    const f = toForm(quote);
    setSaved(quote);
    setForm(f);
    setSavedForm(f);
  };

  // Runs a button's action: shows "working", catches errors, clears old messages
  const run = (kind, action) => async () => {
    setBusy(kind);
    setConfirm('');
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const save = run('save', async () => {
    if (saved) {
      apply((await saveQuote(saved.id, toBody(form))).quote);
      setNotice('Saved.');
    } else {
      const { quote } = await createQuote(toBody(form));
      navigate(`/admin/quotes/${quote.id}`, { replace: true, state: { notice: 'Saved as a draft.' } });
    }
  });

  const send = run('send', async () => {
    if (!saved) {
      // New quote: save it first, then send. If sending fails, open the saved draft.
      const { quote } = await createQuote(toBody(form));
      try {
        await sendQuote(quote.id);
        navigate(`/admin/quotes/${quote.id}`, { replace: true, state: { notice: `Sent to ${quote.customer_email}.` } });
      } catch (err) {
        navigate(`/admin/quotes/${quote.id}`, { replace: true, state: { error: `Saved as a draft, but not sent: ${err.message}` } });
      }
      return;
    }
    if (changed) apply((await saveQuote(saved.id, toBody(form))).quote);
    const { quote } = await sendQuote(saved.id);
    apply(quote);
    setReview(null);
    setNotice(`Sent to ${quote.customer_email}.`);
  });

  // Saves any changes, makes the customer's quote link, and shows the text message
  // with an "Open in Messages" button (it sends from your own phone and number).
  // A new quote is saved first (like Review & send), so it's one tap either way.
  const prepareText = run('text', async () => {
    if (!saved) {
      const { quote } = await createQuote(toBody(form));
      try {
        const { text: message } = await textQuote(quote.id);
        navigate(`/admin/quotes/${quote.id}`, { replace: true, state: { text: message } });
      } catch (err) {
        navigate(`/admin/quotes/${quote.id}`, { replace: true, state: { error: `Saved as a draft, but not ready to text: ${err.message}` } });
      }
      return;
    }
    if (changed) apply((await saveQuote(saved.id, toBody(form))).quote);
    const { quote, text: message } = await textQuote(saved.id);
    apply(quote);
    setText(message);
  });

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text.body);
      setNotice('Text copied. Paste it into a message to the customer.');
    } catch {
      setError("Couldn't copy. Select the text and copy it instead.");
    }
  };

  // Builds the email from the form as it is now, without saving or sending
  const openReview = run('preview', async () => {
    setReview(await previewQuote({ ...toBody(form), id: saved?.id }));
  });

  const mark = (newStatus) => run('status', async () => apply((await setQuoteStatus(saved.id, newStatus)).quote));

  const remove = run('delete', async () => {
    await deleteQuote(saved.id);
    navigate('/admin/quotes', { replace: true });
  });

  if (loading) return <p className="admin-empty">Loading…</p>;
  if (quoteId && !saved) {
    return (
      <>
        <Link to="/admin/quotes" className="admin-back">← All quotes</Link>
        <p className="admin-error" role="alert">{error || 'Quote not found.'}</p>
      </>
    );
  }

  return (
    <>
      <Link to="/admin/quotes" className="admin-back">← All quotes</Link>
      <div className="admin-title-row">
        <h1>{saved ? `Quote #${saved.id}` : 'New quote'}</h1>
        <span className={`admin-badge quote-${status.id}`}>{status.label}</span>
      </div>
      {saved && (
        <p className="admin-small">
          Started by {saved.created_by}, {formatTime(saved.created_at)}
          {saved.sent_at && ` · Sent ${formatTime(saved.sent_at)} by ${saved.sent_by}`}
        </p>
      )}

      {estimate && (
        <div className="admin-ref">
          <p className="admin-card-meta">From estimate request #{estimate.id}</p>
          <p><strong>{estimate.service}</strong> · {estimate.name} · {formatPhone(estimate.phone)}</p>
          {estimate.message && <p className="admin-ref-message">{estimate.message}</p>}
        </div>
      )}

      {closed && (
        <p className="admin-warning">
          This quote is {saved.status}, so it can't be changed. Reopen it to make changes.
        </p>
      )}

      {/* Disabling the fieldset locks every box inside it at once */}
      {/* Locked while reviewing, so the email shown is the one that gets sent */}
      <fieldset className="admin-quote" disabled={closed || Boolean(busy) || Boolean(review)}>
        <section className="admin-card">
          <h2 className="admin-section-title">Customer</h2>
          <div className="admin-grid">
            <label className="admin-field admin-span">
              <span>Name</span>
              <input value={form.customer_name} onChange={set('customer_name')} maxLength={100} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Phone</span>
              <input type="tel" value={form.customer_phone} onChange={set('customer_phone')} maxLength={30} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Email (needed to email it)</span>
              <input type="email" value={form.customer_email} onChange={set('customer_email')} maxLength={254} autoComplete="off" />
            </label>
            <label className="admin-field admin-span">
              <span>Job address</span>
              <input value={form.customer_address} onChange={set('customer_address')} maxLength={200} autoComplete="off" placeholder="e.g. 1234 Main St, Colorado Springs, CO 80916" />
            </label>
          </div>
        </section>

        <section className="admin-card">
          <label className="admin-field">
            <span>Job description (shows at the top of the quote)</span>
            <textarea
              value={form.job_description}
              onChange={set('job_description')}
              rows={3}
              maxLength={1000}
              placeholder="e.g. Replace the single-car garage door with an insulated steel door and install a new belt-drive opener."
            />
          </label>
        </section>

        <section className="admin-card">
          <h2 className="admin-section-title">Work and prices</h2>
          <div className="admin-lines">
            <div className="admin-line admin-line-head" aria-hidden="true">
              <span>Description</span>
              <span>Price ($)</span>
              <span />
            </div>
            {form.items.map((line, i) => (
              <div className="admin-line" key={line.key}>
                <input
                  aria-label={`Line ${i + 1} description`}
                  value={line.description}
                  onChange={(e) => setLine(line.key, 'description', e.target.value)}
                  placeholder={i === 0 ? 'e.g. 9×7 insulated steel door' : 'Description'}
                  maxLength={200}
                />
                <input
                  aria-label={`Line ${i + 1} price`}
                  value={line.price}
                  onChange={(e) => setLine(line.key, 'price', e.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                />
                <button
                  type="button"
                  className="admin-line-remove"
                  onClick={() => removeLine(line.key)}
                  disabled={form.items.length === 1}
                  aria-label={`Remove line ${i + 1}`}
                >
                  ×
                </button>
                {/* Item warranty from the price list (saved into the warranty when paid in full) */}
                {line.warranty_months > 0 && !(toCents(line.price) < 0) && (
                  <p className="admin-line-warranty">
                    🛡 {warrantyLabel(line.warranty_months)} item warranty
                    <button type="button" onClick={() => setLine(line.key, 'warranty_months', null)} aria-label={`Remove the warranty from line ${i + 1}`}>
                      Remove
                    </button>
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="admin-actions">
            <button type="button" className="admin-button-light" onClick={addLine}>+ Add line</button>
            {!showPicker && (
              <button type="button" className="admin-button-light" onClick={() => setShowPicker(true)}>+ From price list</button>
            )}
            {/* Only military customers get the discount: it's on the quote only after pressing Add */}
            {!showMilitary && !hasMilitary && (
              <button type="button" className="admin-button-light" onClick={() => setShowMilitary(true)}>+ Military discount</button>
            )}
            {!showMilitary && hasMilitary && (
              <>
                <button type="button" className="admin-button-light" onClick={() => setShowMilitary(true)}>Change military discount</button>
                <button type="button" className="admin-link-danger admin-link-inline" onClick={removeMilitary}>Remove military discount</button>
              </>
            )}
          </div>
          {showMilitary && (
            <MilitaryDiscountForm items={form.items} onApply={addMilitary} onCancel={() => setShowMilitary(false)} />
          )}
          {showPicker && <ProductPicker onPick={addProduct} onClose={() => setShowPicker(false)} />}
          <p className="admin-small">For any other discount, add a line with a minus price, like −50.</p>

          <div className="admin-grid admin-grid-3">
            <label className="admin-field">
              <span>Tax % (optional)</span>
              <input value={form.tax_percent} onChange={set('tax_percent')} inputMode="decimal" placeholder="0" />
            </label>
            <label className="admin-field">
              <span>Deposit % (due upon approval)</span>
              <input value={form.deposit_percent} onChange={set('deposit_percent')} inputMode="decimal" placeholder="50" />
            </label>
            <label className="admin-field">
              <span>Valid until</span>
              <input type="date" value={form.valid_until} onChange={set('valid_until')} />
            </label>
          </div>

          <dl className="admin-totals">
            {totals.tax > 0 && (
              <>
                <dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd>
                <dt>Tax ({form.tax_percent}%)</dt><dd>{formatMoney(totals.tax)}</dd>
              </>
            )}
            <dt className="admin-total">Total</dt><dd className="admin-total">{formatMoney(totals.total)}</dd>
            {deposit > 0 && (
              <>
                <dt>{depositPercent}% deposit due upon approval</dt><dd>{formatMoney(deposit)}</dd>
              </>
            )}
          </dl>
        </section>

        <section className="admin-card">
          <label className="admin-field">
            <span>Notes for the customer (warranty, timing…)</span>
            <textarea value={form.notes} onChange={set('notes')} rows={3} maxLength={2000} placeholder="e.g. Includes haul-away of the old door. 1-year labor warranty." />
          </label>
        </section>
      </fieldset>

      {/* Outside the fieldset: payments can be recorded even on an accepted (locked) quote */}
      {saved?.payments && !review && <PaymentsPanel quote={saved} onChange={setSaved} />}

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      {review && (
        <QuoteReview
          review={review}
          canSend={!closed && Boolean(review.to)}
          changed={changed}
          busy={busy === 'send'}
          onSend={send}
          onBack={() => setReview(null)}
        />
      )}

      {text && !review && (
        <div className="admin-confirm admin-text-quote">
          <p>
            <strong>Text to {formatPhone(text.phone)}</strong> · Opens Messages on your phone with this typed. Check it,
            then tap send.
          </p>
          <pre className="admin-text-body">{text.body}</pre>
          <div className="admin-actions">
            <a className="btn btn-primary admin-save" href={toSmsWithBody(text.phone, text.body)}>Open in Messages</a>
            <button type="button" className="admin-button-light" onClick={copyText}>Copy text</button>
            <button type="button" className="admin-button-light" onClick={() => setText(null)}>Done</button>
          </div>
        </div>
      )}

      {/* "Are you sure?" step before deleting */}
      {confirm === 'delete' && (
        <div className="admin-confirm">
          <p>Delete quote #{saved?.id}? This can't be undone.</p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove}>Delete</button>
            <button type="button" className="admin-button-light" onClick={() => setConfirm('')}>Cancel</button>
          </div>
        </div>
      )}

      {!confirm && !review && (
        <div className="admin-actions admin-quote-actions">
          {!closed && (
            <>
              <button type="button" className="admin-button-light" onClick={save} disabled={!changed || Boolean(busy)}>
                {busy === 'save' ? 'Saving…' : saved ? 'Save changes' : 'Save draft'}
              </button>
              <button
                type="button"
                className="btn btn-primary admin-save"
                onClick={openReview}
                disabled={!form.customer_email || Boolean(busy)}
                title={form.customer_email ? '' : "Add the customer's email to send"}
              >
                {busy === 'preview' ? 'Loading…' : saved?.sent_at ? 'Review & send again' : 'Review & send'}
              </button>
              <button
                type="button"
                className="admin-button-light"
                onClick={prepareText}
                disabled={!form.customer_phone || Boolean(busy)}
                title={form.customer_phone ? '' : "Add the customer's phone to text"}
              >
                {busy === 'text' ? 'Getting text ready…' : 'Text quote'}
              </button>
            </>
          )}
          {(!form.customer_email || closed) && (
            <button type="button" className="admin-button-light" onClick={openReview} disabled={Boolean(busy)}>
              Preview email
            </button>
          )}
          {(saved?.status === 'sent' || saved?.status === 'accepted') && (
            <>
              <Link to={`/admin/schedule/new?quote=${saved.id}`} className="admin-button-light">Schedule job</Link>
              <Link to={`/admin/schedule/orders/new?quote=${saved.id}`} className="admin-button-light">Order material</Link>
            </>
          )}
          {/* Any saved quote, any status: invoice while money is owed, receipt (with warranty) once paid in full */}
          {saved && (
            <Link to={`/admin/quotes/${saved.id}/invoice`} className="admin-button-light">
              {saved.total_cents > 0 && saved.balance_cents <= 0 ? 'Receipt' : 'Invoice'}
            </Link>
          )}
          {saved?.status === 'sent' && (
            <>
              <button type="button" className="admin-button-light" onClick={mark('accepted')} disabled={Boolean(busy)}>Mark accepted</button>
              <button type="button" className="admin-button-light" onClick={mark('declined')} disabled={Boolean(busy)}>Mark declined</button>
            </>
          )}
          {closed && (
            <button type="button" className="admin-button-light" onClick={mark('sent')} disabled={Boolean(busy)}>Reopen</button>
          )}
          {(saved?.status === 'draft' || saved?.status === 'declined') && (
            <button type="button" className="admin-link-danger" onClick={() => setConfirm('delete')} disabled={Boolean(busy)}>
              {saved.status === 'draft' ? 'Delete draft' : 'Delete quote'}
            </button>
          )}
        </div>
      )}
    </>
  );
}
