import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  CircleDollarSign,
  Wallet,
  FileText,
  Users,
  Calendar,
  ChevronDown,
  Info,
  TrendingUp,
  ExternalLink,
  Search,
  PlusCircle,
  GripVertical,
  Eye,
  EyeOff,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Lock,
  ShoppingBag
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { hasPermission } from '../data/rbac';
import { formatCurrency, formatCount } from '../services/shopifyService';
import ModalDialog from './ModalDialog';

function AnalyticsTooltip({ active, payload, label, currency }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0]?.payload;
  const incomeVal = point?.income ?? 0;
  return (
    <div
      style={{
        background: '#22262C',
        color: '#FFFFFF',
        borderRadius: 10,
        padding: '9px 13px',
        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.28)',
        minWidth: 118
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em' }}>
        {formatCurrency(incomeVal, currency)}
      </div>
      <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 2 }}>
        {point?.dateLabel || label}
      </div>
    </div>
  );
}

export default function DashboardOverview({
  currentUser,
  currency,
  summary,
  todaySummary,
  yesterdaySummary,
  orders,
  products,
  analyticsData,
  layout,
  onUpdateLayout,
  onResetLayout,
  onNavigate,
  onAddProduct,
  onToggleProductSelect,
  globalSearch
}) {
  const [customizeMode, setCustomizeMode] = useState(false);
  const [analyticsPeriod, setAnalyticsPeriod] = useState('year');
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('all');
  const [draggedKpiId, setDraggedKpiId] = useState(null);
  const [dragOverKpiId, setDragOverKpiId] = useState(null);
  const [draggedSectionId, setDraggedSectionId] = useState(null);
  const [dragOverSectionId, setDragOverSectionId] = useState(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);

  // Add Product modal state
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Smartphones');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('');

  const canViewFinancials = hasPermission(currentUser, 'view_financials');
  const canViewOrders = hasPermission(currentUser, 'view_orders');
  const canViewCustomers = hasPermission(currentUser, 'view_customers');
  const canViewProducts = hasPermission(currentUser, 'view_products');
  const canManageProducts = hasPermission(currentUser, 'manage_products');
  const canCustomize = hasPermission(currentUser, 'customize_dashboard');

  // Reorder helper
  const reorderList = (list, fromId, toId) => {
    const next = [...list];
    const fromIdx = next.indexOf(fromId);
    const toIdx = next.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return list;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    return next;
  };

  const stepItem = (list, id, dir) => {
    const idx = list.indexOf(id);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[idx], next[target]] = [next[target], next[idx]];
    return next;
  };

  const toggleWidgetVisibility = (widgetId) => {
    const hidden = layout.hiddenWidgets || [];
    const nextHidden = hidden.includes(widgetId)
      ? hidden.filter((w) => w !== widgetId)
      : [...hidden, widgetId];
    onUpdateLayout({ ...layout, hiddenWidgets: nextHidden });
  };

  // KPI definitions tailored to permission level & live Supabase Today/Yesterday metrics
  const kpiCatalog = useMemo(() => {
    const todayRev = Number(todaySummary?.net_revenue ?? 0);
    const yestRev = Number(yesterdaySummary?.net_revenue ?? 0);
    const allRev = Number(summary?.net_revenue ?? 0);

    const todayOrd = Number(todaySummary?.total_orders ?? 0);
    const yestOrd = Number(yesterdaySummary?.total_orders ?? 0);
    const allOrd = Number(summary?.total_orders ?? 0);

    const todayCust = Number(todaySummary?.total_customers ?? 0);
    const yestCust = Number(yesterdaySummary?.total_customers ?? 0);
    const allCust = Number(summary?.total_customers ?? 0);

    const pctDelta = (curr, prev, fallbackLabel) => {
      if (prev > 0 && curr >= 0) {
        const diff = ((curr - prev) / prev) * 100;
        const sign = diff >= 0 ? '+' : '';
        return `${sign}${diff.toFixed(2).replace('.', ',')}% from Yesterday`;
      }
      return fallbackLabel;
    };

    const displayTodayRev = todayRev > 0 ? todayRev : allRev;
    const displayOrd = todayOrd > 0 ? todayOrd : allOrd;
    const displayCust = todayCust > 0 ? todayCust : allCust;

    const totalRevValue = formatCurrency(allRev, currency, allRev >= 100000);
    const todayRevValue = formatCurrency(displayTodayRev, currency, displayTodayRev >= 100000);
    const ordersCount = formatCount(displayOrd);
    const custCount = formatCount(displayCust);

    const pendingFulfillment = orders.filter(
      (o) => (o.fulfillment_status || 'unfulfilled') === 'unfulfilled'
    ).length;
    const fulfilledCount = orders.filter(
      (o) => (o.fulfillment_status || '') === 'fulfilled'
    ).length;

    return {
      total_revenue: canViewFinancials
        ? {
            id: 'total_revenue',
            label: 'Total Revenue',
            value: totalRevValue,
            delta:
              allRev > 0
                ? `${formatCurrency(allRev, currency)} · ${formatCount(allOrd)} orders`
                : 'Live store cumulative sales',
            cardClass: 'kpi-card--total',
            icon: <Wallet size={18} color="#0A8754" />
          }
        : {
            id: 'total_revenue',
            label: 'Fulfilled Orders',
            value: formatCount(fulfilledCount),
            delta: `Out of ${formatCount(orders.length)} loaded`,
            cardClass: 'kpi-card--total',
            icon: <FileText size={18} color="#0A8754" />
          },
      revenue_today: canViewFinancials
        ? {
            id: 'revenue_today',
            label: todayRev > 0 ? 'Revenue Today' : 'Recent Revenue',
            value: todayRevValue,
            delta: pctDelta(
              todayRev,
              yestRev,
              allRev > 0 ? `All-time: ${formatCurrency(allRev, currency, true)}` : 'Today (PKT)'
            ),
            cardClass: 'kpi-card--revenue',
            icon: <CircleDollarSign size={18} color="#2F4898" />
          }
        : {
            id: 'revenue_today',
            label: 'Pending Fulfillment',
            value: formatCount(pendingFulfillment),
            delta: 'Ready for dispatch',
            cardClass: 'kpi-card--revenue',
            icon: <ShoppingBag size={18} color="#2F4898" />
          },
      orders_complete: {
        id: 'orders_complete',
        label: todayOrd > 0 ? 'Orders Today' : 'Orders Complete',
        value: ordersCount,
        delta: pctDelta(
          todayOrd,
          yestOrd,
          allOrd > 0 ? `All-time: ${formatCount(allOrd)} orders` : '+6,20% from Yesterday'
        ),
        cardClass: 'kpi-card--orders',
        icon: <FileText size={18} color="#0A8754" />
      },
      returning_customer: canViewCustomers || canViewFinancials
        ? {
            id: 'returning_customer',
            label: todayCust > 0 ? 'Customers Today' : 'Returning Customer',
            value: custCount,
            delta: pctDelta(
              todayCust,
              yestCust,
              allCust > 0 ? `Total buyers: ${formatCount(allCust)}` : '+8,20% from Yesterday'
            ),
            cardClass: 'kpi-card--customers',
            icon: <Users size={18} color="#3B5284" />
          }
        : {
            id: 'returning_customer',
            label: 'Total Catalog SKUs',
            value: formatCount(products.length),
            delta: 'Active inventory items',
            cardClass: 'kpi-card--customers',
            icon: <FileText size={18} color="#3B5284" />
          }
    };
  }, [summary, todaySummary, yesterdaySummary, currency, orders, products.length, canViewFinancials, canViewCustomers]);

  // Period-filtered chart series
  const chartSeries = useMemo(() => {
    if (analyticsPeriod === '7d') return analyticsData.slice(-5);
    if (analyticsPeriod === '30d') return analyticsData.slice(-8);
    return analyticsData;
  }, [analyticsData, analyticsPeriod]);

  // 36 segmented vertical pill bars matching the design
  const pillSegments = useMemo(() => {
    const items = [];
    for (let i = 0; i < 36; i++) {
      let color = '#0A8754';
      let category = 'Smartphones';
      if (i >= 12 && i < 26) {
        color = '#3B5BDB';
        category = 'Laptops';
      } else if (i >= 26) {
        color = '#06B6D4';
        category = 'Smart TVs';
      }
      items.push({ index: i, color, category });
    }
    return items;
  }, []);

  const topCategories = useMemo(() => {
    const defaults = [
      { label: 'Smartphones', units: 300, color: '#0A8754' },
      { label: 'Laptops', units: 500, color: '#3B5BDB' },
      { label: 'Smart TVs', units: 237, color: '#06B6D4' }
    ];
    if (!products || products.length === 0) return defaults;
    const colors = ['#0A8754', '#3B5BDB', '#06B6D4'];
    return products.slice(0, 3).map((p, i) => ({
      label: p.name,
      units: p.unitsSold || p.stock || 0,
      color: colors[i % colors.length]
    }));
  }, [products]);

  const totalUnitsSold = useMemo(() => {
    const sum = products.reduce((acc, p) => acc + Number(p.unitsSold || 0), 0);
    return sum > 0 ? sum : 10432;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = (productSearch || globalSearch || '').trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !(p.category || '').toLowerCase().includes(q)) {
        return false;
      }
      if (productStatusFilter !== 'all' && p.status !== productStatusFilter) {
        return false;
      }
      return true;
    });
  }, [products, productSearch, globalSearch, productStatusFilter]);

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const price = Number(newProdPrice || 0);
    const stock = Number(newProdStock || 0);
    const status = stock === 0 ? 'Out of Stock' : stock < 35 ? 'Low Stock' : 'In Stock';

    onAddProduct({
      id: `prod-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCategory,
      price,
      stock,
      revenue: price * Math.max(1, Math.round(stock * 0.2)),
      unitsSold: Math.max(10, Math.round(stock * 0.15)),
      status,
      selected: false
    });

    setNewProdName('');
    setNewProdPrice('');
    setNewProdStock('');
    setAddProductOpen(false);
  };

  const hiddenSet = new Set(layout.hiddenWidgets || []);

  const renderSection = (sectionId) => {
    if (hiddenSet.has(sectionId) && !customizeMode) return null;

    if (sectionId === 'kpi_row') {
      const visibleKpis = (layout.kpiOrder || []).filter(
        (id) => !hiddenSet.has(id) || customizeMode
      );

      return (
        <section
          key="kpi_row"
          aria-label="Store KPI Summary"
          draggable={customizeMode}
          onDragStart={() => setDraggedSectionId('kpi_row')}
          onDragOver={(e) => {
            if (!customizeMode) return;
            e.preventDefault();
            setDragOverSectionId('kpi_row');
          }}
          onDragLeave={() => setDragOverSectionId(null)}
          onDrop={() => {
            if (draggedSectionId && draggedSectionId !== 'kpi_row') {
              onUpdateLayout({
                ...layout,
                sectionOrder: reorderList(layout.sectionOrder, draggedSectionId, 'kpi_row')
              });
            }
            setDraggedSectionId(null);
            setDragOverSectionId(null);
          }}
          className={`widget-shell ${customizeMode ? 'widget-shell--customizing' : ''} ${
            dragOverSectionId === 'kpi_row' ? 'widget-shell--drop-target' : ''
          }`}
          style={{ opacity: hiddenSet.has('kpi_row') ? 0.45 : 1 }}
        >
          {customizeMode && (
            <div className="drag-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="drag-handle" title="Drag section to reorder">
                  <GripVertical size={13} /> KPI Row
                </span>
                <span>Drag individual KPI cards below to reorder</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'kpi_row', -1)
                    })
                  }
                  aria-label="Move KPI Row up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'kpi_row', 1)
                    })
                  }
                  aria-label="Move KPI Row down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => toggleWidgetVisibility('kpi_row')}
                >
                  {hiddenSet.has('kpi_row') ? <Eye size={12} /> : <EyeOff size={12} />}
                  {hiddenSet.has('kpi_row') ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          )}

          <div className="kpi-grid">
            {visibleKpis.map((kpiId) => {
              const card = kpiCatalog[kpiId];
              if (!card) return null;
              const isHidden = hiddenSet.has(kpiId);

              return (
                <div
                  key={kpiId}
                  draggable={customizeMode}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDraggedKpiId(kpiId);
                  }}
                  onDragOver={(e) => {
                    if (!customizeMode) return;
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverKpiId(kpiId);
                  }}
                  onDragLeave={() => setDragOverKpiId(null)}
                  onDrop={(e) => {
                    e.stopPropagation();
                    if (draggedKpiId && draggedKpiId !== kpiId) {
                      onUpdateLayout({
                        ...layout,
                        kpiOrder: reorderList(layout.kpiOrder, draggedKpiId, kpiId)
                      });
                    }
                    setDraggedKpiId(null);
                    setDragOverKpiId(null);
                  }}
                  className={`kpi-card ${card.cardClass} ${
                    draggedKpiId === kpiId ? 'widget-shell--dragging' : ''
                  } ${dragOverKpiId === kpiId ? 'widget-shell--drop-target' : ''}`}
                  style={{
                    opacity: isHidden ? 0.45 : 1,
                    cursor: customizeMode ? 'grab' : 'default'
                  }}
                >
                  <div className="kpi-card__watermark" />

                  {customizeMode && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8
                      }}
                    >
                      <span className="drag-handle" style={{ fontSize: 11 }}>
                        <GripVertical size={12} /> Drag
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '2px 6px', background: '#FFF' }}
                          onClick={() =>
                            onUpdateLayout({
                              ...layout,
                              kpiOrder: stepItem(layout.kpiOrder, kpiId, -1)
                            })
                          }
                          aria-label={`Move ${card.label} left`}
                        >
                          <ArrowLeft size={11} />
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '2px 6px', background: '#FFF' }}
                          onClick={() =>
                            onUpdateLayout({
                              ...layout,
                              kpiOrder: stepItem(layout.kpiOrder, kpiId, 1)
                            })
                          }
                          aria-label={`Move ${card.label} right`}
                        >
                          <ArrowRight size={11} />
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '2px 6px', background: '#FFF' }}
                          onClick={() => toggleWidgetVisibility(kpiId)}
                          aria-label={isHidden ? `Show ${card.label}` : `Hide ${card.label}`}
                        >
                          {isHidden ? <Eye size={11} /> : <EyeOff size={11} />}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="kpi-card__top">
                    <span className="kpi-card__label">{card.label}</span>
                    <div className="kpi-card__icon-box">{card.icon}</div>
                  </div>

                  <div className="kpi-card__value">{card.value}</div>
                  <div className="kpi-card__delta">{card.delta}</div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (sectionId === 'analytics_row') {
      return (
        <section
          key="analytics_row"
          aria-label="Orders Analytics and Top Sales"
          draggable={customizeMode}
          onDragStart={() => setDraggedSectionId('analytics_row')}
          onDragOver={(e) => {
            if (!customizeMode) return;
            e.preventDefault();
            setDragOverSectionId('analytics_row');
          }}
          onDragLeave={() => setDragOverSectionId(null)}
          onDrop={() => {
            if (draggedSectionId && draggedSectionId !== 'analytics_row') {
              onUpdateLayout({
                ...layout,
                sectionOrder: reorderList(layout.sectionOrder, draggedSectionId, 'analytics_row')
              });
            }
            setDraggedSectionId(null);
            setDragOverSectionId(null);
          }}
          className={`widget-shell ${customizeMode ? 'widget-shell--customizing' : ''} ${
            dragOverSectionId === 'analytics_row' ? 'widget-shell--drop-target' : ''
          }`}
          style={{ opacity: hiddenSet.has('analytics_row') ? 0.45 : 1 }}
        >
          {customizeMode && (
            <div className="drag-toolbar">
              <span className="drag-handle">
                <GripVertical size={13} /> Analytics &amp; Top Sales
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'analytics_row', -1)
                    })
                  }
                  aria-label="Move Analytics Row up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'analytics_row', 1)
                    })
                  }
                  aria-label="Move Analytics Row down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => toggleWidgetVisibility('analytics_row')}
                >
                  {hiddenSet.has('analytics_row') ? <Eye size={12} /> : <EyeOff size={12} />}
                  {hiddenSet.has('analytics_row') ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          )}

          <div className="analytics-grid">
            {/* Orders Analytics Chart */}
            <div className="surface-card">
              <div className="surface-card__header" style={{ marginBottom: 10 }}>
                <div>
                  <h2 className="surface-card__title">Orders Analytics</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        fontWeight: 500
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: '#0A8754'
                        }}
                      />
                      Income
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        fontWeight: 500
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: '#2F4898'
                        }}
                      />
                      Expense
                    </span>
                  </div>
                </div>

                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <Calendar
                    size={14}
                    color="#475569"
                    style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
                  />
                  <select
                    aria-label="Orders analytics period"
                    value={analyticsPeriod}
                    onChange={(e) => setAnalyticsPeriod(e.target.value)}
                    style={{
                      appearance: 'none',
                      padding: '7px 28px 7px 30px',
                      borderRadius: 9,
                      border: '1px solid var(--border-default)',
                      background: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="year">This Year</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="7d">Last 7 Days</option>
                  </select>
                  <ChevronDown
                    size={13}
                    color="#64748B"
                    style={{ position: 'absolute', right: 9, pointerEvents: 'none' }}
                  />
                </div>
              </div>

              {canViewFinancials ? (
                <div style={{ width: '100%', height: 225 }}>
                  <ResponsiveContainer>
                    <AreaChart data={chartSeries} margin={{ top: 14, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="coreIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0A8754" stopOpacity={0.18} />
                          <stop offset="100%" stopColor="#0A8754" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="coreExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2F4898" stopOpacity={0.14} />
                          <stop offset="100%" stopColor="#2F4898" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11.5, fill: '#94A3B8' }}
                        dy={6}
                      />
                      <YAxis hide domain={[0, 'dataMax + 80000']} />
                      <Tooltip
                        content={<AnalyticsTooltip currency={currency} />}
                        cursor={{ stroke: '#CBD5E1', strokeDasharray: '4 4' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        stroke="#2F4898"
                        strokeWidth={1.75}
                        fill="url(#coreExpenseGrad)"
                        activeDot={{ r: 5, fill: '#2F4898', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="income"
                        stroke="#0A8754"
                        strokeWidth={2}
                        fill="url(#coreIncomeGrad)"
                        activeDot={{ r: 5.5, fill: '#0A8754', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div
                  style={{
                    height: 225,
                    borderRadius: 12,
                    background: '#F8FAFC',
                    border: '1px dashed var(--border-default)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: 20,
                    textAlign: 'center'
                  }}
                >
                  <Lock size={22} color="#64748B" />
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>
                    Financial Analytics Restricted
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 320 }}>
                    Income &amp; Expense revenue curves require Financial Metrics permission. Use the Orders tab to manage fulfillment.
                  </div>
                  {canViewOrders && (
                    <button
                      type="button"
                      className="btn-emerald"
                      onClick={() => onNavigate('orders')}
                    >
                      Open Orders List
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Top Sales Card */}
            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div className="surface-card__header" style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <h2 className="surface-card__title">Top Sales</h2>
                    <Info size={14} color="#94A3B8" />
                  </div>
                  <button
                    type="button"
                    className="btn-emerald"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => onNavigate(canViewProducts ? 'products' : 'transactions')}
                  >
                    See Details
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
                  <TrendingUp size={18} color="#64748B" />
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 25,
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                      color: 'var(--text-primary)'
                    }}
                  >
                    {formatCount(totalUnitsSold)}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--emerald)' }}>+512</span>
                </div>

                <div className="pill-bars" role="img" aria-label="Sales distribution across top categories">
                  {pillSegments.map((seg) => (
                    <div
                      key={seg.index}
                      className="pill-bar-segment"
                      style={{ backgroundColor: seg.color }}
                      title={`${seg.category}`}
                      onMouseEnter={() => setHoveredBarIdx(seg.index)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                    />
                  ))}
                </div>
                {hoveredBarIdx !== null && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: -8, marginBottom: 6 }}>
                    Segment #{hoveredBarIdx + 1}: {pillSegments[hoveredBarIdx]?.category}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {topCategories.map((cat, idx) => (
                  <div
                    key={idx}
                    onClick={() => onNavigate(canViewProducts ? 'products' : 'orders')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderTop: idx > 0 ? '1px solid #F1F5F9' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 2.5,
                          background: cat.color,
                          flexShrink: 0
                        }}
                      />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {cat.label}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {cat.units} Units
                        </div>
                      </div>
                    </div>
                    <ExternalLink size={14} color="#94A3B8" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (sectionId === 'products_table') {
      // If user is Order Manager without financial permissions, or Finance User without product permissions, show relevant data!
      if (!canViewProducts && canViewOrders) {
        return (
          <section key="products_table" className="surface-card">
            <div className="surface-card__header">
              <h2 className="surface-card__title">Recent Orders Snapshot</h2>
              <button type="button" className="btn-emerald" onClick={() => onNavigate('orders')}>
                View Full Order List
              </button>
            </div>
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent orders">
              <table className="core-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>City</th>
                    <th>Products</th>
                    <th>Delivery</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 700, color: 'var(--emerald)' }}>#{o.order_number}</td>
                      <td>{o.customer_name}</td>
                      <td>{o.customer_city || '—'}</td>
                      <td>{o.products_summary}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            o.fulfillment_status === 'fulfilled'
                              ? 'status-pill--success'
                              : 'status-pill--warning'
                          }`}
                        >
                          {o.fulfillment_status || 'unfulfilled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      }

      return (
        <section
          key="products_table"
          aria-label="Products catalog"
          draggable={customizeMode}
          onDragStart={() => setDraggedSectionId('products_table')}
          onDragOver={(e) => {
            if (!customizeMode) return;
            e.preventDefault();
            setDragOverSectionId('products_table');
          }}
          onDragLeave={() => setDragOverSectionId(null)}
          onDrop={() => {
            if (draggedSectionId && draggedSectionId !== 'products_table') {
              onUpdateLayout({
                ...layout,
                sectionOrder: reorderList(layout.sectionOrder, draggedSectionId, 'products_table')
              });
            }
            setDraggedSectionId(null);
            setDragOverSectionId(null);
          }}
          className={`widget-shell ${customizeMode ? 'widget-shell--customizing' : ''} ${
            dragOverSectionId === 'products_table' ? 'widget-shell--drop-target' : ''
          }`}
          style={{ opacity: hiddenSet.has('products_table') ? 0.45 : 1 }}
        >
          {customizeMode && (
            <div className="drag-toolbar">
              <span className="drag-handle">
                <GripVertical size={13} /> Products Table
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'products_table', -1)
                    })
                  }
                  aria-label="Move Products Table up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      sectionOrder: stepItem(layout.sectionOrder, 'products_table', 1)
                    })
                  }
                  aria-label="Move Products Table down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => toggleWidgetVisibility('products_table')}
                >
                  {hiddenSet.has('products_table') ? <Eye size={12} /> : <EyeOff size={12} />}
                  {hiddenSet.has('products_table') ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          )}

          <div className="surface-card">
            <div className="surface-card__header">
              <h2 className="surface-card__title" id="overview-products-heading">
                Products
              </h2>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    background: '#F8FAFC',
                    border: '1px solid var(--border-default)',
                    borderRadius: 9,
                    padding: '6px 11px'
                  }}
                >
                  <Search size={14} color="#94A3B8" />
                  <input
                    type="search"
                    placeholder="Search Product..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      fontSize: 12.5,
                      width: 150,
                      color: 'var(--text-primary)'
                    }}
                  />
                </label>

                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <select
                    aria-label="Filter products by status"
                    value={productStatusFilter}
                    onChange={(e) => setProductStatusFilter(e.target.value)}
                    style={{
                      appearance: 'none',
                      padding: '7px 28px 7px 12px',
                      borderRadius: 9,
                      border: '1px solid var(--border-default)',
                      background: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">All Status</option>
                    <option value="In Stock">In Stock</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                  <ChevronDown
                    size={13}
                    color="#64748B"
                    style={{ position: 'absolute', right: 9, pointerEvents: 'none' }}
                  />
                </div>

                {canManageProducts && (
                  <button
                    type="button"
                    className="btn-emerald"
                    onClick={() => setAddProductOpen(true)}
                  >
                    <span>Add New Product</span>
                    <PlusCircle size={14} />
                  </button>
                )}
              </div>
            </div>

            <div
              className="table-wrapper"
              tabIndex={0}
              role="region"
              aria-labelledby="overview-products-heading"
            >
              <table className="core-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <span className="sr-only">Select</span>
                    </th>
                    <th>Product</th>
                    {canViewFinancials && <th>Price</th>}
                    <th>Stock</th>
                    {canViewFinancials && <th>Revenue</th>}
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((item) => {
                    const pillClass =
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
                        <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                          {item.name}
                        </td>
                        {canViewFinancials && (
                          <td style={{ fontWeight: 500 }}>
                            {formatCurrency(item.price, currency)}
                          </td>
                        )}
                        <td style={{ fontWeight: 500 }}>{item.stock}</td>
                        {canViewFinancials && (
                          <td style={{ fontWeight: 600 }}>
                            {formatCurrency(item.revenue, currency)}
                          </td>
                        )}
                        <td>
                          <span className={`status-pill ${pillClass}`}>
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                background: 'currentColor'
                              }}
                            />
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={canViewFinancials ? 6 : 4}
                        style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}
                      >
                        No products match your search or filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Page Title & Customize Widget Action */}
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Your Store at a Glance</h1>
          <p className="page-header__subtitle">
            Real-time snapshot of revenue, orders, and customers
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {customizeMode && (
            <button type="button" className="btn-outline" onClick={onResetLayout}>
              <RotateCcw size={13} /> Reset Layout
            </button>
          )}
          {canCustomize && (
            <button
              type="button"
              className="btn-emerald"
              onClick={() => setCustomizeMode((m) => !m)}
              aria-pressed={customizeMode}
            >
              <span>{customizeMode ? 'Done Customizing' : 'Customize Widget'}</span>
              <SlidersHorizontal size={14} />
            </button>
          )}
        </div>
      </div>

      {customizeMode && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: 12,
            padding: '10px 14px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 12.5,
            color: '#065F46'
          }}
        >
          <div>
            <strong>Drag &amp; Drop Layout Editor Active:</strong> Drag cards or sections to reorder, use arrow controls for keyboard reordering, or toggle widget visibility.
          </div>
          {hiddenSet.size > 0 && (
            <span style={{ fontWeight: 700 }}>{hiddenSet.size} widget(s) hidden</span>
          )}
        </div>
      )}

      {/* Render Dashboard Sections in User-Customized Drag-and-Drop Order */}
      {(layout.sectionOrder || []).map((sectionId) => renderSection(sectionId))}

      {/* Add New Product Dialog */}
      <ModalDialog
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        titleId="add-product-dialog-title"
        title="Add New Product"
        subtitle="Add a product to your Corelystic catalog"
      >
        <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label
              htmlFor="new-prod-name"
              style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}
            >
              Product Name
            </label>
            <input
              id="new-prod-name"
              type="text"
              required
              autofocus
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              placeholder="e.g. PlayStation 5 Slim Bundle"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 9,
                border: '1px solid var(--border-default)',
                fontSize: 13
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label
                htmlFor="new-prod-cat"
                style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}
              >
                Category
              </label>
              <select
                id="new-prod-cat"
                value={newProdCategory}
                onChange={(e) => setNewProdCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--border-default)',
                  fontSize: 13,
                  background: '#FFFFFF'
                }}
              >
                <option value="Smartphones">Smartphones</option>
                <option value="Laptops">Laptops</option>
                <option value="Smart TVs">Smart TVs</option>
                <option value="Gaming">Gaming</option>
                <option value="Accessories">Accessories</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-prod-price"
                style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}
              >
                Unit Price ({currency})
              </label>
              <input
                id="new-prod-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={newProdPrice}
                onChange={(e) => setNewProdPrice(e.target.value)}
                placeholder="299.00"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--border-default)',
                  fontSize: 13
                }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-prod-stock"
              style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}
            >
              Initial Stock Count
            </label>
            <input
              id="new-prod-stock"
              type="number"
              min="0"
              required
              value={newProdStock}
              onChange={(e) => setNewProdStock(e.target.value)}
              placeholder="150"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 9,
                border: '1px solid var(--border-default)',
                fontSize: 13
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setAddProductOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn-emerald">
              Save Product
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
