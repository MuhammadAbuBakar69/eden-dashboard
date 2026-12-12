import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  Edit3,
  Trash2,
  Eye,
  Search,
  Check,
  Power
} from 'lucide-react';
import { PERMISSIONS, ROLE_PRESETS, getInitials } from '../data/rbac';
import ModalDialog from './ModalDialog';

const AVATAR_COLORS = ['#0A8754', '#3B5BDB', '#D97706', '#06B6D4', '#7C3AED', '#DC2626'];

export default function UsersRolesView({
  users,
  currentUser,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onSwitchUser
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Create / Edit dialog state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('finance');
  const [formPermissions, setFormPermissions] = useState(ROLE_PRESETS.finance.permissions);
  const [formError, setFormError] = useState('');

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openCreateModal = (presetRole = 'finance') => {
    setEditingId(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('pass123');
    setFormRole(presetRole);
    setFormPermissions(ROLE_PRESETS[presetRole]?.permissions || ['view_dashboard']);
    setFormError('');
    setEditorOpen(true);
  };

  const openEditModal = (user) => {
    setEditingId(user.id);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormPassword(user.password || 'pass123');
    setFormRole(user.role || 'custom');
    setFormPermissions(user.permissions || []);
    setFormError('');
    setEditorOpen(true);
  };

  const handleRoleChange = (roleKey) => {
    setFormRole(roleKey);
    if (roleKey !== 'custom' && ROLE_PRESETS[roleKey]) {
      setFormPermissions([...ROLE_PRESETS[roleKey].permissions]);
    }
  };

  const togglePermission = (permKey) => {
    setFormRole('custom');
    setFormPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey]
    );
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      setFormError('Full name and email address are required.');
      return;
    }

    const emailLower = formEmail.trim().toLowerCase();
    const duplicate = users.find(
      (u) => u.email.toLowerCase() === emailLower && u.id !== editingId
    );
    if (duplicate) {
      setFormError('A user with this email already exists.');
      return;
    }

    const finalPermissions =
      formRole === 'admin' ? ROLE_PRESETS.admin.permissions : formPermissions;

    if (editingId) {
      onUpdateUser(editingId, {
        name: formName.trim(),
        email: formEmail.trim(),
        password: formPassword || 'pass123',
        role: formRole,
        permissions: finalPermissions
      });
    } else {
      onCreateUser({
        id: `usr-${Date.now()}`,
        name: formName.trim(),
        email: formEmail.trim(),
        password: formPassword || 'pass123',
        role: formRole,
        permissions: finalPermissions,
        status: 'active',
        avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
        createdAt: new Date().toISOString().slice(0, 10)
      });
    }
    setEditorOpen(false);
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (ROLE_PRESETS[u.role]?.label || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, search, roleFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Users &amp; Role-Based Access</h1>
          <p className="page-header__subtitle">
            Admin control center: create team accounts (Finance, Order Manager, Inventory, or Custom) and test any view live
          </p>
        </div>

        <button type="button" className="btn-emerald" onClick={() => openCreateModal('finance')}>
          <UserPlus size={15} /> Create New User
        </button>
      </div>

      {/* Role Template Quick-Create Cards */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-card--revenue" style={{ minHeight: 118 }}>
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">Finance Role Preset</span>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '4px 10px', fontSize: 11.5, background: '#FFFFFF' }}
              onClick={() => openCreateModal('finance')}
            >
              + Add Finance User
            </button>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 8 }}>
            Views all financial metrics, Income/Expense analytics, Transactions ledger &amp; CSV exports.
          </div>
        </div>

        <div className="kpi-card kpi-card--orders" style={{ minHeight: 118 }}>
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">Order Manager Preset</span>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '4px 10px', fontSize: 11.5, background: '#FFFFFF' }}
              onClick={() => openCreateModal('order_manager')}
            >
              + Add Order Manager
            </button>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 8 }}>
            Views the order list, shipping addresses, fulfillment queue &amp; product stock counts.
          </div>
        </div>

        <div className="kpi-card kpi-card--customers" style={{ minHeight: 118 }}>
          <div className="kpi-card__watermark" />
          <div className="kpi-card__top">
            <span className="kpi-card__label">Active Team Accounts</span>
            <div className="kpi-card__icon-box">
              <ShieldCheck size={18} color="#2F4898" />
            </div>
          </div>
          <div className="kpi-card__value" style={{ fontSize: 24, margin: '6px 0 2px' }}>
            {users.filter((u) => u.status === 'active').length} / {users.length}
          </div>
          <div className="kpi-card__delta">Click &ldquo;Preview View&rdquo; on any row to test permissions</div>
        </div>
      </div>

      {/* Users Table */}
      <div className="surface-card">
        <div className="surface-card__header">
          <h2 className="surface-card__title" id="users-table-heading">
            Team Members &amp; Permissions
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
                placeholder="Search user or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: 170 }}
              />
            </label>

            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: 9,
                border: '1px solid var(--border-default)',
                fontSize: 12.5,
                background: '#FFFFFF'
              }}
            >
              <option value="all">All Roles</option>
              {Object.values(ROLE_PRESETS).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="users-table-heading">
          <table className="core-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Granted Access</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const roleMeta = ROLE_PRESETS[user.role] || ROLE_PRESETS.custom;
                const isSelf = user.id === currentUser?.id;
                const permLabels =
                  user.role === 'admin'
                    ? ['All Data & Admin Controls']
                    : (user.permissions || []).map(
                        (k) => PERMISSIONS.find((p) => p.key === k)?.label || k
                      );

                return (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            background: user.avatarColor || '#0A8754',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          {getInitials(user.name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            {user.name}{' '}
                            {isSelf && (
                              <span style={{ fontSize: 10.5, color: 'var(--emerald)', fontWeight: 700 }}>
                                (You)
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className={`status-pill ${roleMeta.badgeClass}`}>{roleMeta.label}</span>
                    </td>

                    <td style={{ maxWidth: 320 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {permLabels.slice(0, 3).map((lbl, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: 11,
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: '#F1F5F9',
                              color: 'var(--text-secondary)',
                              fontWeight: 500
                            }}
                          >
                            {lbl}
                          </span>
                        ))}
                        {permLabels.length > 3 && (
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '2px 4px' }}>
                            +{permLabels.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`status-pill ${
                          user.status === 'active' ? 'status-pill--success' : 'status-pill--danger'
                        }`}
                      >
                        {user.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {user.status === 'active' && !isSelf && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '5px 9px', fontSize: 11.5 }}
                            onClick={() => onSwitchUser(user.id)}
                            title="Switch to this user to preview their exact dashboard permissions"
                          >
                            <Eye size={12} /> Preview View
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '5px 8px' }}
                          onClick={() => openEditModal(user)}
                          title="Edit user & permissions"
                          aria-label={`Edit ${user.name}`}
                        >
                          <Edit3 size={13} />
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              className="btn-outline"
                              style={{ padding: '5px 8px' }}
                              onClick={() =>
                                onUpdateUser(user.id, {
                                  status: user.status === 'active' ? 'inactive' : 'active'
                                })
                              }
                              title={user.status === 'active' ? 'Suspend user' : 'Activate user'}
                              aria-label={
                                user.status === 'active'
                                  ? `Suspend ${user.name}`
                                  : `Activate ${user.name}`
                              }
                            >
                              <Power size={13} color={user.status === 'active' ? '#D97706' : '#0A8754'} />
                            </button>
                            <button
                              type="button"
                              className="btn-outline"
                              style={{ padding: '5px 8px', borderColor: '#FECACA', color: '#DC2626' }}
                              onClick={() => setDeleteTarget(user)}
                              title="Delete user"
                              aria-label={`Delete ${user.name}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit User Dialog */}
      <ModalDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        titleId="user-editor-title"
        title={editingId ? 'Edit User & Permissions' : 'Create New User'}
        subtitle="Assign a role preset or customize granular module permissions"
        wide
      >
        <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {formError && (
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#DC2626',
                padding: '8px 12px',
                borderRadius: 9,
                fontSize: 12,
                fontWeight: 600
              }}
            >
              {formError}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="usr-name" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Full Name
              </label>
              <input
                id="usr-name"
                type="text"
                required
                autofocus
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Omar Farooq"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
              />
            </div>

            <div>
              <label htmlFor="usr-email" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Email Address
              </label>
              <input
                id="usr-email"
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="omar@corelystic.com"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="usr-role" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Role Preset
              </label>
              <select
                id="usr-role"
                value={formRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--border-default)',
                  fontSize: 13,
                  background: '#FFFFFF'
                }}
              >
                {Object.values(ROLE_PRESETS).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="usr-pass" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Login Password
              </label>
              <input
                id="usr-pass"
                type="text"
                required
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                placeholder="Set user password"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
              />
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>
              Granular Permissions ({formRole === 'admin' ? 'All Enabled' : `${formPermissions.length} Selected`})
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: 8,
                maxHeight: 250,
                overflowY: 'auto',
                padding: 2
              }}
            >
              {PERMISSIONS.map((perm) => {
                const checked =
                  formRole === 'admin' || formPermissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 9,
                      padding: '9px 10px',
                      borderRadius: 10,
                      border: `1px solid ${checked ? 'var(--emerald-border)' : 'var(--border-default)'}`,
                      background: checked ? '#F6FEF9' : '#FFFFFF',
                      cursor: formRole === 'admin' ? 'default' : 'pointer'
                    }}
                  >
                    <input
                      type="checkbox"
                      className="core-checkbox"
                      checked={checked}
                      disabled={formRole === 'admin'}
                      onChange={() => togglePermission(perm.key)}
                      style={{ marginTop: 2 }}
                    />
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>{perm.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                        {perm.description}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn-outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-emerald">
              <Check size={14} /> {editingId ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete User Confirmation Dialog (Cancel gets autofocus per Modern Web Guidance) */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        titleId="delete-user-confirm-title"
        title="Delete User Account?"
        subtitle="This action immediately revokes access for this account."
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> ({deleteTarget.email})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                autofocus
                className="btn-outline"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-emerald"
                style={{ background: '#DC2626' }}
                onClick={() => {
                  onDeleteUser(deleteTarget.id);
                  setDeleteTarget(null);
                }}
              >
                Delete User
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
