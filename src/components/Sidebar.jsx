import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutGrid,
  Users,
  ShoppingBag,
  Box,
  RefreshCw,
  Target,
  BarChart2,
  Tag,
  HelpCircle,
  Settings,
  PanelLeft,
  ShieldCheck,
  ChevronsUpDown,
  LogIn,
  Check
} from 'lucide-react';
import { BrandLogoDropzone } from './BrandLogo';
import { ROLE_PRESETS, canAccessNav, hasPermission, getInitials } from '../data/rbac';

const MAIN_NAV = [
  { id: 'dashboard', label: 'Dashboards', icon: LayoutGrid },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Box },
  { id: 'transactions', label: 'Transactions', icon: RefreshCw }
];

const GROWTH_NAV = [
  { id: 'goals', label: 'Goals & Target', icon: Target },
  { id: 'performance', label: 'Sales Performance', icon: BarChart2 },
  { id: 'marketing', label: 'Marketing', icon: Tag }
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  currentUser,
  allUsers,
  onSwitchUser,
  onOpenAuthDialog,
  brand,
  onUpdateBrand,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  ordersCount
}) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef(null);

  const canCustomize = hasPermission(currentUser, 'customize_dashboard');
  const isAdmin = hasPermission(currentUser, 'manage_users');

  useEffect(() => {
    const onDocClick = (e) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocClick);
    return () => document.removeEventListener('pointerdown', onDocClick);
  }, []);

  const visibleMain = MAIN_NAV.filter((item) => canAccessNav(currentUser, item.id));
  const visibleGrowth = GROWTH_NAV.filter((item) => canAccessNav(currentUser, item.id));

  const roleMeta = ROLE_PRESETS[currentUser?.role] || ROLE_PRESETS.custom;

  const handleNavClick = (id) => {
    onSelectTab(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.35)',
            zIndex: 25
          }}
        />
      )}

      <aside
        className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${
          mobileOpen ? 'sidebar--mobile-open' : ''
        }`}
        aria-label="Primary Navigation"
      >
        <div>
          <div className="sidebar__brand-row">
            <BrandLogoDropzone
              brand={brand}
              onUpdateBrand={onUpdateBrand}
              canCustomize={canCustomize}
              collapsed={collapsed}
              compact
            />

            <button
              type="button"
              className="sidebar__collapse-btn"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <PanelLeft size={16} />
            </button>
          </div>

          <div className="sidebar__nav-sections">
            {visibleMain.length > 0 && (
              <div>
                {!collapsed && <div className="nav-group__label">MAIN NAVIGATION</div>}
                <ul className="nav-group__list">
                  {visibleMain.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`nav-item ${active ? 'nav-item--active' : ''}`}
                          onClick={() => handleNavClick(item.id)}
                          title={collapsed ? item.label : undefined}
                        >
                          <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                          {!collapsed && <span>{item.label}</span>}
                          {!collapsed && item.id === 'orders' && ordersCount > 0 && (
                            <span className="nav-item__badge">{ordersCount}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {visibleGrowth.length > 0 && (
              <div>
                {!collapsed && <div className="nav-group__label">GROWTH TOOLS</div>}
                <ul className="nav-group__list">
                  {visibleGrowth.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`nav-item ${active ? 'nav-item--active' : ''}`}
                          onClick={() => handleNavClick(item.id)}
                          title={collapsed ? item.label : undefined}
                        >
                          <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                          {!collapsed && <span>{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {isAdmin && (
              <div>
                {!collapsed && <div className="nav-group__label">ADMINISTRATION</div>}
                <ul className="nav-group__list">
                  <li>
                    <button
                      type="button"
                      className={`nav-item ${activeTab === 'users' ? 'nav-item--active' : ''}`}
                      onClick={() => handleNavClick('users')}
                      title={collapsed ? 'Users & Roles' : undefined}
                    >
                      <ShieldCheck size={17} strokeWidth={activeTab === 'users' ? 2.2 : 1.8} />
                      {!collapsed && <span>Users &amp; Roles</span>}
                      {!collapsed && (
                        <span className="nav-item__badge">{allUsers.length}</span>
                      )}
                    </button>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="sidebar__footer" ref={switcherRef}>
          <ul className="nav-group__list">
            <li>
              <button
                type="button"
                className={`nav-item ${activeTab === 'help' ? 'nav-item--active' : ''}`}
                onClick={() => handleNavClick('help')}
                title={collapsed ? 'Help Center' : undefined}
              >
                <HelpCircle size={17} strokeWidth={1.8} />
                {!collapsed && <span>Help Center</span>}
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-item ${activeTab === 'settings' ? 'nav-item--active' : ''}`}
                onClick={() => handleNavClick('settings')}
                title={collapsed ? 'Settings' : undefined}
              >
                <Settings size={17} strokeWidth={1.8} />
                {!collapsed && <span>Settings</span>}
              </button>
            </li>
          </ul>

          <div style={{ position: 'relative' }}>
            {switcherOpen && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 8px)',
                  left: 0,
                  width: collapsed ? 250 : '100%',
                  minWidth: 230,
                  background: '#FFFFFF',
                  border: '1px solid var(--border-default)',
                  borderRadius: 12,
                  boxShadow: 'var(--shadow-elevated)',
                  padding: 8,
                  zIndex: 50
                }}
              >
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: 'var(--text-faint)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    padding: '4px 8px 6px'
                  }}
                >
                  Switch Active Account
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 220, overflowY: 'auto' }}>
                  {allUsers
                    .filter((u) => u.status === 'active')
                    .map((u) => {
                      const uRole = ROLE_PRESETS[u.role] || ROLE_PRESETS.custom;
                      const isCurrent = u.id === currentUser?.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            onSwitchUser(u.id);
                            setSwitcherOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 9,
                            width: '100%',
                            padding: '7px 8px',
                            borderRadius: 8,
                            border: 'none',
                            background: isCurrent ? '#EEF2FF' : 'transparent',
                            cursor: 'pointer',
                            textAlign: 'left'
                          }}
                        >
                          <div
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: '50%',
                              background: u.avatarColor || '#0A8754',
                              color: '#FFF',
                              fontSize: 10.5,
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {getInitials(u.name)}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: 'var(--text-primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                            >
                              {u.name}
                            </div>
                            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                              {uRole.label}
                            </div>
                          </div>
                          {isCurrent && <Check size={14} color="#0A8754" />}
                        </button>
                      );
                    })}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 6, paddingTop: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onOpenAuthDialog();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '7px 8px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--emerald)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <LogIn size={14} /> Sign In with Credentials
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              className="user-switcher-btn"
              onClick={() => setSwitcherOpen((o) => !o)}
              aria-expanded={switcherOpen}
              title="Switch user or view role"
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: currentUser?.avatarColor || '#1E293B',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {getInitials(currentUser?.name)}
              </div>

              {!collapsed && (
                <>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {currentUser?.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {currentUser?.email} · {roleMeta.label}
                    </div>
                  </div>
                  <ChevronsUpDown size={15} color="#94A3B8" style={{ flexShrink: 0 }} />
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
