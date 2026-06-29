import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

// Modal
export function Modal({ open, onClose, title, children, size = '' }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size}`}>
        <div className="modal-header">
          <span style={{ fontWeight: 700, fontSize: 15 }}>{title}</span>
          <button className="btn btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Alert
export function Alert({ type = 'info', children }) {
  const cfg = {
    info: { cls: 'alert-info', Icon: Info },
    error: { cls: 'alert-error', Icon: AlertCircle },
    success: { cls: 'alert-success', Icon: CheckCircle },
    warning: { cls: 'alert-warning', Icon: AlertTriangle },
  };
  const { cls, Icon } = cfg[type] || cfg.info;
  return (
    <div className={`alert ${cls}`}>
      <Icon size={16} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>{children}</div>
    </div>
  );
}

// Badge
export function RoleBadge({ role }) {
  const map = {
    SUPER_ADMIN: ['badge-purple', 'Super Admin'],
    DOS: ['badge-blue', 'Director of Studies'],
    TEACHER: ['badge-green', 'Teacher'],
  };
  const [cls, label] = map[role] || ['badge-gray', role];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function StatusBadge({ status }) {
  const map = {
    active: 'badge-green', inactive: 'badge-gray', suspended: 'badge-red',
    graduated: 'badge-purple', transferred: 'badge-amber',
    open: 'badge-green', closed: 'badge-red', future: 'badge-amber',
    draft: 'badge-gray', submitted: 'badge-amber', approved: 'badge-green', locked: 'badge-blue',
  };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
}

export function GradeBadge({ grade }) {
  return <span className={`grade-${grade}`}>{grade}</span>;
}

// Avatar
export function Avatar({ name, role, size = 'md' }) {
  const colors = { SUPER_ADMIN: 'av-purple', DOS: 'av-blue', TEACHER: 'av-green', default: 'av-teal' };
  const color = colors[role] || colors.default;
  const initials = name?.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';
  return <div className={`avatar av-${size} ${color}`}>{initials}</div>;
}

// Loading
export function Spinner({ size = 20 }) {
  return <div className="spinner" style={{ width: size, height: size }} />;
}

export function LoadingPage() {
  return (
    <div className="loading-page">
      <Spinner size={36} />
      <p style={{ color: 'var(--muted)' }}>Loading...</p>
    </div>
  );
}

// Table empty state
export function EmptyState({ message = 'No records found', icon }) {
  return (
    <div className="empty-state">
      {icon && <div style={{ marginBottom: 8 }}>{icon}</div>}
      <p>{message}</p>
    </div>
  );
}

// Confirm modal
export function ConfirmModal({ open, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title || 'Confirm Action'}>
      <div className="modal-body">
        <p style={{ color: 'var(--muted)' }}>{message}</p>
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? <Spinner size={14} /> : 'Confirm'}
        </button>
      </div>
    </Modal>
  );
}

// Form helpers
export function FormGroup({ label, children, required }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && <span style={{ color: 'var(--red)', marginLeft: 2 }}>*</span>}</label>
      {children}
    </div>
  );
}

export function Select({ value, onChange, options, placeholder, disabled, className }) {
  return (
    <select
      className={`form-control ${className || ''}`}
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

// Page header
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>{title}</h1>
        {subtitle && <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8 }}>{actions}</div>}
    </div>
  );
}

// Stats card
export function StatCard({ value, label, color = 'var(--blue)', icon: Icon }) {
  return (
    <div className="stat-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="stat-val" style={{ color }}>{value}</div>
          <div className="stat-lbl">{label}</div>
        </div>
        {Icon && <Icon size={20} color={color} opacity={.6} />}
      </div>
    </div>
  );
}
