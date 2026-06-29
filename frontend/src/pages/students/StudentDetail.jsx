import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, BookOpen, TrendingUp, Clock } from 'lucide-react';
import { studentsAPI } from '../../api';
import { LoadingPage, Alert, StatusBadge } from '../../components/common';

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('info');

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, hRes] = await Promise.all([studentsAPI.getById(id), studentsAPI.getHistory(id)]);
        setStudent(sRes.data.data);
        setHistory(hRes.data.data);
      } catch { navigate('/students'); }
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) return <LoadingPage />;
  if (!student) return null;

  const statusColor = { active:'badge-green', graduated:'badge-purple', suspended:'badge-red', transferred:'badge-amber' };
  const initials = `${student.first_name[0]}${student.last_name[0]}`.toUpperCase();

  const grouped = history.reduce((acc, m) => {
    const key = `${m.year_name} · ${m.term_name}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(m);
    return acc;
  }, {});

  const tabs = [
    { id: 'info', label: 'Personal Info', icon: User },
    { id: 'history', label: 'Academic History', icon: BookOpen },
    { id: 'promotions', label: 'Promotions', icon: TrendingUp },
  ];

  return (
    <div className="page-content">
      <button className="btn btn-ghost btn-sm mb-2" onClick={() => navigate('/students')}>
        <ArrowLeft size={14} /> Back to Students
      </button>

      {/* Profile header */}
      <div className="card mb-2" style={{ background: 'linear-gradient(135deg,#1e3a8a,#1d4ed8)', color: '#fff', border: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div className="avatar av-lg" style={{ width: 64, height: 64, fontSize: 22, background: 'rgba(255,255,255,.2)', color: '#fff' }}>
            {initials}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>{student.first_name} {student.last_name}</h2>
            <div style={{ display: 'flex', gap: 16, marginTop: 4, opacity: .85, fontSize: 13 }}>
              <span>ID: {student.student_id_code}</span>
              <span>·</span>
              <span>{student.gender}</span>
              <span>·</span>
              <span>Age: {student.age || '—'}</span>
              <span>·</span>
              <span>{student.class_name || 'No Class'}</span>
            </div>
          </div>
          <span className={`badge ${statusColor[student.status]}`} style={{ fontSize: 13 }}>{student.status}</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: '1rem' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}>
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <div className="grid-2" style={{ gap: '1rem' }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Personal Details</span></div>
            {[
              ['Full Name', `${student.first_name} ${student.last_name}`],
              ['Student ID', student.student_id_code],
              ['Registration No', student.registration_number || '—'],
              ['Gender', student.gender],
              ['Date of Birth', student.date_of_birth || '—'],
              ['Age', student.age || '—'],
              ['Address', student.address || '—'],
              ['Admission Date', student.admission_date || '—'],
            ].map(([l, v]) => (
              <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)' }}>
                <span style={{ color:'var(--muted)',fontSize:13 }}>{l}</span>
                <span style={{ fontWeight:500,fontSize:13,maxWidth:200,textAlign:'right' }}>{v}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Academic & Parent Info</span></div>
            {[
              ['Class', student.class_name || '—'],
              ['Academic Year', student.year_name || '—'],
              ['Status', student.status],
              ['Parent Name', student.parent_name || '—'],
              ['Parent Phone', student.parent_phone || '—'],
            ].map(([l, v]) => (
              <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)' }}>
                <span style={{ color:'var(--muted)',fontSize:13 }}>{l}</span>
                <span style={{ fontWeight:500,fontSize:13 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div>
          {Object.keys(grouped).length === 0 ? (
            <div className="card"><div className="empty-state">No academic history found</div></div>
          ) : Object.entries(grouped).map(([period, marks]) => {
            const total = marks.reduce((a, m) => a + (parseFloat(m.total_score) || 0), 0);
            return (
              <div className="card mb-2" key={period}>
                <div className="card-header">
                  <span className="card-title">{period}</span>
                  <span style={{ fontSize:13,color:'var(--muted)' }}>Total: <strong>{total.toFixed(0)}</strong></span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Subject</th><th>Period</th><th>CAT</th><th>Exam</th><th>Total</th><th>Grade</th><th>Status</th></tr></thead>
                    <tbody>
                      {marks.map((m, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight:500 }}>{m.subject_name}</td>
                          <td style={{ color:'var(--muted)' }}>{m.period}</td>
                          <td>{m.cat_score ?? '—'}</td>
                          <td>{m.exam_score ?? '—'}</td>
                          <td><strong>{m.total_score ?? '—'}</strong></td>
                          <td><span className={`grade-${m.grade}`}>{m.grade || '—'}</span></td>
                          <td><span className={`badge ${m.status==='approved'?'badge-green':m.status==='locked'?'badge-blue':'badge-gray'}`}>{m.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'promotions' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Promotion History</span></div>
          {student.promotions?.length === 0 ? (
            <div className="empty-state">No promotion records</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>From Class</th><th>To Class</th><th>From Year</th><th>To Year</th><th>Type</th><th>Date</th><th>Remarks</th></tr></thead>
                <tbody>
                  {student.promotions?.map((p, i) => (
                    <tr key={i}>
                      <td>{p.from_class || '—'}</td>
                      <td><strong>{p.to_class || '—'}</strong></td>
                      <td>{p.from_year || '—'}</td>
                      <td>{p.to_year || '—'}</td>
                      <td><span className={`badge ${p.promotion_type==='graduated'?'badge-purple':'badge-green'}`}>{p.promotion_type}</span></td>
                      <td style={{ color:'var(--muted)',fontSize:12 }}>{new Date(p.promoted_at).toLocaleDateString()}</td>
                      <td style={{ color:'var(--muted)' }}>{p.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
