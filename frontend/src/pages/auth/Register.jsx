import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Eye, EyeOff, UserPlus, CheckCircle } from 'lucide-react';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner } from '../../components/common';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', username: '', email: '', phone: '', password: '', confirm_password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    if (!form.first_name || !form.last_name || !form.username || !form.email || !form.password)
      return 'All required fields must be filled';
    if (form.password.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(form.password)) return 'Password must contain at least one uppercase letter';
    if (!/[0-9]/.test(form.password)) return 'Password must contain at least one number';
    if (form.password !== form.confirm_password) return 'Passwords do not match';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true); setError('');
    try {
      const res = await authAPI.register({ first_name: form.first_name, last_name: form.last_name, username: form.username, email: form.email, phone: form.phone, password: form.password, role: 'SUPER_ADMIN' });
      login(res.data.data, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const checks = [
    { label: 'At least 8 characters', ok: form.password.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(form.password) },
    { label: 'Number included', ok: /[0-9]/.test(form.password) },
    { label: 'Passwords match', ok: form.password && form.password === form.confirm_password },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 56, height: 56, background: 'var(--blue)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <GraduationCap size={28} color="#fff" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Create Super Admin Account</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>Set up your school management system</p>
        </div>

        <div className="card" style={{ padding: '2rem' }}>
          <div className="alert alert-info" style={{ fontSize: 12, marginBottom: '1.5rem' }}>
            <CheckCircle size={14} style={{ flexShrink: 0 }} />
            <span>This creates the <strong>first Super Admin</strong> account with full system access.</span>
          </div>

          {error && <Alert type="error">{error}</Alert>}

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input className="form-control" placeholder="First name" value={form.first_name} onChange={set('first_name')} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="form-control" placeholder="Last name" value={form.last_name} onChange={set('last_name')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Username *</label>
              <input className="form-control" placeholder="e.g. superadmin" value={form.username} onChange={set('username')} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input className="form-control" type="email" placeholder="admin@school.edu" value={form.email} onChange={set('email')} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-control" placeholder="08000000000" value={form.phone} onChange={set('phone')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <div style={{ position: 'relative' }}>
                <input className="form-control" type={showPass ? 'text' : 'password'} placeholder="Min 8 chars, uppercase + number"
                  value={form.password} onChange={set('password')} style={{ paddingRight: 40 }} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Password strength */}
            {form.password && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: -6, marginBottom: '1rem' }}>
                {checks.map(c => (
                  <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: c.ok ? 'var(--green)' : 'var(--muted)' }}>
                    <CheckCircle size={11} /> {c.label}
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input className="form-control" type="password" placeholder="Repeat password"
                value={form.confirm_password} onChange={set('confirm_password')} />
            </div>

            <button className="btn btn-primary btn-full" type="submit" disabled={loading} style={{ padding: '11px', marginTop: 4 }}>
              {loading ? <Spinner size={16} /> : <UserPlus size={16} />}
              {loading ? 'Creating account...' : 'Create Super Admin Account'}
            </button>
          </form>

          <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--blue)', fontWeight: 600 }}>Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
