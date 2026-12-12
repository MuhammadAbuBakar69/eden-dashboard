import React, { useMemo, useState } from 'react';
import { Search, PlusCircle, Box } from 'lucide-react';
import { hasPermission } from '../data/rbac';
import { formatCurrency, formatCount } from '../services/shopifyService';
import ModalDialog from './ModalDialog';

export default function ProductsView({
  products,
  currentUser,
  currency,
  globalSearch,
  onAddProduct,
  onToggleProductSelect
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Smartphones');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');

  const canViewFinancials = hasPermission(currentUser, 'view_financials');
  const canManageProducts = hasPermission(currentUser, 'manage_products');

  const filtered = useMemo(() => {
    const q = (search || globalSearch || '').trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !(p.category || '').toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [products, search, globalSearch, statusFilter]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const p = Number(price || 0);
    const s = Number(stock || 0);
    onAddProduct({
      id: `prod-${Date.now()}`,
      name: name.trim(),
      category,
      price: p,
      stock: s,
      revenue: p * Math.max(1, Math.round(s * 0.25)),
      unitsSold: Math.max(12, Math.round(s * 0.2)),
      status: s === 0 ? 'Out of Stock' : s < 35 ? 'Low Stock' : 'In Stock',
      selected: false
    });
    setName('');
    setPrice('');
    setStock('');
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Products &amp; Inventory</h1>
          <p className="page-header__subtitle">
            Monitor stock availability, units sold, and top-performing catalog items
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="status-pill status-pill--info">
            <Box size={13} /> {formatCount(filtered.length)} SKUs
          </span>
          {canManageProducts && (
            <button type="button" className="btn-emerald" onClick={() => setModalOpen(true)}>
              <span>Add New Product</span>
              <PlusCircle size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="surface-card">
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="products-page-heading">
            Product Catalog
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: '#F8FAFC',
                border: '1px solid var(--border-default)',
                borderRadius: 9,
                padding: '6px 10px'
              }}
            >
              <Search size={13} color="#94A3B8" />
              <input
                type="search"
                placeholder="Search Product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: 170 }}
              />
            </label>

            <select
              aria-label="Filter products by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5, background: '#FFFFFF' }}
            >
              <option value="all">All Status</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="products-page-heading">
          <table className="core-table">
            <thead>
              <tr>
                <th style={{ width: 42 }}>
                  <span className="sr-only">Select</span>
                </th>
                <th>Product</th>
                <th>Category</th>
                {canViewFinancials && <th>Price</th>}
                <th>Stock</th>
                <th>Units Sold</th>
                {canViewFinancials && <th>Revenue</th>}
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const pill =
                  item.status === 'In Stock'
                    ? 'status-pill--success'
                    : item.status === 'Low Stock'
                    ? 'status-pill--warning'
                    : 'status-pill--danger';
                return (
                  <tr key={item.id} className={item.selected ? 'is-selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        className="core-checkbox"
                        checked={Boolean(item.selected)}
                        onChange={() => onToggleProductSelect(item.id)}
                        aria-label={`Select ${item.name}`}
                      />
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{item.category || 'General'}</td>
                    {canViewFinancials && <td>{formatCurrency(item.price, currency)}</td>}
                    <td>{formatCount(item.stock)}</td>
                    <td style={{ fontWeight: 600 }}>{formatCount(item.unitsSold)}</td>
                    {canViewFinancials && (
                      <td style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                        {formatCurrency(item.revenue, currency)}
                      </td>
                    )}
                    <td>
                      <span className={`status-pill ${pill}`}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                        {item.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="products-add-title"
        title="Add New Product"
        subtitle="Create a product entry in your store catalog"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="pv-name" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
              Product Title
            </label>
            <input
              id="pv-name"
              type="text"
              required
              autofocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sony DualSense Edge Controller"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="pv-cat" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Category
              </label>
              <select
                id="pv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13, background: '#FFFFFF' }}
              >
                <option value="Smartphones">Smartphones</option>
                <option value="Laptops">Laptops</option>
                <option value="Smart TVs">Smart TVs</option>
                <option value="Gaming">Gaming</option>
              </select>
            </div>

            <div>
              <label htmlFor="pv-price" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Price ({currency})
              </label>
              <input
                id="pv-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="199.99"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pv-stock" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
              Stock Quantity
            </label>
            <input
              id="pv-stock"
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="85"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn-outline" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-emerald">
              Add Product
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
