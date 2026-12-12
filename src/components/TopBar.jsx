import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  ChevronRight,
  Search,
  Bell,
  Upload,
  Menu,
  Shield,
  RefreshCw
} from 'lucide-react';
import { ROLE_PRESETS, hasPermission } from '../data/rbac';

const TAB_LABELS = {
  dashboard: 'Data',
  customers: 'Customers',
  orders: 'Orders',
  products: 'Products',
  transactions: 'Transactions',
  goals: 'Goals & Target',
  performance: 'Sales Performance',
  marketing: 'Marketing',
  users: 'Users & Roles',
  help: 'Help Center',
  settings: 'Settings'
};

export default function TopBar({
  activeTab,
  globalSearch,
  onGlobalSearchChange,
  onExportCSV,
  currentUser,
  onToggleMobileMenu,
  onRefresh,
  loading,
  isLiveSynced,
  notifications = []
}) {
  const searchRef = useRef(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const canExport = hasPermission(currentUser, 'export_data');
  const roleMeta = ROLE_PRESETS[currentUser?.role] || ROLE_PRESETS.custom;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocClick);
    return () => document.removeEventListener('pointerdown', onDocClick);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={17} />
        </button>

        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Home size={14} color="#94A3B8" />
          <span>Dashboards</span>
          <ChevronRight size={13} color="#94A3B8" />
          <span className="breadcrumbs__current">{TAB_LABELS[activeTab] || 'Data'}</span>
        </nav>

        <span
          className={`status-pill ${roleMeta.badgeClass}`}
          style={{ marginInlineStart: 6, fontSize: 11, padding: '2px 9px' }}
          title={roleMeta.description}
        >
          <Shield size={11} />
          {roleMeta.label}
        </span>
      </div>

      <label className="topbar__search" aria-label="Global search">
        <Search size={14} color="#94A3B8" style={{ flexShrink: 0 }} />
        <input
          ref={searchRef}
          type="search"
          placeholder="Search..."
          value={globalSearch}
          onChange={(e) => onGlobalSearchChange(e.target.value)}
        />
        <span className="kbd-hint">⌘ + F</span>
      </label>

      <div className="topbar__actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          title={isLiveSynced ? 'Live Supabase Sync Active — Click to refresh' : 'Demo Snapshot — Click to sync'}
          aria-label="Refresh store data"
        >
          <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
        </button>

        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell size={15} />
            <span
              style={{
                position: 'absolute',
                top: 7,
                right: 7,
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#0A8754'
              }}
            />
          </button>

          {notifOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: 300,
                background: '#FFFFFF',
                border: '1px solid var(--border-default)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-elevated)',
                padding: 12,
                zIndex: 40
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                Store Activity
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {notifications.map((n, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      background: '#F8FAFC',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12
                    }}
                  >
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{n.title}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>
                      {n.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {canExport && (
          <button type="button" className="btn-emerald" onClick={onExportCSV}>
            <span>Export</span>
            <Upload size={14} />
          </button>
        )}
      </div>
    </header>
  );
}
