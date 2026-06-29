import { useState, useEffect } from 'react';
import { analyticsAPI } from '../../api';
import { LoadingPage } from '../../components/common';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { TrendingUp, Users, GraduationCap, BookOpen, Award, Target } from 'lucide-react';

const COLORS = ['#1d4ed8','#15803d','#b45309','#7c3aed','#dc2626','#0f766e'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.get()
      .then(r => setData(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingPage />;
  if (!data) return <div className="page-content"><p style={{ color:'var(--muted)' }}>Failed to load analytics.</p></div>;

  const { students, classes, marks, subjects } = data;
  const passRate = marks?.total_marks > 0 ? ((marks.passed / marks.total_marks) * 100).toFixed(1) : 0;

  const studentStatusData = [
    { name: 'Active', value: students?.active || 0 },
    { name: 'Graduated', value: students?.graduated || 0 },
    { name: 'Suspended', value: students?.suspended || 0 },
  ].filter(d => d.value > 0);

  const genderData = [
    { name: 'Male', value: students?.male || 0 },
    { name: 'Female', value: students?.female || 0 },
  ].filter(d => d.value > 0);

  const classData = (classes || []).map(c => ({ name: c.name, students: c.student_count }));

  const subjectData = (subjects || []).map(s => ({
    name: s.name?.length > 12 ? s.name.slice(0,12)+'…' : s.name,
    avg: parseFloat(s.avg_score || 0).toFixed(1),
    count: s.count,
  }));

  const StatCard = ({ label, value, sub, color, icon: Icon }) => (
    <div className="stat-card">
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start' }}>
        <div>
          <div className="stat-val" style={{ color }}>{value}</div>
          <div className="stat-lbl">{label}</div>
          {sub && <div style={{ fontSize:11,color:'var(--muted)',marginTop:4 }}>{sub}</div>}
        </div>
        {Icon && <div style={{ width:40,height:40,background:color+'18',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center' }}><Icon size={18} color={color} /></div>}
      </div>
    </div>
  );

  return (
    <div className="page-content">
      <div style={{ marginBottom:'1.5rem' }}>
        <h1 style={{ fontSize:20,fontWeight:700 }}>Analytics Dashboard</h1>
        <p style={{ color:'var(--muted)',fontSize:13,marginTop:2 }}>School-wide academic performance overview</p>
      </div>

      {/* Top stats */}
      <div className="stat-grid mb-3">
        <StatCard label="Total Students" value={students?.total||0} color="var(--blue)" icon={GraduationCap} />
        <StatCard label="Active Students" value={students?.active||0} sub={`${students?.graduated||0} graduated`} color="var(--green)" icon={Users} />
        <StatCard label="Pass Rate" value={`${passRate}%`} sub={`${marks?.passed||0} / ${marks?.total_marks||0} marks`} color="var(--teal)" icon={TrendingUp} />
        <StatCard label="Average Score" value={parseFloat(marks?.avg_score||0).toFixed(1)} sub={`Highest: ${parseFloat(marks?.highest||0).toFixed(0)}`} color="var(--purple)" icon={Target} />
        <StatCard label="Male Students" value={students?.male||0} color="var(--blue)" icon={Users} />
        <StatCard label="Female Students" value={students?.female||0} color="var(--purple)" icon={Users} />
      </div>

      <div className="grid-2 mb-2">
        {/* Subject performance */}
        {subjectData.length > 0 && (
          <div className="card">
            <div className="card-header"><span className="card-title">Subject Average Scores</span></div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={subjectData} margin={{ top:0,right:0,left:-20,bottom:20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize:10 }} angle={-30} textAnchor="end" />
                <YAxis tick={{ fontSize:11 }} domain={[0,100]} />
                <Tooltip formatter={(v) => [`${v}/100`, 'Avg Score']} />
                <Bar dataKey="avg" radius={[4,4,0,0]}>
                  {subjectData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Students by class */}
        {classData.length > 0 && (
          <div className="card">
            <div className="card-header"><span className="card-title">Students per Class</span></div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={classData} margin={{ top:0,right:0,left:-20,bottom:20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize:10 }} angle={-30} textAnchor="end" />
                <YAxis tick={{ fontSize:11 }} />
                <Tooltip formatter={(v) => [v, 'Students']} />
                <Bar dataKey="students" fill="var(--blue)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid-2 mb-2">
        {/* Student status */}
        {studentStatusData.some(d => d.value > 0) && (
          <div className="card">
            <div className="card-header"><span className="card-title">Student Status Distribution</span></div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={studentStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({name,value}) => `${name}: ${value}`}>
                  {studentStatusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Gender distribution */}
        {genderData.some(d => d.value > 0) && (
          <div className="card">
            <div className="card-header"><span className="card-title">Gender Distribution</span></div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                  {genderData.map((_, i) => <Cell key={i} fill={['var(--blue)','var(--purple)'][i]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display:'flex',justifyContent:'center',gap:32,marginTop:8 }}>
              {genderData.map((d,i) => (
                <div key={d.name} style={{ textAlign:'center' }}>
                  <div style={{ fontWeight:700,fontSize:20,color:['var(--blue)','var(--purple)'][i] }}>{d.value}</div>
                  <div style={{ fontSize:12,color:'var(--muted)' }}>{d.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Subject table */}
      {subjectData.length > 0 && (
        <div className="card">
          <div className="card-header"><span className="card-title">Subject Performance Table</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Subject</th><th>Avg Score</th><th>Total Marks</th><th>Performance</th></tr></thead>
              <tbody>
                {(subjects||[]).map((s,i) => {
                  const avg = parseFloat(s.avg_score||0);
                  const grade = avg>=75?'A':avg>=65?'B':avg>=50?'C':avg>=40?'D':'F';
                  const pct = Math.min(avg,100);
                  return (
                    <tr key={i}>
                      <td style={{ color:'var(--muted)',fontWeight:700 }}>{i+1}</td>
                      <td style={{ fontWeight:600 }}>{s.name}</td>
                      <td><strong>{avg.toFixed(1)}</strong>/100</td>
                      <td style={{ color:'var(--muted)' }}>{s.count}</td>
                      <td style={{ width:200 }}>
                        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                          <div style={{ flex:1,height:8,background:'var(--bg)',borderRadius:4,overflow:'hidden' }}>
                            <div style={{ width:`${pct}%`,height:'100%',background:avg>=75?'var(--green)':avg>=50?'var(--amber)':'var(--red)',borderRadius:4,transition:'width .5s' }} />
                          </div>
                          <span className={`grade-${grade}`} style={{ minWidth:16 }}>{grade}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
