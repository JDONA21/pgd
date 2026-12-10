import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { getProducts, createProduct, saveProduct, deleteProduct, getQuotes } from '../../services/admin.js';
import { productCategories } from '../../data/productCategories.js';
import { formatMoney, centsToInput, toCents } from '../../utils/money.js';
import { profitFor } from '../../utils/profit.js';
import { warrantyOptions, warrantyLabel } from '../../data/warranty.js';

// /admin/prices: the price list. Your cost stays here (team only); quotes
// only get the name and the price you charge.

const blankForm = () => ({ name: '', category: 'doors', supplier: '', cost: '', price: '', warranty_months: '', notes: '' });
const toForm = (p) => ({
  name: p.name,
  category: p.category,
  supplier: p.supplier || '',
  cost: p.cost_cents == null ? '' : centsToInput(p.cost_cents),
  price: centsToInput(p.price_cents),
  warranty_months: p.warranty_months ? String(p.warranty_months) : '',
  notes: p.notes || '',
});

function ProfitLine({ cost, price }) {
  const p = profitFor(cost, price);
  if (!p) return <span className="admin-small">No cost entered</span>;
  return (
    <span className={p.profit < 0 ? 'price-loss' : 'price-profit'}>
      {formatMoney(p.profit)} profit
      {p.margin != null && ` · ${p.margin}% margin`}
      {p.markup != null && ` · ${p.markup}% markup`}
    </span>
  );
}

