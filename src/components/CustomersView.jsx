import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { hasPermission } from '../data/rbac';
import { formatCurrency, formatCount } from '../services/shopifyService';

export default function CustomersView({ customers, currentUser, currency, globalSearch }) {
  const [search, setSearch] = useState('');
  const canViewFinancials = hasPermission(currentUser, 'view_financials');

  const filtered = useMemo(() => {
    const q = (search || globalSearch || '').trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        (c.customer_name || '').toLowerCase().includes(q) ||
        (c.customer_phone || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, globalSearch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Customers Directory</h1>
          <p className="page-header__subtitle">
            Top repeat buyers and location distribution across your store
          </p>
        </div>
        <div className="status-pill status-pill--info">
          <Users size={13} /> {formatCount(filtered.length)} Active Profiles
        </div>
      </div>

      <div className="surface-card">
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="customers-table-heading">
            Top Customers
          </h2>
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
              placeholder="Search customer, city, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: 200 }}
            />
          </label>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="customers-table-heading">
          <table className="core-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>City</th>
                <th>Orders</th>
                {canViewFinancials && <th>Total Spent</th>}
                <th>Tier</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, idx) => (
                <tr key={c.customer_key || idx}>
                  <td style={{ fontWeight: 700 }}>{c.customer_name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{c.customer_phone || '—'}</td>
                  <td>{c.city || '—'}</td>
                  <td style={{ fontWeight: 600 }}>{c.total_orders}</td>
                  {canViewFinancials && (
                    <td style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                      {formatCurrency(c.total_spent, currency)}
                    </td>
                  )}
                  <td>
                    <span
                      className={`status-pill ${
                        Number(c.total_orders) >= 5 ? 'status-pill--success' : 'status-pill--info'
                      }`}
                    >
                      {Number(c.total_orders) >= 5 ? 'VIP Repeat' : 'Returning'}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={canViewFinancials ? 6 : 5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No matching customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
