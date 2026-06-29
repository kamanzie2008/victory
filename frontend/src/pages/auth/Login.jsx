import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Eye, EyeOff, LogIn } from 'lucide-react';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner } from '../../components/common';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) { setError('All fields required'); return; }
    setLoading(true); setError('');
    try {
      const res = await authAPI.login(form);
      login(res.data.data, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'linear-gradient(135deg,#1e3a8a 0%,#1d4ed8 60%,#2563eb 100%)' }}>
      {/* Left branding panel */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem', color: '#fff' }}>
        <div style={{ maxWidth: 420 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
            <div style={{ width: 52, height: 52, background: 'rgba(255,255,255,.15)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <GraduationCap size={28} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Victoir Academy</div>
              <div style={{ fontSize: 12, opacity: .7 }}>VASIRAMS — Academic Management</div>
            </div>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: '1rem', lineHeight: 1.2 }}>Managing excellence,<br />one record at a time.</h2>
          <p style={{ opacity: .75, lineHeight: 1.8 }}>A complete school management system for students, teachers, marks, report cards, and academic analytics.</p>
          <div style={{ marginTop: '2rem', display: 'flex', gap: 24 }}>
            {[['Students', 'Managed centrally'], ['Reports', 'Auto-generated'], ['Analytics', 'Real-time']].map(([t, s]) => (
              <div key={t}>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{t}</div>
                <div style={{ fontSize: 12, opacity: .7 }}>{s}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right login form */}
      <div style={{ width: 440, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Sign in</h1>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>Welcome back! Enter your credentials to continue.</p>
          </div>

          {error && <Alert type="error">{error}</Alert>}

          <div style={{ background: 'var(--blue-lt)', border: '1px solid var(--blue-bd)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: '1.25rem', fontSize: 12, color: 'var(--blue)' }}>
            <strong>Demo:</strong> superadmin / password
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Username or Email</label>
              <input className="form-control" placeholder="Enter username or email" value={form.username}
                onChange={e => setForm(p => ({ ...p, username: e.target.value }))} autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input className="form-control" type={showPass ? 'text' : 'password'} placeholder="Enter password"
                  value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  style={{ paddingRight: 40 }} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button className="btn btn-primary btn-full" type="submit" disabled={loading} style={{ marginTop: 8, padding: '11px' }}>
              {loading ? <Spinner size={16} /> : <LogIn size={16} />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
            No account yet?{' '}
            <Link to="/register" style={{ color: 'var(--blue)', fontWeight: 600 }}>Register as Super Admin</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
