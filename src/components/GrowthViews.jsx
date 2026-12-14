import React from 'react';
import { Target, BarChart2, Tag, TrendingUp, Award, Megaphone } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { formatCurrency, normalizePKCity } from '../services/shopifyService';

export function GoalsTargetView({ summary, currency }) {
  const rev = Number(summary.net_revenue || 0) || 12840;
  const ord = Number(summary.total_orders || 0) || 287;
  const cust = Number(summary.total_customers || 0) || 84;

  const goals = [
    {
      title: 'Monthly Revenue Target',
      current: rev,
      target: Math.max(rev * 1.35, 20000),
      formattedCurrent: formatCurrency(rev, currency),
      formattedTarget: formatCurrency(Math.max(rev * 1.35, 20000), currency),
      color: '#0A8754'
    },
    {
      title: 'Completed Orders Milestone',
      current: ord,
      target: Math.max(Math.round(ord * 1.25), 350),
      formattedCurrent: `${ord.toLocaleString()} orders`,
      formattedTarget: `${Math.max(Math.round(ord * 1.25), 350).toLocaleString()} orders`,
      color: '#3B5BDB'
    },
    {
      title: 'Returning Buyer Retention',
      current: cust,
      target: Math.max(Math.round(cust * 1.3), 120),
      formattedCurrent: `${cust.toLocaleString()} buyers`,
      formattedTarget: `${Math.max(Math.round(cust * 1.3), 120).toLocaleString()} buyers`,
      color: '#06B6D4'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Goals &amp; Target</h1>
          <p className="page-header__subtitle">
            Track monthly revenue milestones, fulfillment velocity, and customer retention goals
          </p>
        </div>
        <span className="status-pill status-pill--success">
          <Target size={13} /> Q4 Store Targets
        </span>
      </div>

      <div className="kpi-grid">
        {goals.map((g, i) => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          return (
            <div key={i} className="surface-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{g.title}</span>
                <span className="status-pill status-pill--info">{pct}%</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, margin: '12px 0 4px' }}>
                {g.formattedCurrent}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                Goal: {g.formattedTarget}
              </div>
              <div
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: '#F1F5F9',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: g.color
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SalesPerformanceView({ analyticsData, orders, currency }) {
  const cityCounts = React.useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      const c = normalizePKCity(o.customer_city || o.shipping_address?.city);
      if (!map[c]) map[c] = { city: c, orders: 0, sales: 0 };
      map[c].orders += 1;
      map[c].sales += Number(o.total_price || 0);
    });
    return Object.values(map).sort((a, b) => b.orders - a.orders).slice(0, 6);
  }, [orders]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Sales Performance</h1>
          <p className="page-header__subtitle">
            Regional demand breakdown and monthly conversion velocity
          </p>
        </div>
        <span className="status-pill status-pill--success">
          <BarChart2 size={13} /> Live Store Performance
        </span>
      </div>

      <div className="analytics-grid">
        <div className="surface-card">
          <div className="surface-card__header">
            <h2 className="surface-card__title">Monthly Revenue Performance</h2>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11.5, fill: '#94A3B8' }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                  width={62}
                />
                <Tooltip formatter={(val) => [formatCurrency(val, currency), 'Revenue']} />
                <Bar dataKey="revenue" fill="#0A8754" radius={[6, 6, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card">
          <div className="surface-card__header">
            <h2 className="surface-card__title">Top Cities by Volume</h2>
            <Award size={16} color="#0A8754" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cityCounts.map((c, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: 10,
                  borderBottom: idx < cityCounts.length - 1 ? '1px solid #F1F5F9' : 'none'
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{c.city}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {c.orders} orders
                  </div>
                </div>
                <strong style={{ color: 'var(--emerald)' }}>
                  {formatCurrency(c.sales, currency)}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MarketingView({ currency }) {
  const campaigns = [
    { name: 'Holiday Electronics Flash Sale', channel: 'Meta & Instagram', roas: '4.8x', spend: 1200, revenue: 5760, status: 'Active' },
    { name: 'Returning VIP Loyalty Coupon', channel: 'Email & SMS', roas: '7.2x', spend: 350, revenue: 2520, status: 'Active' },
    { name: 'Search Shopping — Gaming Consoles', channel: 'Google Ads', roas: '3.9x', spend: 940, revenue: 3666, status: 'Active' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Marketing Campaigns</h1>
          <p className="page-header__subtitle">
            Acquisition channels, ad spend efficiency, and attributed store revenue
          </p>
        </div>
        <span className="status-pill status-pill--info">
          <Megaphone size={13} /> 3 Running Campaigns
        </span>
      </div>

      <div className="surface-card">
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="mkt-heading">
            Campaign Attribution
          </h2>
          <Tag size={15} color="#64748B" />
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="mkt-heading">
          <table className="core-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Channel</th>
                <th>ROAS</th>
                <th>Ad Spend</th>
                <th>Attributed Revenue</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{c.channel}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: 'var(--emerald)' }}>
                      <TrendingUp size={13} /> {c.roas}
                    </span>
                  </td>
                  <td>{formatCurrency(c.spend, currency)}</td>
                  <td style={{ fontWeight: 700 }}>{formatCurrency(c.revenue, currency)}</td>
                  <td>
                    <span className="status-pill status-pill--success">{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
