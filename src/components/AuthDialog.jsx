import React, { useState } from 'react';
import { LogIn } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { ROLE_PRESETS } from '../data/rbac';

export default function AuthDialog({ open, onClose, users, onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const match = users.find(
      (u) =>
        u.email.toLowerCase() === email.trim().toLowerCase() &&
        (u.password || 'pass123') === password
    );

    if (!match) {
      setError('Invalid email or password.');
      return;
    }
    if (match.status !== 'active') {
      setError('This account has been suspended by the administrator.');
      return;
    }
    setError('');
    onLoginSuccess(match.id);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="auth-dialog-title"
      title="Sign In to Corelystic"
      subtitle="Authenticate with an Admin, Finance, Order Manager, or custom user account"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && (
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
            {error}
          </div>
        )}

        <div>
          <label htmlFor="auth-email" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autofocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="euglamar@fain.com"
            style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
          />
        </div>

        <div>
          <label htmlFor="auth-password" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border-default)', fontSize: 13 }}
          />
        </div>

        <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
            Quick-Fill Demo Accounts:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {users
              .filter((u) => u.status === 'active')
              .slice(0, 4)
              .map((u) => {
                const roleLabel = ROLE_PRESETS[u.role]?.label || 'Custom';
                return (
                  <button
                    key={u.id}
                    type="button"
                    className="btn-outline"
                    style={{ fontSize: 11, padding: '4px 9px' }}
                    onClick={() => {
                      setEmail(u.email);
                      setPassword(u.password || 'pass123');
                      setError('');
                    }}
                  >
                    {u.name} ({roleLabel})
                  </button>
                );
              })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-emerald">
            <LogIn size={14} /> Sign In
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
