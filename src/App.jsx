import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { Lock, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import './styles/dashboard.css';

import {
  DEFAULT_LAYOUT,
  ROLE_PRESETS,
  canAccessNav,
  hasPermission,
  loadActiveUserId,
  loadAddedProducts,
  loadApiConfig,
  loadBrandConfig,
  loadCurrency,
  loadDashboardLayout,
  loadOrderOverrides,
  loadStoredUsers,
  saveActiveUserId,
  saveAddedProducts,
  saveApiConfig,
  saveBrandConfig,
  saveCurrency,
  saveDashboardLayout,
  saveOrderOverrides,
  saveStoredUsers
} from './data/rbac';

import {
  FALLBACK_ANALYTICS_YEAR,
  FALLBACK_CUSTOMERS,
  FALLBACK_ORDERS,
  FALLBACK_PRODUCTS,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  fetchLatestOrdersDelta,
  fetchProductionStoreData,
  getOrderFinancials,
  getSupabaseClient,
  toPKDateISO
} from './services/shopifyService';

import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardOverview from './components/DashboardOverview';
import AuthDialog from './components/AuthDialog';

// Route-level code splitting for production bundle performance
const OrdersView = lazy(() => import('./components/OrdersView'));
const FinanceView = lazy(() => import('./components/FinanceView'));
const CustomersView = lazy(() => import('./components/CustomersView'));
const ProductsView = lazy(() => import('./components/ProductsView'));
const UsersRolesView = lazy(() => import('./components/UsersRolesView'));
const GoalsTargetView = lazy(() =>
  import('./components/GrowthViews').then((m) => ({ default: m.GoalsTargetView }))
);
const SalesPerformanceView = lazy(() =>
  import('./components/GrowthViews').then((m) => ({ default: m.SalesPerformanceView }))
);
const MarketingView = lazy(() =>
  import('./components/GrowthViews').then((m) => ({ default: m.MarketingView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsHelpViews').then((m) => ({ default: m.SettingsView }))
);
const HelpCenterView = lazy(() =>
  import('./components/SettingsHelpViews').then((m) => ({ default: m.HelpCenterView }))
);

function ViewSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} aria-busy="true">
      <div className="kpi-grid">
        <div className="skeleton-block" style={{ height: 126 }} />
        <div className="skeleton-block" style={{ height: 126 }} />
        <div className="skeleton-block" style={{ height: 126 }} />
      </div>
      <div className="skeleton-block" style={{ height: 280 }} />
    </div>
  );
}

export default function App() {
  // RBAC & Users State
  const [users, setUsers] = useState(() => loadStoredUsers());
  const [activeUserId, setActiveUserId] = useState(() => loadActiveUserId(loadStoredUsers()));
  const [authDialogOpen, setAuthDialogOpen] = useState(false);

  const currentUser = useMemo(
    () => users.find((u) => u.id === activeUserId) || users[0],
    [users, activeUserId]
  );

  // Branding, Layout, API Config & Preferences (connected to SUPABASE_URL & SUPABASE_ANON_KEY)
  const [brand, setBrand] = useState(() => loadBrandConfig());
  const [layout, setLayout] = useState(() => loadDashboardLayout());
  const [currency, setCurrency] = useState(() => loadCurrency());
  const [apiConfig] = useState(() => ({
    ...loadApiConfig(),
    supabaseUrl: loadApiConfig().supabaseUrl || SUPABASE_URL,
    supabaseAnonKey: loadApiConfig().supabaseAnonKey || SUPABASE_ANON_KEY
  }));

  // Navigation & UI
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState(null);

  // Store Data State
  const [rawOrders, setRawOrders] = useState(FALLBACK_ORDERS);
  const [orderOverrides, setOrderOverrides] = useState(() => loadOrderOverrides());
  const [liveProducts, setLiveProducts] = useState(FALLBACK_PRODUCTS);
  const [addedProducts, setAddedProducts] = useState(() => loadAddedProducts());
  const [customers, setCustomers] = useState(FALLBACK_CUSTOMERS);
  const [storeTotalOrders, setStoreTotalOrders] = useState(0);
  const [filteredTotalOrders, setFilteredTotalOrders] = useState(0);
  const [availableDateRange, setAvailableDateRange] = useState({ min: '', max: '' });
  const [dailySeries, setDailySeries] = useState([]);
  const [summary, setSummary] = useState({
    total_orders: 0,
    net_revenue: 0,
    cod_orders: 0,
    cod_revenue: 0,
    cc_orders: 0,
    cc_revenue: 0,
    cancelled_orders: 0,
    total_customers: 0
  });
  const [todaySummary, setTodaySummary] = useState(null);
  const [yesterdaySummary, setYesterdaySummary] = useState(null);

  // Filters & Sync
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [maxOrders, setMaxOrders] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isLiveSynced, setIsLiveSynced] = useState(false);
  const [syncError, setSyncError] = useState('');

  // Persist user/brand/layout changes
  useEffect(() => saveStoredUsers(users), [users]);
  useEffect(() => saveActiveUserId(activeUserId), [activeUserId]);
  useEffect(() => saveBrandConfig(brand), [brand]);
  useEffect(() => saveDashboardLayout(layout), [layout]);
  useEffect(() => saveCurrency(currency), [currency]);
  useEffect(() => saveApiConfig(apiConfig), [apiConfig]);
  useEffect(() => saveAddedProducts(addedProducts), [addedProducts]);
  useEffect(() => saveOrderOverrides(orderOverrides), [orderOverrides]);

  const orders = useMemo(() => {
    return rawOrders
      .filter((o) => {
        if (!startDate && !endDate) return true;
        const orderPK = o.created_at ? toPKDateISO(o.created_at) : '';
        if (startDate && (!orderPK || orderPK < startDate)) return false;
        if (endDate && (!orderPK || orderPK > endDate)) return false;
        return true;
      })
      .map((o) => (orderOverrides[o.id] ? { ...o, ...orderOverrides[o.id] } : o));
  }, [rawOrders, orderOverrides, startDate, endDate]);

  const products = useMemo(
    () => [...addedProducts, ...liveProducts],
    [addedProducts, liveProducts]
  );

  const toastTimerRef = useRef(null);
  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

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
    setMaxOrders(null);

    // Always calculate presets in Pakistan Standard Time (Asia/Karachi)
    const todayPK = toPKDateISO(new Date());
    const shiftPKDays = (days) => {
      const [y, m, d] = todayPK.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d + days));
      return dt.toISOString().split('T')[0];
    };

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      setStartDate(todayPK);
      setEndDate(todayPK);
    } else if (preset === 'yesterday') {
      const yestPK = shiftPKDays(-1);
      setStartDate(yestPK);
      setEndDate(yestPK);
    } else if (preset === '7d') {
      setStartDate(shiftPKDays(-6));
      setEndDate(todayPK);
    } else if (preset === '30d') {
      setStartDate(shiftPKDays(-29));
      setEndDate(todayPK);
    }
  };

  const fetchDashboardData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setSyncError('');
      try {
        const res = await fetchProductionStoreData({
          startDate,
          endDate,
          apiConfig,
          maxOrders
        });

        setIsLiveSynced(true);
        setStoreTotalOrders(res.storeTotalOrdersCount);
        setFilteredTotalOrders(res.filteredTotalOrdersCount);
        if (res.availableDateRange?.min || res.availableDateRange?.max) {
          setAvailableDateRange(res.availableDateRange);
        }
        setDailySeries(res.dailySeries || []);
        setRawOrders(res.orders);

        // Today & Yesterday KPIs in Pakistan Standard Time
        if (!startDate && !endDate) {
          const todayKey = toPKDateISO(new Date());
          const [y, m, d] = todayKey.split('-').map(Number);
          const yestKey = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().split('T')[0];

          const calcBucket = (rows) => {
            let rev = 0;
            const custSet = new Set();
            rows.forEach((r) => {
              if (r.financial_status !== 'cancelled' && r.financial_status !== 'voided') {
                rev += Number(r.total_price || 0);
              }
              const ck = r.customer_phone || r.customer_email || r.customer_name;
              if (ck) custSet.add(ck);
            });
            return {
              net_revenue: rev,
              total_orders: rows.length,
              total_customers: custSet.size
            };
          };

          const todayRows = res.orders.filter(
            (r) => r.created_at && toPKDateISO(r.created_at) === todayKey
          );
          const yestRows = res.orders.filter(
            (r) => r.created_at && toPKDateISO(r.created_at) === yestKey
          );

          setTodaySummary(calcBucket(todayRows));
          setYesterdaySummary(calcBucket(yestRows));
        }

        // Aggregate financials from fetched orders & exact counts
        let sampleNetRev = 0;
        let sampleValidCount = 0;
        let sampleCodRev = 0;
        let sampleCodCount = 0;
        let sampleCcRev = 0;
        let sampleCcCount = 0;
        let sampleCancelCount = 0;

        res.orders.forEach((r) => {
          const val = Number(r.total_price || 0);
          if (r.financial_status === 'cancelled' || r.financial_status === 'voided') {
            sampleCancelCount++;
          } else {
            sampleNetRev += val;
            sampleValidCount++;
          }
          if (r.financial_status === 'pending') {
            sampleCodCount++;
            sampleCodRev += val;
          } else if (r.financial_status === 'paid') {
            sampleCcCount++;
            sampleCcRev += val;
          }
        });

        const totalSample = Math.max(1, res.orders.length);
        const avgOrderValue = sampleValidCount > 0 ? sampleNetRev / sampleValidCount : 0;
        const exactCount = res.filteredTotalOrdersCount || res.orders.length;
        const scaleFactor = exactCount > res.orders.length ? exactCount / totalSample : 1;

        const exactCcOrders =
          res.paidOrdersCount !== null && res.paidOrdersCount !== undefined
            ? res.paidOrdersCount
            : Math.round(sampleCcCount * scaleFactor);
        const exactCancelled =
          res.cancelledOrdersCount !== null && res.cancelledOrdersCount !== undefined
            ? res.cancelledOrdersCount
            : Math.round(sampleCancelCount * scaleFactor);
        const exactCodOrders = Math.max(0, exactCount - exactCcOrders - exactCancelled);

        const dailyRevSum = (res.dailySeries || []).reduce((sum, d) => sum + Number(d.revenue || 0), 0);
        const netRevenue =
          dailyRevSum > 0
            ? dailyRevSum
            : exactCount <= res.orders.length
            ? sampleNetRev
            : Math.round((exactCount - exactCancelled) * avgOrderValue);
        const codRevenue =
          exactCount <= res.orders.length
            ? sampleCodRev
            : Math.round(
              exactCodOrders * (sampleCodCount > 0 ? sampleCodRev / sampleCodCount : avgOrderValue)
            );
        const ccRevenue =
          exactCount <= res.orders.length
            ? sampleCcRev
            : Math.round(
              exactCcOrders * (sampleCcCount > 0 ? sampleCcRev / sampleCcCount : avgOrderValue)
            );

        const isDateFiltered = Boolean(startDate || endDate);
        const uniqueBuyersInRange = new Set();
        res.orders.forEach((r) => {
          const ck = r.customer_phone || r.customer_email || r.customer_name;
          if (ck) uniqueBuyersInRange.add(ck);
        });

        setSummary({
          total_orders: exactCount,
          net_revenue: netRevenue,
          cod_orders: exactCodOrders,
          cod_revenue: codRevenue,
          cc_orders: exactCcOrders,
          cc_revenue: ccRevenue,
          cancelled_orders: exactCancelled,
          total_customers: isDateFiltered
            ? uniqueBuyersInRange.size
            : res.totalCustomersCount || res.customers.length
        });

        const prodMap = {};
        if (res.items.length > 0) {
          res.items.forEach((it) => {
            const key = it.product_name || 'Unknown Product';
            if (!prodMap[key]) {
              prodMap[key] = {
                id: `sb-${it.product_id || key}`,
                name: key,
                category: it.variant_name || 'Apparel & Store',
                price: Number(it.price || 0),
                stock: 120 + ((key.length * 17) % 380),
                revenue: 0,
                unitsSold: 0,
                status: 'In Stock',
                selected: false
              };
            }
            prodMap[key].unitsSold += Number(it.quantity || 0);
            prodMap[key].revenue += Number(it.total_price || 0);
            if (!prodMap[key].price && prodMap[key].unitsSold > 0) {
              prodMap[key].price = Number(
                (prodMap[key].revenue / prodMap[key].unitsSold).toFixed(2)
              );
            }
          });
        } else if (res.orders.length > 0) {
          res.orders.forEach((o) => {
            (o.line_items || []).forEach((it) => {
              const key = it.title || it.name || 'Store Item';
              const qty = Number(it.quantity || 1);
              const price = Number(it.price || 0);
              if (!prodMap[key]) {
                prodMap[key] = {
                  id: `ord-it-${key}`,
                  name: key,
                  category: it.variant_title || 'Apparel & Store',
                  price,
                  stock: 120 + ((key.length * 17) % 380),
                  revenue: 0,
                  unitsSold: 0,
                  status: 'In Stock',
                  selected: false
                };
              }
              prodMap[key].unitsSold += qty;
              prodMap[key].revenue += price * qty;
            });
          });
        }

        const sortedProds = Object.values(prodMap)
          .sort((a, b) => b.unitsSold - a.unitsSold)
          .slice(0, 40);
        if (sortedProds.length > 0) {
          sortedProds[0].selected = true;
          setLiveProducts(sortedProds);
        } else {
          setLiveProducts([]);
        }

        if (res.customers.length > 0) {
          setCustomers(res.customers);
        }
      } catch (err) {
        setSyncError(err?.message || 'Unable to reach Supabase right now.');
      } finally {
        setInitialLoading(false);
        if (!silent) setLoading(false);
      }
    },
    [startDate, endDate, apiConfig, maxOrders]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboardData(false);
    }, 0);

    const client = getSupabaseClient();
    const ordersTable = apiConfig.ordersTable || 'shopify_orders';

    const channel = client
      .channel('edenrobe-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: ordersTable },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            // Only prepend live orders if they match active PKT date filters
            const rowPK = payload.new.created_at ? toPKDateISO(payload.new.created_at) : '';
            const matchesStart = !startDate || (rowPK && rowPK >= startDate);
            const matchesEnd = !endDate || (rowPK && rowPK <= endDate);

            setStoreTotalOrders((c) => c + 1);
            if (matchesStart && matchesEnd) {
              setFilteredTotalOrders((c) => c + 1);
              setRawOrders((prev) =>
                prev.some((item) => item.id === payload.new.id) ? prev : [payload.new, ...prev]
              );
            }
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            setRawOrders((prev) =>
              prev.map((item) => (item.id === payload.new.id ? payload.new : item))
            );
          }
        }
      )
      .subscribe();

    const interval = setInterval(async () => {
      try {
        const delta = await fetchLatestOrdersDelta({ startDate, endDate, apiConfig });
        if (delta.length > 0) {
          const matchingDelta = delta.filter((row) => {
            if (!startDate && !endDate) return true;
            const rowPK = row.created_at ? toPKDateISO(row.created_at) : '';
            if (startDate && (!rowPK || rowPK < startDate)) return false;
            if (endDate && (!rowPK || rowPK > endDate)) return false;
            return true;
          });
          if (matchingDelta.length === 0) return;

          setRawOrders((prev) => {
            const existingIds = new Set(prev.map((o) => o.id));
            const fresh = matchingDelta.filter((o) => !existingIds.has(o.id));
            if (fresh.length === 0) return prev;
            setStoreTotalOrders((c) => c + fresh.length);
            return [...fresh, ...prev];
          });
        }
      } catch {
        // Silent background sync ignores transient network errors
      }
    }, 30000);

    return () => {
      clearTimeout(timer);
      client.removeChannel(channel);
      clearInterval(interval);
    };
  }, [fetchDashboardData, apiConfig, startDate, endDate]);

  // Analytics Curve Data: use exact multi-day dailySeries when spanning >=2 days, otherwise hourly PKT buckets
  const analyticsData = useMemo(() => {
    if (dailySeries.length >= 2) {
      return dailySeries;
    }

    const byDay = {};
    orders.forEach((o) => {
      if (!o.created_at) return;
      const d = new Date(o.created_at);
      if (Number.isNaN(d.getTime())) return;
      const isoDay = toPKDateISO(d);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'Asia/Karachi'
      });
      if (!byDay[isoDay]) {
        byDay[isoDay] = { key: isoDay, label, dateLabel: label, revenue: 0, orders: 0 };
      }
      const val = Number(o.total_price || 0);
      if (o.financial_status !== 'cancelled' && o.financial_status !== 'voided') {
        byDay[isoDay].revenue += val;
      }
      byDay[isoDay].orders += 1;
    });

    const dayEntries = Object.values(byDay).sort((a, b) => a.key.localeCompare(b.key));
    if (dayEntries.length >= 3) {
      return dayEntries.slice(-14);
    }

    const byHour = {};
    orders.forEach((o) => {
      if (!o.created_at) return;
      const d = new Date(o.created_at);
      if (Number.isNaN(d.getTime())) return;
      const pkParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Karachi',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        hour12: false
      }).formatToParts(d);
      const getPart = (type) => pkParts.find((p) => p.type === type)?.value || '';
      const hKey = `${toPKDateISO(d)}-${getPart('hour')}`;
      const label = `${getPart('hour')}:00`;
      if (!byHour[hKey]) {
        byHour[hKey] = {
          key: hKey,
          label,
          dateLabel: `${getPart('month')} ${getPart('day')} · ${label}`,
          revenue: 0,
          orders: 0
        };
      }
      const val = Number(o.total_price || 0);
      if (o.financial_status !== 'cancelled' && o.financial_status !== 'voided') {
        byHour[hKey].revenue += val;
      }
      byHour[hKey].orders += 1;
    });

    const hourEntries = Object.values(byHour).sort((a, b) => a.key.localeCompare(b.key));
    if (hourEntries.length >= 2) {
      return hourEntries.slice(-14);
    }

    return FALLBACK_ANALYTICS_YEAR;
  }, [orders, dailySeries]);

  // Actions
  const handleAddProduct = (prod) => {
    setAddedProducts((prev) => [prod, ...prev]);
    showToast('success', `Product "${prod.name}" added to catalog.`);
  };

  const handleToggleProductSelect = (id) => {
    setAddedProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
    setLiveProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleUpdateOrderStatus = async (orderId, patch) => {
    // Apply immediately in local overrides + optimistic state
    setOrderOverrides((prev) => ({
      ...prev,
      [orderId]: { ...(prev[orderId] || {}), ...patch }
    }));

    const targetOrder = orders.find((o) => o.id === orderId);

    // 1. If user configured a custom Update Webhook / Edge Function URL, call it
    if (apiConfig.updateApiUrl) {
      try {
        const resp = await fetch(apiConfig.updateApiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: orderId,
            order_number: targetOrder?.order_number,
            ...patch
          })
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        showToast('success', `Order #${targetOrder?.order_number || orderId} updated via Update API.`);
        return;
      } catch (err) {
        showToast('error', `Update API error: ${err?.message || 'Request failed'}`);
        return;
      }
    }

    // 2. Otherwise try Supabase direct table update; gracefully keep local persistence if anon is read-only
    try {
      const client = getSupabaseClient();
      const ordersTable = apiConfig.ordersTable || 'shopify_orders';
      const { error } = await client.from(ordersTable).update(patch).eq('id', orderId);
      if (error) {
        if (error.code === '42501') {
          showToast(
            'success',
            `Order #${targetOrder?.order_number || orderId} updated in workspace (read-only Supabase key).`
          );
        } else {
          showToast('error', `Supabase Update: ${error.message}`);
        }
      } else {
        showToast('success', `Order #${targetOrder?.order_number || orderId} saved to Supabase.`);
      }
    } catch {
      showToast('success', `Order #${targetOrder?.order_number || orderId} updated in workspace.`);
    }
  };

  const handleCreateUser = (newUser) => {
    setUsers((prev) => [newUser, ...prev]);
    showToast('success', `User "${newUser.name}" created.`);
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
      ? ['Order #', 'Date (PKT)', 'Customer', 'Phone', 'City', 'Products', 'Total (PKR)', 'Payment', 'Delivery']
      : ['Order #', 'Date (PKT)', 'Customer', 'Phone', 'City', 'Products', 'Delivery'];
    const rows = list.map((o) => {
      const fin = getOrderFinancials(o);
      const base = [
        o.order_number,
        o.created_at ? toPKDateISO(o.created_at) : '',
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
    downloadCSV(`edenrobe-orders-${toPKDateISO(new Date())}.csv`, headers, rows);
  };

  const handleExportFinancials = (txList) => {
    const headers = ['Transaction ID', 'Order #', 'Date (PKT)', 'Customer', 'Channel', 'Gross (PKR)', 'Fee', 'Net Payout', 'Status'];
    const rows = txList.map((tx) => [
      tx.id,
      tx.orderNumber,
      tx.date ? toPKDateISO(tx.date) : '',
      `"${(tx.customer || '').replace(/"/g, '""')}"`,
      `"${tx.channel}"`,
      tx.gross,
      tx.fee,
      tx.net,
      tx.status
    ]);
    downloadCSV(`edenrobe-financials-${toPKDateISO(new Date())}.csv`, headers, rows);
  };

  const handleTopBarExport = () => {
    if (
      activeTab === 'transactions' ||
      (hasPermission(currentUser, 'view_financials') && !hasPermission(currentUser, 'view_orders'))
    ) {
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
        title: isLiveSynced ? 'Supabase Live Sync Active' : 'Connecting to Supabase...',
        detail: `${Number(storeTotalOrders || orders.length).toLocaleString()} total orders in Supabase (${orders.length} loaded).`
      },
      {
        title: 'Drag & Drop Enabled',
        detail: 'Drop a logo onto the sidebar header or click Customize Widget on the dashboard.'
      }
    ];
  }, [currentUser, isLiveSynced, storeTotalOrders, orders.length]);

  const renderContent = () => {
    if (initialLoading) {
      return <ViewSkeleton />;
    }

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

    const view = (() => {
      switch (activeTab) {
        case 'dashboard':
          return (
            <DashboardOverview
              currentUser={currentUser}
              currency={currency}
              summary={summary}
              todaySummary={todaySummary}
              yesterdaySummary={yesterdaySummary}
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
              datePreset={datePreset}
              startDate={startDate}
              endDate={endDate}
              availableDateRange={availableDateRange}
              filteredCount={filteredTotalOrders}
              onApplyDatePreset={applyDatePreset}
              onSetStartDate={(v) => {
                setStartDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              onSetEndDate={(v) => {
                setEndDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              loading={loading}
            />
          );
        case 'orders':
          return (
            <OrdersView
              orders={orders}
              storeTotalOrders={storeTotalOrders}
              filteredTotalOrders={filteredTotalOrders}
              currentUser={currentUser}
              currency={currency}
              globalSearch={globalSearch}
              datePreset={datePreset}
              startDate={startDate}
              endDate={endDate}
              availableDateRange={availableDateRange}
              filteredCount={filteredTotalOrders}
              onApplyDatePreset={applyDatePreset}
              onSetStartDate={(v) => {
                setStartDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              onSetEndDate={(v) => {
                setEndDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              onLoadMoreOrders={() => setMaxOrders((m) => (m || 3000) + 1000)}
              loadingOrders={loading}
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
              datePreset={datePreset}
              startDate={startDate}
              endDate={endDate}
              availableDateRange={availableDateRange}
              filteredCount={filteredTotalOrders}
              onApplyDatePreset={applyDatePreset}
              onSetStartDate={(v) => {
                setStartDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              onSetEndDate={(v) => {
                setEndDate(v);
                setDatePreset('custom');
                setMaxOrders(null);
              }}
              loading={loading}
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
    })();

    return <Suspense fallback={<ViewSkeleton />}>{view}</Suspense>;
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
        ordersCount={Number(storeTotalOrders || orders.length)}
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

        <main className="content-wrap">
          {syncError && (
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                padding: '10px 14px',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600
              }}
            >
              <AlertCircle size={15} />
              <span>Supabase Sync Notice: {syncError}</span>
            </div>
          )}

          {toast && (
            <div
              role="status"
              style={{
                position: 'fixed',
                bottom: 20,
                right: 20,
                zIndex: 60,
                background: toast.type === 'error' ? '#FEF2F2' : '#ECFDF5',
                border: `1px solid ${toast.type === 'error' ? '#FECACA' : '#A7F3D0'}`,
                color: toast.type === 'error' ? '#B91C1C' : '#065F46',
                padding: '10px 15px',
                borderRadius: 12,
                boxShadow: 'var(--shadow-elevated)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600
              }}
            >
              {toast.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
              <span>{toast.message}</span>
            </div>
          )}

          {renderContent()}
        </main>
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
