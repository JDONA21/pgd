import { useEffect, useMemo, useState } from 'react';
import { getProducts } from '../../services/admin.js';
import { productCategories, categoryLabel } from '../../data/productCategories.js';
import { formatMoney } from '../../utils/money.js';
import { warrantyLabel } from '../../data/warranty.js';

/**
 * "+ From price list" on a quote: search the price list and tap an item to add
 * it as a line. Only the name and selling price go on the quote; the cost shown
 * here is just for the team while building it.
 */
export default function ProductPicker({ onPick, onClose }) {
  const [products, setProducts] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');

  useEffect(() => {
    let current = true;
    getProducts()
      .then((data) => current && setProducts(data.products))
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, []);

  const shown = useMemo(() => {
    if (!products) return [];
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const order = productCategories.map((c) => c.id);
    return products
      .filter((p) =>
        words.every((w) => `${p.name} ${p.supplier || ''} ${categoryLabel(p.category)}`.toLowerCase().includes(w)),
      )
      .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  }, [products, search]);

  const pick = (p) => {
    onPick(p);
    setAdded(p.name);
  };

  return (
    <div className="admin-picker">
      <div className="admin-picker-top">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search the price list"
          aria-label="Search the price list"
          autoFocus
        />
        <button type="button" className="admin-button-light" onClick={onClose}>Done</button>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!products && !error && <p className="admin-small">Loading…</p>}
      {products?.length === 0 && (
        <p className="admin-small">The price list is empty. Add items under <strong>Prices</strong> in the menu.</p>
      )}
      {products?.length > 0 && shown.length === 0 && <p className="admin-small">Nothing matches.</p>}
      <ul className="admin-picker-list">
        {shown.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => pick(p)}>
              <span className="admin-picker-name">
                {p.name}
                <small>
                  {categoryLabel(p.category)}
                  {p.warranty_months > 0 && ` · ${warrantyLabel(p.warranty_months)} warranty`}
                  {p.cost_cents != null && ` · cost ${formatMoney(p.cost_cents)}`}
                </small>
              </span>
              <strong>{formatMoney(p.price_cents)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {added && <p className="admin-notice" role="status">Added {added}.</p>}
    </div>
  );
}
