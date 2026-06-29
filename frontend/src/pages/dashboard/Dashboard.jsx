import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, GraduationCap, BookOpen, ClipboardList, TrendingUp, Calendar, AlertCircle, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { analyticsAPI, academicAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, LoadingPage, Alert } from '../../components/common';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#1d4ed8', '#15803d', '#b45309', '#7c3aed', '#dc2626'];

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [activeYear, setActiveYear] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        if (hasRole('SUPER_ADMIN', 'DOS')) {
          const [aRes, yRes] = await Promise.all([analyticsAPI.get(), academicAPI.getActive()]);
          setAnalytics(aRes.data.data);
          setActiveYear(yRes.data.data);
        } else {
          const yRes = await academicAPI.getActive();
          setActiveYear(yRes.data.data);
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <LoadingPage />;

  const activeTerm = activeYear?.terms?.find(t => t.status === 'open');

  const genderData = analytics ? [
    { name: 'Male', value: analytics.students?.male || 0 },
    { name: 'Female', value: analytics.students?.female || 0 },
  ] : [];

  const subjectData = (analytics?.subjects || []).slice(0, 6).map(s => ({
    name: s.name?.length > 10 ? s.name.slice(0, 10) + '…' : s.name,
    avg: parseFloat(s.avg_score || 0).toFixed(1),
  }));

  const quickActions = [
    { label: 'Add Student', icon: GraduationCap, color: 'var(--blue)', to: '/students', roles: ['SUPER_ADMIN', 'DOS'] },
    { label: 'Enter Marks', icon: ClipboardList, color: 'var(--green)', to: '/marks', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
    { label: 'View Reports', icon: BookOpen, color: 'var(--purple)', to: '/reports', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
    { label: 'Manage Teachers', icon: Users, color: 'var(--amber)', to: '/teachers', roles: ['SUPER_ADMIN', 'DOS'] },
  ].filter(a => a.roles.some(r => hasRole(r)));

  return (
    <div className="page-content">
      {/* Welcome */}
      <div className="card mb-3" style={{ background: 'linear-gradient(135deg,#1d4ed8,#2563eb)', color: '#fff', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
              Welcome back, {user?.first_name}! 👋
            </h2>
            <p style={{ opacity: .85, fontSize: 13 }}>
              {user?.role?.replace('_', ' ')} — Victoir Academy Management System
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, opacity: .8, marginBottom: 2 }}>Academic Year</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{activeYear?.year_name || '—'}</div>
            {activeTerm && <div style={{ fontSize: 12, opacity: .8, marginTop: 2 }}>{activeTerm.term_name} · Open</div>}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {!activeYear && hasRole('SUPER_ADMIN', 'DOS') && (
        <Alert type="warning">
          <strong>No active academic year.</strong> Please create and activate an academic year to begin operations.
          <button className="btn btn-sm" style={{ marginLeft: 8, background: 'var(--amber)', color: '#fff' }} onClick={() => navigate('/academic-years')}>
            Setup Now →
          </button>
        </Alert>
      )}
      {activeYear && !activeTerm && hasRole('SUPER_ADMIN', 'DOS') && (
        <Alert type="info">
          <strong>No open term.</strong> Open a term to allow teachers to enter marks.
          <button className="btn btn-sm" style={{ marginLeft: 8, background: 'var(--blue)', color: '#fff' }} onClick={() => navigate('/academic-years')}>
            Open Term →
          </button>
        </Alert>
      )}

      {/* Stats */}
      {hasRole('SUPER_ADMIN', 'DOS') && analytics && (
        <div className="stat-grid">
          <StatCard value={analytics.students?.total || 0} label="Total Students" color="var(--blue)" icon={GraduationCap} />
          <StatCard value={analytics.students?.active || 0} label="Active Students" color="var(--green)" icon={CheckCircle} />
          <StatCard value={analytics.classes?.length || 0} label="Classes" color="var(--purple)" icon={BookOpen} />
          <StatCard value={`${analytics.marks?.pass_rate ? ((analytics.marks.passed / analytics.marks.total_marks) * 100).toFixed(0) : 0}%`} label="Pass Rate" color="var(--amber)" icon={TrendingUp} />
          <StatCard value={parseFloat(analytics.marks?.avg_score || 0).toFixed(1)} label="Avg Score" color="var(--teal)" icon={BarChart} />
          <StatCard value={analytics.students?.graduated || 0} label="Graduated" color="var(--green)" icon={GraduationCap} />
        </div>
      )}

      <div className="grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
        {/* Quick Actions */}
        <div className="card">
          <div className="card-header"><span className="card-title">Quick Actions</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {quickActions.map(a => (
              <button key={a.label} className="btn btn-secondary" onClick={() => navigate(a.to)}
                style={{ justifyContent: 'space-between', padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, background: a.color + '18', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <a.icon size={16} color={a.color} />
                  </div>
                  <span style={{ fontWeight: 500 }}>{a.label}</span>
                </div>
                <ArrowRight size={14} color="var(--muted)" />
              </button>
            ))}
          </div>
        </div>

        {/* Term status */}
        <div className="card">
          <div className="card-header"><span className="card-title">Term Status</span></div>
          {activeYear ? (
            <div>
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--blue-lt)', borderRadius: 'var(--radius)', border: '1px solid var(--blue-bd)' }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Active Year</div>
                <div style={{ fontWeight: 700, color: 'var(--blue)' }}>{activeYear.year_name}</div>
              </div>
              {(activeYear.terms || []).map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={14} color="var(--muted)" />
                    <span style={{ fontSize: 13 }}>{t.term_name}</span>
                  </div>
                  <span className={`badge ${t.status === 'open' ? 'badge-green' : t.status === 'closed' ? 'badge-red' : 'badge-amber'}`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', padding: '2rem' }}>
              No active academic year
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      {hasRole('SUPER_ADMIN', 'DOS') && analytics && (
        <div className="grid-2" style={{ gap: '1rem' }}>
          {subjectData.length > 0 && (
            <div className="card">
              <div className="card-header"><span className="card-title">Subject Performance (Avg Score)</span></div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={subjectData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="avg" fill="var(--blue)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {genderData.some(d => d.value > 0) && (
            <div className="card">
              <div className="card-header"><span className="card-title">Student Gender Distribution</span></div>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={genderData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                    {genderData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8 }}>
                {genderData.map((d, i) => (
                  <div key={d.name} style={{ fontSize: 13, textAlign: 'center' }}>
                    <div style={{ fontWeight: 700, color: COLORS[i] }}>{d.value}</div>
                    <div style={{ color: 'var(--muted)' }}>{d.name}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
