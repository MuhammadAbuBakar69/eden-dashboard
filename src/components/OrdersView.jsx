import React, { useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Download,
  Database
} from 'lucide-react';
import { hasPermission } from '../data/rbac';
import {
  formatCurrency,
  formatPKDate,
  getOrderFinancials,
  searchOrdersInSupabase,
  toPKDateISO
} from '../services/shopifyService';
import ModalDialog from './ModalDialog';

export default function OrdersView({
  orders,
  storeTotalOrders,
  filteredTotalOrders,
  currentUser,
  currency,
  globalSearch,
  datePreset,
  startDate,
  endDate,
  onApplyDatePreset,
  onSetStartDate,
  onSetEndDate,
  onLoadMoreOrders,
  loadingOrders,
  onUpdateOrderStatus,
  onExportOrders
}) {
  const [search, setSearch] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('');
  const [page, setPage] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [remoteResults, setRemoteResults] = useState(null);
  const [searchingRemote, setSearchingRemote] = useState(false);

  const PAGE_SIZE = 20;
  const canManageOrders = hasPermission(currentUser, 'manage_orders');
  const canViewFinancials = hasPermission(currentUser, 'view_financials');
  const canExport = hasPermission(currentUser, 'export_data');

  const activeSource = remoteResults !== null ? remoteResults : orders;

  const uniqueCities = useMemo(() => {
    const map = new Map();
    activeSource.forEach((o) => {
      if (o.customer_city) {
        const clean = o.customer_city.trim();
        if (clean) {
          const title = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
          map.set(title.toLowerCase(), title);
        }
      }
    });
    return Array.from(map.values()).sort();
  }, [activeSource]);

  const filteredOrders = useMemo(() => {
    const q = (search || globalSearch || '').trim().toLowerCase();
    return activeSource.filter((o) => {
      // Strict Pakistan Standard Time date guard so out-of-range dates never leak
      if (startDate || endDate) {
        const orderPK = o.created_at ? toPKDateISO(o.created_at) : '';
        if (startDate && (!orderPK || orderPK < startDate)) return false;
        if (endDate && (!orderPK || orderPK > endDate)) return false;
      }

      if (q) {
        const cleanQ = q.replace(/^#/, '');
        const match =
          String(o.order_number || '').toLowerCase().includes(cleanQ) ||
          (o.customer_name || '').toLowerCase().includes(q) ||
          (o.customer_phone || '').toLowerCase().includes(q) ||
          (o.products_summary || '').toLowerCase().includes(q) ||
          (o.customer_city || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (provinceFilter) {
        const prov = (o.shipping_address?.province || o.full_address || '').toLowerCase();
        if (!prov.includes(provinceFilter.toLowerCase())) return false;
      }
      if (cityFilter) {
        if ((o.customer_city || '').trim().toLowerCase() !== cityFilter.toLowerCase()) return false;
      }
      if (paymentFilter === 'COD' && o.financial_status !== 'pending') return false;
      if (paymentFilter === 'CC' && o.financial_status !== 'paid') return false;
      if (fulfillmentFilter && (o.fulfillment_status || 'unfulfilled') !== fulfillmentFilter) return false;
      return true;
    });
  }, [activeSource, startDate, endDate, search, globalSearch, provinceFilter, cityFilter, paymentFilter, fulfillmentFilter]);

  const paginatedOrders = useMemo(() => {
    const start = page * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, page]);

  const handleSearchAllSupabase = async () => {
    setSearchingRemote(true);
    try {
      const results = await searchOrdersInSupabase({
        query: search || globalSearch,
        province: provinceFilter,
        city: cityFilter,
        payment: paymentFilter,
        fulfillment: fulfillmentFilter,
        startDate,
        endDate,
        limit: 200
      });
      setRemoteResults(results);
      setPage(0);
    } catch {
      // Fall back to local results silently
    } finally {
      setSearchingRemote(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setProvinceFilter('');
    setCityFilter('');
    setPaymentFilter('');
    setFulfillmentFilter('');
    setRemoteResults(null);
    onApplyDatePreset('all');
    setPage(0);
  };

  const selectedFin = selectedOrder ? getOrderFinancials(selectedOrder) : null;

  const badgeClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'paid' || s === 'fulfilled') return 'status-pill--success';
    if (s === 'cancelled' || s === 'voided') return 'status-pill--danger';
    return 'status-pill--warning';
  };

  const totalStoreCount = Number(storeTotalOrders || orders.length);
  const matchingCount = Number(filteredTotalOrders || filteredOrders.length);
  const isDateFiltered = Boolean(startDate || endDate);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Orders Management</h1>
          <p className="page-header__subtitle">
            {remoteResults !== null
              ? `Showing ${filteredOrders.length} live Supabase search matches across ${totalStoreCount.toLocaleString()} store orders`
              : isDateFiltered
              ? `Showing ${filteredOrders.length} of ${matchingCount.toLocaleString()} matching orders (${startDate === endDate ? startDate : `${startDate || '...'} to ${endDate || '...'}`} PKT)`
              : `Showing ${filteredOrders.length} of ${orders.length} latest loaded (${totalStoreCount.toLocaleString()} total in Supabase)`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-outline"
            onClick={handleSearchAllSupabase}
            disabled={searchingRemote}
            title="Query matching orders directly in Supabase"
          >
            <Database size={14} />
            {searchingRemote ? 'Searching...' : 'Search All Supabase Orders'}
          </button>
          {canExport && (
            <button type="button" className="btn-emerald" onClick={() => onExportOrders(filteredOrders)}>
              <Download size={14} /> Export Orders CSV
            </button>
          )}
        </div>
      </div>

      {/* Date presets bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' }
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setRemoteResults(null);
                onApplyDatePreset(p.id);
                setPage(0);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: datePreset === p.id ? '1px solid var(--emerald)' : '1px solid var(--border-default)',
                background: datePreset === p.id ? 'var(--emerald-soft)' : '#FFFFFF',
                color: datePreset === p.id ? 'var(--emerald)' : 'var(--text-secondary)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#FFFFFF',
            padding: '6px 11px',
            borderRadius: 9,
            border: '1px solid var(--border-default)'
          }}
        >
          <Calendar size={14} color="#64748B" />
          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => {
              setRemoteResults(null);
              onSetStartDate(e.target.value);
              setPage(0);
            }}
            style={{ border: 'none', fontSize: 12, color: 'var(--text-primary)', outline: 'none' }}
          />
          <span style={{ color: '#94A3B8', fontSize: 11.5 }}>to</span>
          <input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => {
              setRemoteResults(null);
              onSetEndDate(e.target.value);
              setPage(0);
            }}
            style={{ border: 'none', fontSize: 12, color: 'var(--text-primary)', outline: 'none' }}
          />
        </div>
      </div>

      {/* Main Orders Surface Card */}
      <div className="surface-card" style={{ padding: '16px 18px' }}>
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="orders-table-heading">
            Order List
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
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
                placeholder="Order #, Name, Phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearchAllSupabase();
                }}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: 160 }}
              />
            </label>

            <select
              aria-label="Filter by province"
              value={provinceFilter}
              onChange={(e) => {
                setProvinceFilter(e.target.value);
                setPage(0);
              }}
              style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12, background: '#FFFFFF' }}
            >
              <option value="">All Provinces</option>
              <option value="Punjab">Punjab</option>
              <option value="Sindh">Sindh</option>
              <option value="Khyber">KPK</option>
              <option value="Balochistan">Balochistan</option>
              <option value="Islamabad">Islamabad</option>
            </select>

            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(0);
              }}
              style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12, background: '#FFFFFF', maxWidth: 145 }}
            >
              <option value="">All Cities</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment status"
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(0);
              }}
              style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12, background: '#FFFFFF' }}
            >
              <option value="">All Payments</option>
              <option value="COD">COD (Pending)</option>
              <option value="CC">CC / Online Paid</option>
            </select>

            <select
              aria-label="Filter by delivery status"
              value={fulfillmentFilter}
              onChange={(e) => {
                setFulfillmentFilter(e.target.value);
                setPage(0);
              }}
              style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12, background: '#FFFFFF' }}
            >
              <option value="">All Delivery</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="unfulfilled">Unfulfilled</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="btn-outline"
              style={{ color: '#DC2626', borderColor: '#FECACA', background: '#FEF2F2', padding: '6px 10px', fontSize: 12 }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="orders-table-heading">
          <table className="core-table" style={{ fontSize: 12.5 }}>
            <thead>
              <tr>
                <th style={{ padding: '10px 10px' }}>Order #</th>
                <th style={{ padding: '10px 10px' }}>Date (PKT)</th>
                <th style={{ padding: '10px 10px' }}>Customer</th>
                <th style={{ padding: '10px 10px' }}>City</th>
                <th style={{ padding: '10px 10px' }}>Products</th>
                {canViewFinancials && <th style={{ padding: '10px 10px' }}>Total</th>}
                <th style={{ padding: '10px 10px' }}>Payment</th>
                <th style={{ padding: '10px 10px' }}>Delivery</th>
                {canManageOrders && <th style={{ padding: '10px 10px' }}>Action</th>}
              </tr>
            </thead>
            <tbody>
              {paginatedOrders.map((order) => {
                const fin = getOrderFinancials(order);
                const isFulfilled = (order.fulfillment_status || 'unfulfilled') === 'fulfilled';
                return (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td style={{ padding: '10px 10px', fontWeight: 700, color: 'var(--emerald)', whiteSpace: 'nowrap' }}>
                      #{order.order_number}
                    </td>
                    <td style={{ padding: '10px 10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatPKDate(order.created_at)}
                    </td>
                    <td style={{ padding: '10px 10px', maxWidth: 145 }}>
                      <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {order.customer_name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {order.customer_phone || 'No phone'}
                      </div>
                    </td>
                    <td style={{ padding: '10px 10px', fontWeight: 500, whiteSpace: 'nowrap', maxWidth: 105, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {order.customer_city || '—'}
                    </td>
                    <td
                      style={{
                        padding: '10px 10px',
                        maxWidth: 175,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        color: 'var(--text-secondary)'
                      }}
                      title={order.products_summary || ''}
                    >
                      {order.products_summary || 'View items'}
                    </td>
                    {canViewFinancials && (
                      <td style={{ padding: '10px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        <div>{formatCurrency(fin.total, currency)}</div>
                        {(fin.shipping > 0 || fin.discount > 0) && (
                          <div style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                            {fin.shipping > 0 ? `Ship ${formatCurrency(fin.shipping, currency)}` : ''}
                            {fin.discount > 0 ? ` · -${formatCurrency(fin.discount, currency)}` : ''}
                          </div>
                        )}
                      </td>
                    )}
                    <td style={{ padding: '10px 10px' }}>
                      <span className={`status-pill ${badgeClass(order.financial_status)}`}>
                        {order.financial_status === 'pending' ? 'COD' : order.financial_status}
                      </span>
                    </td>
                    <td style={{ padding: '10px 10px' }}>
                      <span className={`status-pill ${badgeClass(order.fulfillment_status)}`}>
                        {order.fulfillment_status || 'unfulfilled'}
                      </span>
                    </td>
                    {canManageOrders && (
                      <td style={{ padding: '10px 10px' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px', fontSize: 11 }}
                          onClick={() =>
                            onUpdateOrderStatus(order.id, {
                              fulfillment_status: isFulfilled ? 'unfulfilled' : 'fulfilled'
                            })
                          }
                        >
                          {isFulfilled ? (
                            <>
                              <Clock size={11} /> Pending
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={11} color="#0A8754" /> Fulfill
                            </>
                          )}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}

              {paginatedOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={canViewFinancials ? 9 : 8}
                    style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}
                  >
                    {loadingOrders ? 'Loading orders...' : 'No orders match your current filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid #F1F5F9',
            fontSize: 12.5,
            color: 'var(--text-muted)'
          }}
        >
          <div>
            Showing <strong>{filteredOrders.length === 0 ? 0 : page * PAGE_SIZE + 1}</strong> to{' '}
            <strong>{Math.min((page + 1) * PAGE_SIZE, filteredOrders.length)}</strong> of{' '}
            <strong>{filteredOrders.length}</strong> loaded orders
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {remoteResults === null && orders.length < matchingCount && (
              <button
                type="button"
                className="btn-outline"
                disabled={loadingOrders}
                onClick={onLoadMoreOrders}
              >
                {loadingOrders ? 'Loading...' : `Load +1,000 More (${(matchingCount - orders.length).toLocaleString()} remaining)`}
              </button>
            )}
            <button
              type="button"
              className="btn-outline"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="btn-outline"
              disabled={(page + 1) * PAGE_SIZE >= filteredOrders.length}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Order Detail Dialog */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        titleId="order-detail-title"
        title={selectedOrder ? `Order #${selectedOrder.order_number}` : 'Order'}
        subtitle={
          selectedOrder?.created_at
            ? `${new Date(selectedOrder.created_at).toLocaleString('en-US', { timeZone: 'Asia/Karachi' })} PKT`
            : undefined
        }
        badge={
          selectedOrder && (
            <span className={`status-pill ${badgeClass(selectedOrder.fulfillment_status)}`}>
              {selectedOrder.fulfillment_status || 'unfulfilled'}
            </span>
          )
        }
        footer={
          selectedOrder && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {canViewFinancials && selectedFin && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--text-muted)' }}>
                    <span>Items Subtotal</span>
                    <span>{formatCurrency(selectedFin.subtotal, currency)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--text-muted)' }}>
                    <span>Shipping Charges</span>
                    <span>{selectedFin.shipping > 0 ? formatCurrency(selectedFin.shipping, currency) : 'Free'}</span>
                  </div>
                  {selectedFin.discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#DC2626', fontWeight: 600 }}>
                      <span>Discount Applied</span>
                      <span>-{formatCurrency(selectedFin.discount, currency)}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px dashed var(--border-strong)'
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>Total Order Amount</span>
                    <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--emerald)' }}>
                      {formatCurrency(selectedFin.total, currency)}
                    </span>
                  </div>
                </>
              )}

              {canManageOrders && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      const nextPay =
                        selectedOrder.financial_status === 'paid' ? 'pending' : 'paid';
                      onUpdateOrderStatus(selectedOrder.id, { financial_status: nextPay });
                      setSelectedOrder({ ...selectedOrder, financial_status: nextPay });
                    }}
                  >
                    {selectedOrder.financial_status === 'paid'
                      ? 'Mark COD Pending'
                      : 'Mark Payment Paid'}
                  </button>
                  <button
                    type="button"
                    className="btn-emerald"
                    onClick={() => {
                      const nextFulfill =
                        (selectedOrder.fulfillment_status || 'unfulfilled') === 'fulfilled'
                          ? 'unfulfilled'
                          : 'fulfilled';
                      onUpdateOrderStatus(selectedOrder.id, { fulfillment_status: nextFulfill });
                      setSelectedOrder({ ...selectedOrder, fulfillment_status: nextFulfill });
                    }}
                  >
                    {(selectedOrder.fulfillment_status || 'unfulfilled') === 'fulfilled'
                      ? 'Revert to Unfulfilled'
                      : 'Mark Order Fulfilled'}
                  </button>
                </div>
              )}
            </div>
          )
        }
      >
        {selectedOrder && (
          <div>
            <div
              style={{
                background: '#F8FAFC',
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--border-subtle)',
                marginBottom: 16,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Customer Details
                </div>
                <div style={{ fontWeight: 700 }}>{selectedOrder.customer_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {selectedOrder.customer_phone || 'No Phone'}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {selectedOrder.customer_email || ''}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Shipping Address
                </div>
                <div style={{ fontWeight: 700 }}>{selectedOrder.customer_city || '—'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {selectedOrder.full_address || 'No address provided'}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Line Items ({(selectedOrder.line_items || []).length})
            </div>
            <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden' }}>
              {(selectedOrder.line_items || []).length > 0 ? (
                selectedOrder.line_items.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      borderBottom: idx < selectedOrder.line_items.length - 1 ? '1px solid #F1F5F9' : 'none'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {item.variant_title ? `Variant: ${item.variant_title} · ` : ''}
                        {item.sku ? `SKU: ${item.sku}` : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      {canViewFinancials && (
                        <div style={{ fontWeight: 700 }}>
                          {formatCurrency(Number(item.price || 0) * Number(item.quantity || 1), currency)}
                        </div>
                      )}
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--emerald)' }}>
                        Qty: {item.quantity}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ padding: 14, color: 'var(--text-secondary)' }}>
                  {selectedOrder.products_summary}
                </div>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