export default function PricesPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(''); // '' = all
  const [editing, setEditing] = useState(null); // null, 'new', or an item id
  const [form, setForm] = useState(blankForm());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  const [selected, setSelected] = useState([]); // ids checked for a quote, in the order picked
  const [drafts, setDrafts] = useState(null); // draft quotes to add to, while that list is open

  useEffect(() => {
    document.title = 'Price list | Peak Admin';
    let current = true;
    getProducts()
      .then((data) => current && setProducts(data.products))
      .catch((err) => current && setError(err.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, []);

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter(
      (p) =>
        (!category || p.category === category) &&
        words.every((w) => `${p.name} ${p.supplier || ''}`.toLowerCase().includes(w)),
    );
  }, [products, search, category]);

  // ---- Send checked items to a quote ----
  const toggle = (id) => setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const pickedItems = selected.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const pickedTotal = pickedItems.reduce((sum, p) => sum + p.price_cents, 0);
  // Only the name, selling price and warranty travel to the quote, never the cost
  const addItems = () =>
    pickedItems.map((p) => ({ name: p.name, price_cents: p.price_cents, warranty_months: p.warranty_months ?? null }));

  const startQuote = () => navigate('/admin/quotes/new', { state: { addItems: addItems() } });
  const showDrafts = () =>
    run(async () => {
      const { quotes } = await getQuotes('draft');
      setDrafts(quotes);
    });
  const addToDraft = (quoteId) => navigate(`/admin/quotes/${quoteId}`, { state: { addItems: addItems() } });

  const startNew = () => {
    setEditing('new');
    setForm({ ...blankForm(), category: category || 'doors' });
    setConfirmDelete(false);
    setError('');
    setNotice('');
  };
  const startEdit = (p) => {
    setEditing(p.id);
    setForm(toForm(p));
    setConfirmDelete(false);
    setError('');
    setNotice('');
  };
  const close = () => {
    setEditing(null);
    setConfirmDelete(false);
  };
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      if (editing === 'new') {
        const { product } = await createProduct(form);
        setProducts((list) => [...list, product]);
        setNotice(`Added ${product.name}.`);
      } else {
        const { product } = await saveProduct(editing, form);
        setProducts((list) => list.map((p) => (p.id === product.id ? product : p)));
        setNotice(`Saved ${product.name}.`);
      }
      close();
    });
  };

  // "Add to quote" from the edit form: saves any changes first (or creates a new
  // item), then checks the item so the "Start a new quote / Add to a draft" bar shows.
  const editingItem = typeof editing === 'number' ? products.find((p) => p.id === editing) : null;
  const formChanged = editing === 'new' || (editingItem && JSON.stringify(form) !== JSON.stringify(toForm(editingItem)));
  const saveAndPick = () =>
    run(async () => {
      let item = editingItem;
      if (editing === 'new') {
        item = (await createProduct(form)).product;
        setProducts((list) => [...list, item]);
      } else if (formChanged) {
        item = (await saveProduct(editing, form)).product;
        setProducts((list) => list.map((p) => (p.id === item.id ? item : p)));
      }
      setSelected((ids) => (ids.includes(item.id) ? ids : [...ids, item.id]));
      setDrafts(null);
      setNotice(`${item.name} is ready for a quote. Pick more, or choose an option at the bottom.`);
      close();
    });

  const remove = () =>
    run(async () => {
      await deleteProduct(editing);
      setProducts((list) => list.filter((p) => p.id !== editing));
      setNotice('Item removed. Quotes that already used it are not changed.');
      close();
    });

  // Live profit while typing
  const typedCost = form.cost.trim() === '' ? null : toCents(form.cost);
  const typedPrice = toCents(form.price);

  const editor = (
    <form className="admin-card price-form" onSubmit={save}>
      <h2 className="admin-section-title">{editing === 'new' ? 'Add an item' : 'Edit item'}</h2>
      <div className="admin-grid">
        <label className="admin-field admin-span">
          <span>Name (shows on quotes)</span>
          <input value={form.name} onChange={set('name')} maxLength={200} required placeholder="e.g. Amarr Hampton 9×7 insulated steel door, white" />
        </label>
        <label className="admin-field">
          <span>Category</span>
          <select value={form.category} onChange={set('category')}>
            {productCategories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="admin-field">
          <span>Supplier (optional)</span>
          <input value={form.supplier} onChange={set('supplier')} maxLength={100} placeholder="e.g. Amarr, Westwinds" />
        </label>
        <label className="admin-field">
          <span>Your cost ($, team only)</span>
          <input value={form.cost} onChange={set('cost')} inputMode="decimal" placeholder="0.00" />
        </label>
        <label className="admin-field">
          <span>Price you charge ($)</span>
          <input value={form.price} onChange={set('price')} inputMode="decimal" placeholder="0.00" required />
        </label>
        <label className="admin-field">
          <span>Item warranty (added to the customer's warranty)</span>
          <select value={form.warranty_months} onChange={set('warranty_months')}>
            {warrantyOptions.map((o) => <option key={o.months} value={o.months ? String(o.months) : ''}>{o.label}</option>)}
          </select>
        </label>
        <label className="admin-field admin-span">
          <span>Team notes (optional, never on quotes)</span>
          <input value={form.notes} onChange={set('notes')} maxLength={500} placeholder="e.g. 2-week lead time" />
        </label>
      </div>
      {typedPrice != null && (
        <p className="price-live"><ProfitLine cost={typedCost} price={typedPrice} /></p>
      )}
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary admin-save" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="admin-button-light" onClick={saveAndPick} disabled={busy}>
          {formChanged ? 'Save & add to quote' : 'Add to quote'}
        </button>
        <button type="button" className="admin-button-light" onClick={close} disabled={busy}>Cancel</button>
        {editing !== 'new' && !confirmDelete && (
          <button type="button" className="admin-link-danger" onClick={() => setConfirmDelete(true)} disabled={busy}>Remove</button>
        )}
      </div>
      {confirmDelete && (
        <div className="admin-confirm">
          <p>Remove <strong>{form.name}</strong> from the price list? Quotes that already used it stay the same.</p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary admin-save admin-danger" onClick={remove} disabled={busy}>Remove</button>
            <button type="button" className="admin-button-light" onClick={() => setConfirmDelete(false)}>Keep it</button>
          </div>
        </div>
      )}
      {error && <p className="admin-error" role="alert">{error}</p>}
    </form>
  );

  // Group the shown items by category, in the category order above
  const groups = productCategories
    .map((c) => ({ ...c, items: shown.filter((p) => p.category === c.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <div className="admin-title-row">
        <h1>Price list</h1>
        {editing === null && (
          <button type="button" className="btn btn-primary admin-save" onClick={startNew}>+ Add item</button>
        )}
      </div>
      <p className="admin-small">Team only. Your cost never shows on quotes or to customers.</p>

      {editing === 'new' && editor}

      <div className="price-tools">
        <input
          type="search"
          className="price-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or supplier"
          aria-label="Search the price list"
        />
        <div className="admin-tabs" role="group" aria-label="Category">
          {[{ id: '', label: 'All' }, ...productCategories].map((c) => (
            <button
              key={c.id || 'all'}
              type="button"
              aria-pressed={category === c.id}
              className={`admin-tab${category === c.id ? ' active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              {c.label} <span>{c.id ? products.filter((p) => p.category === c.id).length : products.length}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {error && editing === null && <p className="admin-error" role="alert">{error}</p>}

      {loading ? (
        <p className="admin-empty">Loading…</p>
      ) : products.length === 0 ? (
        <p className="admin-empty">No items yet. Click <strong>+ Add item</strong> to start your price list.</p>
      ) : groups.length === 0 ? (
        <p className="admin-empty">Nothing matches.</p>
      ) : (
        groups.map((g) => (
          <section key={g.id} className="price-group">
            <h2 className="price-group-title">{g.label}</h2>
            <ul className="price-list">
              {g.items.map((p) =>
                editing === p.id ? (
                  <li key={p.id} className="price-editing">{editor}</li>
                ) : (
                  <li key={p.id} className={`price-row${selected.includes(p.id) ? ' picked' : ''}`}>
                    <input
                      type="checkbox"
                      className="price-check"
                      checked={selected.includes(p.id)}
                      onChange={() => toggle(p.id)}
                      aria-label={`Add ${p.name} to a quote`}
                    />
                    <div className="price-main">
                      <p className="price-name">{p.name}</p>
                      <p className="admin-small">
                        {p.supplier && `${p.supplier} · `}
                        {p.warranty_months > 0 && `🛡 ${warrantyLabel(p.warranty_months)} warranty · `}
                        <ProfitLine cost={p.cost_cents} price={p.price_cents} />
                      </p>
                      {p.notes && <p className="admin-small">{p.notes}</p>}
                    </div>
                    <div className="price-numbers">
                      <span className="price-cost">Cost {p.cost_cents == null ? '—' : formatMoney(p.cost_cents)}</span>
                      <strong className="price-price">{formatMoney(p.price_cents)}</strong>
                    </div>
                    <button type="button" className="admin-button-light" onClick={() => startEdit(p)} disabled={editing !== null}>
                      Edit
                    </button>
                  </li>
                ),
              )}
            </ul>
          </section>
        ))
      )}
      {selected.length > 0 && (
        <div className="price-quote-bar" role="region" aria-label="Add to a quote">
          <p>
            <strong>{selected.length} item{selected.length === 1 ? '' : 's'}</strong> · {formatMoney(pickedTotal)}
          </p>
          {drafts === null ? (
            <div className="admin-actions">
              <button type="button" className="btn btn-primary admin-save" onClick={startQuote}>Start a new quote</button>
              <button type="button" className="admin-button-light" onClick={showDrafts} disabled={busy}>Add to a draft quote</button>
              <button type="button" className="admin-text-button price-clear" onClick={() => setSelected([])}>Clear</button>
            </div>
          ) : (
            <div className="price-drafts">
              {drafts.length === 0 ? (
                <p className="admin-small">No draft quotes right now.</p>
              ) : (
                <ul>
                  {drafts.map((q) => (
                    <li key={q.id}>
                      <button type="button" onClick={() => addToDraft(q.id)}>
                        <span>#{q.id} · {q.customer_name}</span>
                        <span>{formatMoney(q.total_cents)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="admin-button-light" onClick={() => setDrafts(null)}>Back</button>
            </div>
          )}
        </div>
      )}

      <p className="admin-small price-count">{products.length} item{products.length === 1 ? '' : 's'} in the price list</p>
    </>
  );
}
