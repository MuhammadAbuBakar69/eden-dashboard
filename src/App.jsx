import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Lock, ArrowLeft } from 'lucide-react';
import './styles/dashboard.css';

import {
  DEFAULT_LAYOUT,
  ROLE_PRESETS,
  canAccessNav,
  hasPermission,
  loadActiveUserId,
  loadBrandConfig,
  loadCurrency,
  loadCustomProducts,
  loadDashboardLayout,
  loadStoredUsers,
  saveActiveUserId,
  saveBrandConfig,
  saveCurrency,
  saveCustomProducts,
  saveDashboardLayout,
  saveStoredUsers
} from './data/rbac';

import {
  FALLBACK_ANALYTICS_YEAR,
  FALLBACK_CUSTOMERS,
  FALLBACK_ORDERS,
  FALLBACK_PRODUCTS,
  getOrderFinancials,
  supabase
} from './services/shopifyService';

import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardOverview from './components/DashboardOverview';
import OrdersView from './components/OrdersView';
import FinanceView from './components/FinanceView';
import CustomersView from './components/CustomersView';
import ProductsView from './components/ProductsView';
import UsersRolesView from './components/UsersRolesView';
import { GoalsTargetView, MarketingView, SalesPerformanceView } from './components/GrowthViews';
import { HelpCenterView, SettingsView } from './components/SettingsHelpViews';
import AuthDialog from './components/AuthDialog';

