import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { orderStatuses } from '../../data/orderStatuses.js';
import {
  getOrder,
  getQuote,
  getJob,
  createOrder,
  saveOrder,
  setOrderStatus,
  deleteOrder,
} from '../../services/admin.js';
import { today, weekStart, formatDay, formatTime } from '../../utils/dates.js';

// /admin/schedule/orders/new               a new material order (?date= sets the arrival day)
// /admin/schedule/orders/new?quote=12      filled in from quote #12
// /admin/schedule/orders/new?job=8         filled in from job #8
// /admin/schedule/orders/3                 edit order #3
export default function OrderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const from = {
    quote: !id && params.get('quote') ? Number(params.get('quote')) : null,
    job: !id && params.get('job') ? Number(params.get('job')) : null,
    date: params.get('date'),
  };
  return <OrderForm key={id || `new-${from.quote}-${from.job}-${from.date}`} orderId={id ? Number(id) : null} from={from} />;
}

const blank = (from) => ({
  quote_id: from.quote,
  job_id: from.job,
  customer_name: '',
  item: '',
  supplier: '',
  order_number: '',
  ordered_date: today(),
  expected_date: from.date || '',
  notes: '',
});

const toForm = (order) =>
  Object.fromEntries(Object.entries(blank({})).map(([key]) => [key, order[key] ?? '']));

function OrderForm({ orderId, from }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => blank(from));
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId || from.quote || from.job));
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    let load = null;
    if (orderId) {
      load = getOrder(orderId).then(({ order }) => {
        if (!current) return;
        setSaved(order);
        setForm(toForm(order));
      });
    } else if (from.quote) {
      load = getQuote(from.quote).then(({ quote }) => {
        if (!current) return;
        setForm((f) => ({
          ...f,
          customer_name: quote.customer_name,
          // The quote's priced lines are usually what gets ordered
          item: quote.items.filter((i) => i.price_cents > 0).map((i) => i.description).join(', '),
        }));
      });
    } else if (from.job) {
      load = getJob(from.job).then(({ job }) => {
        if (!current) return;
        setForm((f) => ({ ...f, quote_id: job.quote_id, customer_name: job.customer_name, item: job.work || '' }));
      });
    }
    load
      ?.catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [orderId, from.quote, from.job]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const backToSchedule = (date, notice) =>
    navigate(`/admin/schedule?week=${weekStart(date)}`, { state: notice ? { notice } : undefined });

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const { order } = saved ? await saveOrder(saved.id, form) : await createOrder(form);
      backToSchedule(order.expected_date, `${saved ? 'Saved' : 'Added'}: ${order.item}, arriving ${formatDay(order.expected_date)}.`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteOrder(saved.id);
      backToSchedule(saved.expected_date, `Deleted the order for ${saved.item}.`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (loading) return <p className="admin-empty">Loading…</p>;
  if (orderId && !saved) {
    return (
      <>
        <Link to="/admin/schedule" className="admin-back">← Schedule</Link>
        <p className="admin-error" role="alert">{error || 'Order not found.'}</p>
      </>
    );
  }

  return (
    <>
      <Link to={`/admin/schedule?week=${weekStart(form.expected_date || today())}`} className="admin-back">← Schedule</Link>
      <div className="admin-title-row">
        <h1>{saved ? 'Material order' : 'Add material order'}</h1>
      </div>
      {saved && (
        <p className="admin-small">
          Added by {saved.created_by}, {formatTime(saved.created_at)}
          {saved.updated_by && ` · Updated by ${saved.updated_by}, ${formatTime(saved.updated_at)}`}
        </p>
      )}
      {form.quote_id && (
        <p className="admin-small">For <Link to={`/admin/quotes/${form.quote_id}`}>quote #{form.quote_id}</Link></p>
      )}

      <fieldset className="admin-quote" disabled={busy}>
        <section className="admin-card">
          <h2 className="admin-section-title">What and when</h2>
          <div className="admin-grid">
            <label className="admin-field admin-span">
              <span>What was ordered</span>
              <textarea value={form.item} onChange={set('item')} rows={2} maxLength={300} placeholder="e.g. Clopay 9×7 Gallery steel door, white, with windows" />
            </label>
            <label className="admin-field">
              <span>Ordered on</span>
              <input type="date" value={form.ordered_date} onChange={set('ordered_date')} />
            </label>
            <label className="admin-field">
              <span>Expected to arrive</span>
              <input type="date" value={form.expected_date} onChange={set('expected_date')} />
            </label>
            {saved && (
              <label className="admin-field">
                <span>Status</span>
                <select
                  value={saved.status}
                  onChange={(e) => {
                    setError('');
                    setOrderStatus(saved.id, e.target.value)
                      .then(({ order }) => setSaved(order))
                      .catch((err) => setError(err.message));
                  }}
                >
                  {orderStatuses.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </section>

        <section className="admin-card">
          <h2 className="admin-section-title">Supplier and customer</h2>
          <div className="admin-grid">
            <label className="admin-field">
              <span>Supplier / pickup at</span>
              <input value={form.supplier} onChange={set('supplier')} maxLength={150} placeholder="e.g. ABC Supply, Nevada Ave" />
            </label>
            <label className="admin-field">
              <span>Order or PO number</span>
              <input value={form.order_number} onChange={set('order_number')} maxLength={60} />
            </label>
            <label className="admin-field admin-span">
              <span>For customer (leave empty for shop stock)</span>
              <input value={form.customer_name} onChange={set('customer_name')} maxLength={100} autoComplete="off" />
            </label>
            <label className="admin-field admin-span">
              <span>Notes</span>
              <textarea value={form.notes} onChange={set('notes')} rows={2} maxLength={2000} placeholder="e.g. Call before pickup, needs the trailer" />
            </label>
          </div>
        </section>
      </fieldset>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {confirmDelete ? (
        <div className="admin-confirm">
          <p>Delete this order? This can't be undone.</p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove} disabled={busy}>Delete</button>
            <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="admin-actions admin-quote-actions">
          <button type="button" className="btn btn-primary admin-save" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : saved ? 'Save changes' : 'Add to schedule'}
          </button>
          {saved && (
            <button type="button" className="admin-link-danger" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete order</button>
          )}
        </div>
      )}
    </>
  );
}
