import React, { useState } from 'react';
import {
  RotateCcw,
  HelpCircle,
  Shield,
  Sliders,
  Image,
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { BrandLogoDropzone } from './BrandLogo';
import { DEFAULT_API_CONFIG, hasPermission } from '../data/rbac';
import { testSupabaseConnection } from '../services/shopifyService';

export function SettingsView({
  brand,
  onUpdateBrand,
  currency,
  onChangeCurrency,
  onResetLayout,
  currentUser,
  apiConfig,
  onUpdateApiConfig,
  onRefresh
}) {
  const canCustomize = hasPermission(currentUser, 'customize_dashboard');
  const isAdmin = hasPermission(currentUser, 'manage_users');
  const [storeName, setStoreName] = useState(brand.name || 'edenrobe');

  const [cfgForm, setCfgForm] = useState(apiConfig || DEFAULT_API_CONFIG);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await testSupabaseConnection();
      setTestResult(res);
    } catch (err) {
      setTestResult({ ok: false, latencyMs: 0, message: err?.message || 'Connection failed' });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveApiConfig = (e) => {
    e.preventDefault();
    onUpdateApiConfig(cfgForm);
    setTimeout(() => {
      onRefresh?.();
    }, 100);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Store &amp; Dashboard Settings</h1>
          <p className="page-header__subtitle">
            Manage Supabase Shopify API endpoints, drag &amp; drop brand logo, and currency preferences
          </p>
        </div>
      </div>

      {/* Supabase & Shopify API Configuration */}
      <div className="surface-card">
        <div className="surface-card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={16} color="#0A8754" />
            <h2 className="surface-card__title">Supabase &amp; Shopify API Configuration</h2>
          </div>

          <button
            type="button"
            className="btn-outline"
            onClick={handleTestConnection}
            disabled={testing}
          >
            <RefreshCw size={13} className={testing ? 'spin-icon' : ''} />
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
        </div>

        {testResult && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 14px',
              borderRadius: 10,
              background: testResult.ok ? '#ECFDF5' : '#FEF2F2',
              border: `1px solid ${testResult.ok ? '#A7F3D0' : '#FECACA'}`,
              color: testResult.ok ? '#065F46' : '#B91C1C',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600
            }}
          >
            {testResult.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            {testResult.ok
              ? `Connected to Supabase (${testResult.latencyMs}ms) — ${Number(
                  testResult.totalOrders
                ).toLocaleString()} orders & ${Number(
                  testResult.totalCustomers
                ).toLocaleString()} customers live.`
              : `Connection Error: ${testResult.message}`}
          </div>
        )}

        <form onSubmit={handleSaveApiConfig} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            <div>
              <label htmlFor="cfg-sb-url" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Supabase Store API URL
              </label>
              <input
                id="cfg-sb-url"
                type="url"
                disabled={!isAdmin}
                value={cfgForm.supabaseUrl}
                onChange={(e) => setCfgForm({ ...cfgForm, supabaseUrl: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>

            <div>
              <label htmlFor="cfg-sb-key" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Supabase Publishable / Anon Key
              </label>
              <input
                id="cfg-sb-key"
                type="text"
                disabled={!isAdmin}
                value={cfgForm.supabaseAnonKey}
                onChange={(e) => setCfgForm({ ...cfgForm, supabaseAnonKey: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div>
              <label htmlFor="cfg-orders-tbl" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Orders &amp; Update API Table
              </label>
              <input
                id="cfg-orders-tbl"
                type="text"
                disabled={!isAdmin}
                value={cfgForm.ordersTable}
                onChange={(e) => setCfgForm({ ...cfgForm, ordersTable: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>

            <div>
              <label htmlFor="cfg-items-tbl" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Order Items / Products Table
              </label>
              <input
                id="cfg-items-tbl"
                type="text"
                disabled={!isAdmin}
                value={cfgForm.itemsTable}
                onChange={(e) => setCfgForm({ ...cfgForm, itemsTable: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>

            <div>
              <label htmlFor="cfg-cust-tbl" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Customers Table
              </label>
              <input
                id="cfg-cust-tbl"
                type="text"
                disabled={!isAdmin}
                value={cfgForm.customersTable}
                onChange={(e) => setCfgForm({ ...cfgForm, customersTable: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>

            <div>
              <label htmlFor="cfg-rpc" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Summary RPC Function
              </label>
              <input
                id="cfg-rpc"
                type="text"
                disabled={!isAdmin}
                value={cfgForm.summaryRpc}
                onChange={(e) => setCfgForm({ ...cfgForm, summaryRpc: e.target.value })}
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>

            <div>
              <label htmlFor="cfg-update-url" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Order Update API URL (Optional)
              </label>
              <input
                id="cfg-update-url"
                type="url"
                disabled={!isAdmin}
                value={cfgForm.updateApiUrl || ''}
                onChange={(e) => setCfgForm({ ...cfgForm, updateApiUrl: e.target.value })}
                placeholder="https://.../functions/v1/update-order"
                style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 12.5 }}
              />
            </div>
          </div>

          {isAdmin && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setCfgForm(DEFAULT_API_CONFIG);
                  onUpdateApiConfig(DEFAULT_API_CONFIG);
                }}
              >
                <RotateCcw size={13} /> Reset Defaults
              </button>
              <button type="submit" className="btn-emerald">
                Save &amp; Sync API
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Drag & Drop Logo Customizer */}
      <div className="surface-card">
        <div className="surface-card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Image size={16} color="#0A8754" />
            <h2 className="surface-card__title">Drag &amp; Drop Brand Logo</h2>
          </div>
          {!canCustomize && (
            <span className="status-pill status-pill--warning">Admin / Customize Permission Required</span>
          )}
        </div>

        <BrandLogoDropzone
          brand={brand}
          onUpdateBrand={onUpdateBrand}
          canCustomize={canCustomize}
          compact={false}
        />

        <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 240px' }}>
            <label htmlFor="store-brand-name" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
              Dashboard Brand Name
            </label>
            <input
              id="store-brand-name"
              type="text"
              disabled={!canCustomize}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
            />
          </div>
          {canCustomize && (
            <button
              type="button"
              className="btn-emerald"
              onClick={() => onUpdateBrand({ ...brand, name: storeName.trim() || 'edenrobe' })}
            >
              Update Brand Name
            </button>
          )}
        </div>
      </div>

      {/* Currency & Layout Preferences */}
      <div className="analytics-grid">
        <div className="surface-card">
          <div className="surface-card__header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sliders size={16} color="#3B5BDB" />
              <h2 className="surface-card__title">Display Currency</h2>
            </div>
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 0 }}>
            Defaults to PKR (Rs.) matching your Supabase Shopify store data. You can switch to USD anytime.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { id: 'PKR', label: 'PKR (Rs.)' },
              { id: 'USD', label: 'USD ($)' }
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeCurrency(c.id)}
                className={currency === c.id ? 'btn-emerald' : 'btn-outline'}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="surface-card">
          <div className="surface-card__header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <RotateCcw size={16} color="#0A8754" />
              <h2 className="surface-card__title">Widget Drag &amp; Drop Layout</h2>
            </div>
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 0 }}>
            Reset all reordered KPI cards, dashboard sections, and hidden widgets back to the default Corelystic layout.
          </p>
          <button type="button" className="btn-outline" onClick={onResetLayout}>
            <RotateCcw size={14} /> Reset Widget Layout
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpCenterView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Help Center</h1>
          <p className="page-header__subtitle">
            Quick guide to Supabase API sync, Drag &amp; Drop Customization, Brand Logo Upload, and Role Permissions
          </p>
        </div>
        <span className="status-pill status-pill--info">
          <HelpCircle size={13} /> Documentation
        </span>
      </div>

      <div className="kpi-grid">
        <div className="surface-card">
          <h2 className="surface-card__title" style={{ marginBottom: 8 }}>
            1. Drag &amp; Drop Logo
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Drag any PNG, SVG, or JPG logo directly onto the <strong>Corelystic</strong> logo in the top-left sidebar (or use the dropzone in Settings) to rebrand the dashboard instantly.
          </p>
        </div>

        <div className="surface-card">
          <h2 className="surface-card__title" style={{ marginBottom: 8 }}>
            2. Drag &amp; Drop Dashboard Widgets
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Click <strong>Customize Widget</strong> on the Overview page to drag &amp; drop KPI cards and dashboard sections into any order, or show/hide specific panels.
          </p>
        </div>

        <div className="surface-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Shield size={16} color="#0A8754" />
            <h2 className="surface-card__title">3. Admin User &amp; Role Control</h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Admins can create users under <strong>Users &amp; Roles</strong> (such as <em>Finance User</em> or <em>Order Manager</em>), customize granular permissions, and switch accounts from the bottom-left profile menu.
          </p>
        </div>
      </div>
    </div>
  );
}