export default function App() {
  // RBAC & Users State
  const [users, setUsers] = useState(() => loadStoredUsers());
  const [activeUserId, setActiveUserId] = useState(() => loadActiveUserId(loadStoredUsers()));
  const [authDialogOpen, setAuthDialogOpen] = useState(false);

  const currentUser = useMemo(
    () => users.find((u) => u.id === activeUserId) || users[0],
    [users, activeUserId]
  );

  // Branding, Layout & Preferences
  const [brand, setBrand] = useState(() => loadBrandConfig());
  const [layout, setLayout] = useState(() => loadDashboardLayout());
  const [currency, setCurrency] = useState(() => loadCurrency());

  // Navigation & UI
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Store Data State
  const [orders, setOrders] = useState(FALLBACK_ORDERS);
  const [products, setProducts] = useState(() => loadCustomProducts() || FALLBACK_PRODUCTS);
  const [customers, setCustomers] = useState(FALLBACK_CUSTOMERS);
  const [summary, setSummary] = useState({
    total_orders: 287,
    net_revenue: 12840,
    cod_orders: 89,
    cod_revenue: 4320,
    cc_orders: 184,
    cc_revenue: 8520,
    cancelled_orders: 14,
    total_customers: 84
  });

  // Filters & Sync
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLiveSynced, setIsLiveSynced] = useState(false);

  // Persist user/brand/layout changes
  useEffect(() => saveStoredUsers(users), [users]);
  useEffect(() => saveActiveUserId(activeUserId), [activeUserId]);
  useEffect(() => saveBrandConfig(brand), [brand]);
  useEffect(() => saveDashboardLayout(layout), [layout]);
  useEffect(() => saveCurrency(currency), [currency]);

  const handleSwitchUser = (nextId) => {
    setActiveUserId(nextId);
    const nextUser = users.find((u) => u.id === nextId) || users[0];
    if (nextUser && !canAccessNav(nextUser, activeTab)) {
      const order = ['dashboard', 'orders', 'transactions', 'products', 'customers', 'goals', 'settings'];
      const firstAllowed = order.find((tab) => canAccessNav(nextUser, tab)) || 'settings';
      setActiveTab(firstAllowed);
    }
  };

  const applyDatePreset = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    const toISO = (d) => d.toISOString().split('T')[0];

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      setStartDate(toISO(now));
      setEndDate(toISO(now));
    } else if (preset === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      setStartDate(toISO(y));
      setEndDate(toISO(y));
    } else if (preset === '7d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      setStartDate(toISO(d));
      setEndDate(toISO(now));
    } else if (preset === '30d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      setStartDate(toISO(d));
      setEndDate(toISO(now));
    }
  };

  const fetchDashboardData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const pStart = startDate ? `${startDate}T00:00:00Z` : null;
        const pEnd = endDate ? `${endDate}T23:59:59Z` : null;

        let gotSummary = false;
        const { data: rpcData, error: rpcErr } = await supabase.rpc('get_dashboard_summary', {
          p_start_date: pStart,
          p_end_date: pEnd
        });

        if (!rpcErr && rpcData && rpcData.length > 0) {
          setSummary(rpcData[0]);
          gotSummary = true;
          setIsLiveSynced(true);
        }

        let sampleQuery = supabase
          .from('shopify_orders')
          .select(
            'id, order_number, total_price, currency, financial_status, fulfillment_status, customer_name, customer_email, customer_phone, customer_city, full_address, products_summary, line_items, shipping_address, created_at'
          )
          .order('id', { ascending: false })
          .limit(1000);

        if (pStart) sampleQuery = sampleQuery.gte('created_at', pStart);
        if (pEnd) sampleQuery = sampleQuery.lte('created_at', pEnd);

        const { data: sampleRows, error: sampleErr } = await sampleQuery;

        if (!sampleErr && Array.isArray(sampleRows) && sampleRows.length > 0) {
          setOrders(sampleRows);
          setIsLiveSynced(true);

          if (!gotSummary) {
            let netRev = 0;
            let codCount = 0;
            let codRev = 0;
            let ccCount = 0;
            let ccRev = 0;
            let cancCount = 0;
            sampleRows.forEach((r) => {
              const val = Number(r.total_price || 0);
              if (r.financial_status === 'cancelled' || r.financial_status === 'voided') {
                cancCount++;
              } else {
                netRev += val;
              }
              if (r.financial_status === 'pending') {
                codCount++;
                codRev += val;
              } else if (r.financial_status === 'paid') {
                ccCount++;
                ccRev += val;
              }
            });
            setSummary((prev) => ({
              ...prev,
              total_orders: sampleRows.length,
              net_revenue: netRev,
              cod_orders: codCount,
              cod_revenue: codRev,
              cc_orders: ccCount,
              cc_revenue: ccRev,
              cancelled_orders: cancCount
            }));
          }
        }

        const { data: itemsData } = await supabase
          .from('shopify_order_items')
          .select('product_name, quantity, total_price')
          .order('id', { ascending: false })
          .limit(500);

        if (Array.isArray(itemsData) && itemsData.length > 0 && !loadCustomProducts()) {
          const prodMap = {};
          itemsData.forEach((it) => {
            const key = it.product_name || 'Unknown';
            if (!prodMap[key]) {
              prodMap[key] = {
                id: `sb-${key}`,
                name: key,
                category: 'Store Catalog',
                price: 0,
                stock: 250,
                revenue: 0,
                unitsSold: 0,
                status: 'In Stock',
                selected: false
              };
            }
            prodMap[key].unitsSold += Number(it.quantity || 0);
            prodMap[key].revenue += Number(it.total_price || 0);
            if (prodMap[key].unitsSold > 0) {
              prodMap[key].price = Number(
                (prodMap[key].revenue / prodMap[key].unitsSold).toFixed(2)
              );
            }
          });
          const liveProds = Object.values(prodMap)
            .sort((a, b) => b.unitsSold - a.unitsSold)
            .slice(0, 25);
          if (liveProds.length > 0) {
            liveProds[0].selected = true;
            setProducts(liveProds);
          }
        }

        const { data: custData } = await supabase
          .from('shopify_customers')
          .select('*')
          .order('total_spent', { ascending: false })
          .limit(100);

        if (Array.isArray(custData) && custData.length > 0) {
          setCustomers(custData);
        }
      } catch {
        // Keep clean fallback dataset when offline
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [startDate, endDate]
  );

  useEffect(() => {
    fetchDashboardData(true);

    const channel = supabase
      .channel('corelystic-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shopify_orders' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            setOrders((prev) =>
              prev.some((item) => item.id === payload.new.id) ? prev : [payload.new, ...prev]
            );
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            setOrders((prev) =>
              prev.map((item) => (item.id === payload.new.id ? payload.new : item))
            );
          }
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 15000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [fetchDashboardData]);

  // Analytics Curve Data (aggregates live orders by month if >= 4 distinct months exist, otherwise uses smooth yearly curve)
  const analyticsData = useMemo(() => {
    const byMonth = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    orders.forEach((o) => {
      if (!o.created_at) return;
      const d = new Date(o.created_at);
      if (Number.isNaN(d.getTime())) return;
      const mIdx = d.getMonth();
      const label = months[mIdx];
      if (!byMonth[mIdx]) {
        byMonth[mIdx] = { idx: mIdx, label, dateLabel: `${label} ${d.getDate()}`, income: 0, expense: 0 };
      }
      const val = Number(o.total_price || 0);
      if (o.financial_status !== 'cancelled') {
        byMonth[mIdx].income += val;
        byMonth[mIdx].expense += Math.round(val * 0.42);
      }
    });

    const entries = Object.values(byMonth).sort((a, b) => a.idx - b.idx);
    if (entries.length >= 5) return entries;
    return FALLBACK_ANALYTICS_YEAR;
  }, [orders]);

  // Actions
  const handleAddProduct = (prod) => {
    setProducts((prev) => {
      const next = [prod, ...prev];
      saveCustomProducts(next);
      return next;
    });
  };

  const handleToggleProductSelect = (id) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleUpdateOrderStatus = async (orderId, patch) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
    try {
      await supabase.from('shopify_orders').update(patch).eq('id', orderId);
    } catch {
      // Local state already updated
    }
  };

  const handleCreateUser = (newUser) => {
    setUsers((prev) => [newUser, ...prev]);
  };

  const handleUpdateUser = (id, patch) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  };

  const handleDeleteUser = (id) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
    if (activeUserId === id) {
      const admin = users.find((u) => u.role === 'admin' && u.id !== id);
      if (admin) setActiveUserId(admin.id);
    }
  };

  const downloadCSV = (filename, headers, rows) => {
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportOrders = (list = orders) => {
    const canFin = hasPermission(currentUser, 'view_financials');
    const headers = canFin
      ? ['Order #', 'Date', 'Customer', 'Phone', 'City', 'Products', 'Total', 'Payment', 'Delivery']
      : ['Order #', 'Date', 'Customer', 'Phone', 'City', 'Products', 'Delivery'];
    const rows = list.map((o) => {
      const fin = getOrderFinancials(o);
      const base = [
        o.order_number,
        o.created_at?.split('T')[0] || '',
        `"${(o.customer_name || '').replace(/"/g, '""')}"`,
        `"${o.customer_phone || ''}"`,
        `"${o.customer_city || ''}"`,
        `"${(o.products_summary || '').replace(/"/g, '""')}"`
      ];
      if (canFin) {
        return [...base, fin.total, o.financial_status, o.fulfillment_status || 'unfulfilled'];
      }
      return [...base, o.fulfillment_status || 'unfulfilled'];
    });
    downloadCSV(`corelystic-orders-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const handleExportFinancials = (txList) => {
    const headers = ['Transaction ID', 'Order #', 'Date', 'Customer', 'Channel', 'Gross', 'Fee', 'Net Payout', 'Status'];
    const rows = txList.map((tx) => [
      tx.id,
      tx.orderNumber,
      tx.date?.split('T')[0] || '',
      `"${(tx.customer || '').replace(/"/g, '""')}"`,
      `"${tx.channel}"`,
      tx.gross,
      tx.fee,
      tx.net,
      tx.status
    ]);
    downloadCSV(`corelystic-financials-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const handleTopBarExport = () => {
    if (activeTab === 'transactions' || (hasPermission(currentUser, 'view_financials') && !hasPermission(currentUser, 'view_orders'))) {
      const txRows = orders.map((o) => {
        const fin = getOrderFinancials(o);
        return {
          id: `TX-${o.order_number || o.id}`,
          orderNumber: o.order_number,
          date: o.created_at,
          customer: o.customer_name,
          channel: o.financial_status === 'paid' ? 'Card / Online' : 'COD',
          gross: fin.total,
          fee: o.financial_status === 'paid' ? Number((fin.total * 0.025).toFixed(2)) : 0,
          net: o.financial_status === 'cancelled' ? 0 : fin.total,
          status: o.financial_status
        };
      });
      handleExportFinancials(txRows);
    } else {
      handleExportOrders(orders);
    }
  };

  const notifications = useMemo(() => {
    const roleLabel = ROLE_PRESETS[currentUser?.role]?.label || 'Custom Role';
    return [
      {
        title: `Active Role: ${roleLabel}`,
        detail: `Signed in as ${currentUser?.name}. Navigation & widgets are scoped to your permissions.`
      },
      {
        title: isLiveSynced ? 'Supabase Live Sync Active' : 'Interactive Store Snapshot Ready',
        detail: `${orders.length} orders loaded in workspace.`
      },
      {
        title: 'Drag & Drop Enabled',
        detail: 'Drop a logo onto the sidebar header or click Customize Widget on the dashboard.'
      }
    ];
  }, [currentUser, isLiveSynced, orders.length]);

  const renderContent = () => {
    if (!canAccessNav(currentUser, activeTab)) {
      return (
        <div className="surface-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Lock size={30} color="#64748B" style={{ marginBottom: 10 }} />
          <h1 style={{ margin: '0 0 6px', fontSize: 18 }}>Access Restricted</h1>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 18px', fontSize: 13 }}>
            Your current role does not include permission for this module.
          </p>
          <button
            type="button"
            className="btn-emerald"
            onClick={() => setActiveTab('dashboard')}
          >
            <ArrowLeft size={14} /> Return to Overview
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardOverview
            currentUser={currentUser}
            currency={currency}
            summary={summary}
            orders={orders}
            products={products}
            analyticsData={analyticsData}
            layout={layout}
            onUpdateLayout={setLayout}
            onResetLayout={() => setLayout(DEFAULT_LAYOUT)}
            onNavigate={setActiveTab}
            onAddProduct={handleAddProduct}
            onToggleProductSelect={handleToggleProductSelect}
            globalSearch={globalSearch}
          />
        );
      case 'orders':
        return (
          <OrdersView
            orders={orders}
            currentUser={currentUser}
            currency={currency}
            globalSearch={globalSearch}
            datePreset={datePreset}
            startDate={startDate}
            endDate={endDate}
            onApplyDatePreset={applyDatePreset}
            onSetStartDate={(v) => {
              setStartDate(v);
              setDatePreset('custom');
            }}
            onSetEndDate={(v) => {
              setEndDate(v);
              setDatePreset('custom');
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onExportOrders={handleExportOrders}
          />
        );
      case 'transactions':
        return (
          <FinanceView
            summary={summary}
            orders={orders}
            analyticsData={analyticsData}
            currency={currency}
            globalSearch={globalSearch}
            onExportFinancials={handleExportFinancials}
          />
        );
      case 'customers':
        return (
          <CustomersView
            customers={customers}
            currentUser={currentUser}
            currency={currency}
            globalSearch={globalSearch}
          />
        );
      case 'products':
        return (
          <ProductsView
            products={products}
            currentUser={currentUser}
            currency={currency}
            globalSearch={globalSearch}
            onAddProduct={handleAddProduct}
            onToggleProductSelect={handleToggleProductSelect}
          />
        );
      case 'users':
        return (
          <UsersRolesView
            users={users}
            currentUser={currentUser}
            onCreateUser={handleCreateUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            onSwitchUser={handleSwitchUser}
          />
        );
      case 'goals':
        return <GoalsTargetView summary={summary} currency={currency} />;
      case 'performance':
        return (
          <SalesPerformanceView
            analyticsData={analyticsData}
            orders={orders}
            currency={currency}
          />
        );
      case 'marketing':
        return <MarketingView currency={currency} />;
      case 'settings':
        return (
          <SettingsView
            brand={brand}
            onUpdateBrand={setBrand}
            currency={currency}
            onChangeCurrency={setCurrency}
            onResetLayout={() => setLayout(DEFAULT_LAYOUT)}
            currentUser={currentUser}
          />
        );
      case 'help':
        return <HelpCenterView />;
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        allUsers={users}
        onSwitchUser={handleSwitchUser}
        onOpenAuthDialog={() => setAuthDialogOpen(true)}
        brand={brand}
        onUpdateBrand={setBrand}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        ordersCount={orders.length}
      />

      <div className="main-area">
        <TopBar
          activeTab={activeTab}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          onExportCSV={handleTopBarExport}
          currentUser={currentUser}
          onToggleMobileMenu={() => setMobileMenuOpen((o) => !o)}
          onRefresh={() => fetchDashboardData(false)}
          loading={loading}
          isLiveSynced={isLiveSynced}
          notifications={notifications}
        />

        <main className="content-wrap">{renderContent()}</main>
      </div>

      <AuthDialog
        open={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
        users={users}
        onLoginSuccess={handleSwitchUser}
      />
    </div>
  );
}
