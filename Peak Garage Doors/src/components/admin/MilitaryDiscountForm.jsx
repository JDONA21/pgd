import { useState } from 'react';
import { toCents, formatMoney } from '../../utils/money.js';
import { MILITARY_LABEL, isMilitaryLine } from '../../utils/militaryDiscount.js';

/**
 * Works out a military discount line, as a percent (with an optional cap) or a set amount.
 * `items` are the quote's lines; the percent is taken from the lines that aren't discounts.
 * onApply(description, cents) adds the line, as a minus amount.
 */
export default function MilitaryDiscountForm({ items, onApply, onCancel }) {
  const [mode, setMode] = useState('percent'); // 'percent' or 'amount'
  const [value, setValue] = useState('10');
  const [cap, setCap] = useState('');

  // What the percent applies to: every line that costs something, except an old military line
  const base = items
    .filter((line) => !isMilitaryLine(line))
    .reduce((sum, line) => sum + Math.max(toCents(line.price) ?? 0, 0), 0);

  let amount = null;
  let description = MILITARY_LABEL;
  if (mode === 'percent') {
    const percent = Number(value);
    if (value !== '' && Number.isFinite(percent) && percent > 0 && percent <= 100) {
      amount = Math.round((base * percent) / 100);
      description = `${MILITARY_LABEL} (${percent}%)`;
      const capCents = cap === '' ? null : toCents(cap);
      if (capCents !== null && capCents > 0 && amount > capCents) {
        amount = capCents;
        description = `${MILITARY_LABEL} (${percent}%, up to ${formatMoney(capCents)})`;
      }
    }
  } else {
    const cents = toCents(value);
    if (cents !== null && cents > 0) amount = Math.min(cents, base);
  }
  const ready = amount !== null && amount > 0;

  return (
    <div className="admin-mil">
      <div className="admin-mil-modes" role="radiogroup" aria-label="Discount type">
        {[
          ['percent', 'Percent %'],
          ['amount', 'Amount $'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mode === id}
            className={`admin-tab${mode === id ? ' active' : ''}`}
            onClick={() => {
              setMode(id);
              setValue(id === 'percent' ? '10' : '');
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="admin-grid">
        <label className="admin-field">
          <span>{mode === 'percent' ? 'Percent off' : 'Amount off ($)'}</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" placeholder={mode === 'percent' ? '10' : '100'} />
        </label>
        {mode === 'percent' && (
          <label className="admin-field">
            <span>Max $ (optional cap)</span>
            <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="decimal" placeholder="No cap" />
          </label>
        )}
      </div>

      <p className="admin-small">
        {base === 0
          ? 'Add the prices first; the discount is worked out from them.'
          : ready
            ? <>Adds <strong>{description}: −{formatMoney(amount)}</strong> (from {formatMoney(base)} of work).</>
            : 'Enter how much to take off.'}
      </p>

      <div className="admin-actions">
        <button type="button" className="btn btn-primary admin-save" disabled={!ready} onClick={() => onApply(description, amount)}>
          Add discount
        </button>
        <button type="button" className="admin-button-light" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
