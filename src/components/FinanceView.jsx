import React, { useMemo, useState } from 'react';
import {
  CircleDollarSign,
  CreditCard,
  Truck,
  Percent,
  Download,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { formatCurrency, formatCount, formatPKDate, getOrderFinancials } from '../services/shopifyService';
import DateFilterBar from './DateFilterBar';

export default function FinanceView({
  summary,
  orders,
  analyticsData,
  currency,
  globalSearch,
  datePreset,
  startDate,
  endDate,
  availableDateRange,
  filteredCount,
  onApplyDatePreset,
  onSetStartDate,
  onSetEndDate,
  loading,
  onExportFinancials
}) {
  const [txSearch, setTxSearch] = useState('');
  const [txFilter, setTxFilter] = useState('all');

  const financialStats = useMemo(() => {
    let totalDiscounts = 0;
    let totalShipping = 0;
    orders.forEach((o) => {
      const fin = getOrderFinancials(o);
      totalDiscounts += fin.discount;
      totalShipping += fin.shipping;
    });

    const netRev = Number(summary.net_revenue || 0);
    const codRev = Number(summary.cod_revenue || 0);
    const ccRev = Number(summary.cc_revenue || 0);

    return { netRev, codRev, ccRev, totalDiscounts, totalShipping };
  }, [orders, summary]);

  const paymentSplitData = useMemo(() => {
    const raw = [
      { name: 'Online / Card Paid', value: Number(summary.cc_orders || 0), color: '#0A8754' },
      { name: 'COD (Pending)', value: Number(summary.cod_orders || 0), color: '#3B5BDB' },
      { name: 'Cancelled', value: Number(summary.cancelled_orders || 0), color: '#EF4444' }
    ].filter((d) => d.value > 0);

    if (raw.length === 0) {
      return [
        { name: 'Online / Card Paid', value: 184, color: '#0A8754' },
        { name: 'COD (Pending)', value: 89, color: '#3B5BDB' },
        { name: 'Cancelled', value: 14, color: '#EF4444' }
      ];
    }
    return raw;
  }, [summary]);

  const transactions = useMemo(() => {
    const q = (txSearch || globalSearch || '').trim().toLowerCase();
    return orders
      .map((o) => {
        const fin = getOrderFinancials(o);
        const channel = o.financial_status === 'paid' ? 'Card / Online' : 'Cash on Delivery';
        const fee = o.financial_status === 'paid' ? Number((fin.total * 0.025).toFixed(2)) : 0;
        const net = o.financial_status === 'cancelled' ? 0 : Math.max(0, fin.total - fee);
        return {
          id: `TX-${o.order_number || o.id}`,
          orderNumber: o.order_number,
          date: o.created_at,
          customer: o.customer_name,
          channel,
          gross: fin.total,
          shipping: fin.shipping,
          discount: fin.discount,
          fee,
          net,
          status: o.financial_status || 'pending'
        };
      })
      .filter((tx) => {
        if (q) {
          const match =
            tx.id.toLowerCase().includes(q) ||
            String(tx.orderNumber).includes(q) ||
            (tx.customer || '').toLowerCase().includes(q);
          if (!match) return false;
        }
        if (txFilter === 'paid' && tx.status !== 'paid') return false;
        if (txFilter === 'pending' && tx.status !== 'pending') return false;
        if (txFilter === 'cancelled' && tx.status !== 'cancelled') return false;
        return true;
      });
  }, [orders, txSearch, globalSearch, txFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Financial Information &amp; Transactions</h1>
          <p className="page-header__subtitle">
            Complete revenue breakdown, income vs. expense performance, payouts, and transaction ledger
          </p>
        </div>

        <button
          type="button"
          className="btn-emerald"
          onClick={() => onExportFinancials(transactions)}
        >
          <Download size={14} /> Export Financial Ledger
        </button>
      </div>

      <DateFilterBar
        datePreset={datePreset}
        startDate={startDate}
        endDate={endDate}
        availableDateRange={availableDateRange}
        filteredCount={filteredCount}
        onApplyPreset={onApplyDatePreset}
        onStartDateChange={onSetStartDate}
        onEndDateChange={onSetEndDate}
        loading={loading}
      />

      {/* Financial KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-card--revenue">
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">Net Sales Revenue</span>
            <div className="kpi-card__icon-box">
              <CircleDollarSign size={18} color="#2F4898" />
            </div>
          </div>
          <div className="kpi-card__value">{formatCurrency(financialStats.netRev, currency, true)}</div>
          <div className="kpi-card__delta">Exact: {formatCurrency(financialStats.netRev, currency)}</div>
        </div>

        <div className="kpi-card kpi-card--orders">
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">Online / Card Settled</span>
            <div className="kpi-card__icon-box">
              <CreditCard size={18} color="#0A8754" />
            </div>
          </div>
          <div className="kpi-card__value">{formatCurrency(financialStats.ccRev, currency, true)}</div>
          <div className="kpi-card__delta">{formatCount(summary.cc_orders || 0)} paid orders</div>
        </div>

        <div className="kpi-card kpi-card--customers">
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">COD Receivables &amp; Discounts</span>
            <div className="kpi-card__icon-box">
              <Truck size={18} color="#3B5284" />
            </div>
          </div>
          <div className="kpi-card__value">{formatCurrency(financialStats.codRev, currency, true)}</div>
          <div className="kpi-card__delta" style={{ color: '#475569' }}>
            <Percent size={11} style={{ verticalAlign: 'middle' }} /> Discounts:{' '}
            {formatCurrency(financialStats.totalDiscounts, currency)}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="analytics-grid">
        <div className="surface-card">
          <div className="surface-card__header">
            <div>
              <h2 className="surface-card__title">Revenue vs. Orders Trend</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                Store sales revenue compared against order volume over the selected period
              </p>
            </div>
          </div>

          <div style={{ width: '100%', height: 230 }}>
            <ResponsiveContainer>
              <AreaChart data={analyticsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="finRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0A8754" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0A8754" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="finOrd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B5BDB" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#3B5BDB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11.5, fill: '#94A3B8' }} />
                <YAxis
                  yAxisId="rev"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                  width={65}
                />
                <YAxis yAxisId="ord" orientation="right" hide domain={[0, 'dataMax + 10']} />
                <Tooltip
                  formatter={(val, name) =>
                    name === 'revenue'
                      ? [formatCurrency(val, currency), 'Revenue']
                      : [`${formatCount(val)} orders`, 'Orders']
                  }
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Area yAxisId="rev" type="monotone" dataKey="revenue" stroke="#0A8754" strokeWidth={2.2} fill="url(#finRev)" />
                <Area yAxisId="ord" type="monotone" dataKey="orders" stroke="#3B5BDB" strokeWidth={2} fill="url(#finOrd)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card">
          <div className="surface-card__header">
            <h2 className="surface-card__title">Payment Channel Split</h2>
          </div>

          <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={paymentSplitData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {paymentSplitData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [`${formatCount(val)} orders`, 'Count']} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 4 }}>
            {paymentSplitData.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }} />
                  {item.name}
                </span>
                <strong>{formatCount(item.value)}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions Ledger Table */}
      <div className="surface-card">
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="tx-ledger-heading">
            Transactions Ledger
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
                placeholder="Search TX #, Order #, Customer..."
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: 190 }}
              />
            </label>

            <select
              aria-label="Filter transactions by status"
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5, background: '#FFFFFF' }}
            >
              <option value="all">All Settlements</option>
              <option value="paid">Settled (Paid)</option>
              <option value="pending">Pending COD</option>
              <option value="cancelled">Cancelled / Voided</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="tx-ledger-heading">
          <table className="core-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Order #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Payment Channel</th>
                <th>Gross</th>
                <th>Gateway Fee</th>
                <th>Net Payout</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 50).map((tx) => {
                const pill =
                  tx.status === 'paid'
                    ? 'status-pill--success'
                    : tx.status === 'cancelled'
                    ? 'status-pill--danger'
                    : 'status-pill--warning';
                return (
                  <tr key={tx.id}>
                    <td style={{ fontWeight: 700, color: 'var(--indigo)' }}>{tx.id}</td>
                    <td style={{ fontWeight: 600 }}>#{tx.orderNumber}</td>
                    <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatPKDate(tx.date)}
                    </td>
                    <td>{tx.customer}</td>
                    <td>{tx.channel}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(tx.gross, currency)}</td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {tx.fee > 0 ? `-${formatCurrency(tx.fee, currency)}` : '—'}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                      {formatCurrency(tx.net, currency)}
                    </td>
                    <td>
                      <span className={`status-pill ${pill}`} style={{ textTransform: 'capitalize' }}>
                        {tx.status === 'pending' ? 'COD Pending' : tx.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
