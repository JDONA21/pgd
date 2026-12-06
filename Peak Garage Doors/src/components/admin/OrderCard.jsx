import { useState } from 'react';
import { Link } from 'react-router';
import { orderStatuses } from '../../data/orderStatuses.js';
import { today, formatDay } from '../../utils/dates.js';

/**
 * A material order on the schedule, shown on the day it's expected.
 * Full card (phone list, Arriving soon box) has a status menu; compact (week grid) opens it.
 */
export default function OrderCard({ order, compact = false, showDate = false, onStatus }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const late = order.status === 'ordered' && order.expected_date < today();

  if (compact) {
    return (
      <Link to={`/admin/schedule/orders/${order.id}`} className={`admin-order-mini order-${order.status}${late ? ' is-late' : ''}`}>
        <span className="admin-order-tag">
          📦 {late ? 'Late' : order.status === 'ordered' ? 'Arriving' : orderStatuses.find((st) => st.id === order.status)?.label}
        </span>
        <strong>{order.item}</strong>
        {order.customer_name && <span className="admin-small">{order.customer_name}</span>}
      </Link>
    );
  }

  const changeStatus = async (status) => {
    setSaving(true);
    setError('');
    try {
      await onStatus(order.id, status);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`admin-card admin-order order-${order.status}${late ? ' is-late' : ''}`}>
      <div className="admin-card-top">
        <div>
          <p className="admin-order-tag">
            📦 Material{' '}
            {late
              ? `· late (expected ${formatDay(order.expected_date)})`
              : order.status !== 'ordered'
                ? `· ${orderStatuses.find((st) => st.id === order.status)?.label.toLowerCase()}`
                : showDate
                  ? `· arriving ${formatDay(order.expected_date)}`
                  : 'arriving'}
          </p>
          <h3 className="admin-card-name">{order.item}</h3>
          <p className="admin-small">
            {[order.customer_name && `For ${order.customer_name}`, order.supplier, order.order_number && `#${order.order_number}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <label className="admin-status">
          <span className="admin-sr-only">Status for {order.item}</span>
          <select value={order.status} disabled={saving} onChange={(e) => changeStatus(e.target.value)}>
            {orderStatuses.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>
      {order.notes && <p className="admin-small admin-job-notes">Note: {order.notes}</p>}
      <div className="admin-card-bottom">
        <p className="admin-small">
          {order.quote_id ? <Link to={`/admin/quotes/${order.quote_id}`}>Quote #{order.quote_id}</Link> : null}
        </p>
        <Link to={`/admin/schedule/orders/${order.id}`} className="admin-button-light">Edit</Link>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </li>
  );
}
