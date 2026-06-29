import { useState, useEffect, useCallback, useRef } from 'react';
import { Printer, FileText, Search, GraduationCap, ArrowLeft } from 'lucide-react';
import { reportsAPI, studentsAPI, classesAPI, academicAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner, PageHeader, FormGroup } from '../../components/common';
import toast from 'react-hot-toast';

export default function Reports() {
  const { user, hasRole } = useAuth();
  const printRef = useRef();
  const [view, setView] = useState('select'); // 'select' | 'card'
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [terms, setTerms] = useState([]);
  const [filterClass, setFilterClass] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterTerm, setFilterTerm] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const [cRes, yRes] = await Promise.all([classesAPI.getAll(), academicAPI.getAll()]);
        setClasses(cRes.data.data);
        setYears(yRes.data.data);
        const active = yRes.data.data.find(y => y.status === 'active');
        if (active) setFilterYear(active.id);
      } catch {}
    };
    init();
  }, []);

  useEffect(() => {
    if (!filterYear) { setTerms([]); return; }
    academicAPI.getTerms(filterYear).then(r => setTerms(r.data.data)).catch(() => {});
  }, [filterYear]);

  useEffect(() => {
    if (!filterYear) return;
    setLoading(true);
    studentsAPI.getAll({ class_id: filterClass, academic_year_id: filterYear, search })
      .then(r => setStudents(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filterClass, filterYear, search]);

  const viewReport = async (student) => {
    if (!filterYear || !filterTerm) { toast.error('Please select an academic year and term'); return; }
    setLoadingReport(true);
    try {
      const res = await reportsAPI.getCard(student.id, filterYear, filterTerm);
      setReportData({ ...res.data.data, selectedStudent: student });
      setView('card');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to load report'); }
    setLoadingReport(false);
  };

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>Report Card — ${reportData?.student?.first_name} ${reportData?.student?.last_name}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Courier New', monospace; padding: 20px; font-size: 12px; }
        .report-wrap { max-width: 650px; margin: 0 auto; border: 2px solid #000; padding: 16px; }
        h2 { text-align: center; font-size: 16px; font-weight: 700; }
        .sub { text-align: center; font-size: 12px; margin-bottom: 2px; }
        hr { border: 1px solid #000; margin: 8px 0; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0; }
        th, td { border: 1px solid #333; padding: 4px 8px; text-align: center; font-size: 11px; }
        th { background: #f0f0f0; font-weight: 700; }
        td:first-child { text-align: left; }
        .grade-A { color: #15803d; font-weight: 700; }
        .grade-B { color: #1d4ed8; font-weight: 700; }
        .grade-C { color: #b45309; font-weight: 700; }
        .grade-D { color: #ea580c; font-weight: 700; }
        .grade-F { color: #dc2626; font-weight: 700; }
        .info-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
        .comments { margin-top: 12px; }
        .comment-line { border-bottom: 1px solid #333; margin: 8px 0; padding-bottom: 4px; font-size: 11px; }
        @media print { body { padding: 0; } }
      </style></head><body>${content}</body></html>
    `);
    w.document.close();
    w.print();
  };

  const gradeColor = { A:'#15803d', B:'#1d4ed8', C:'#b45309', D:'#ea580c', F:'#dc2626' };
  const gradeRemark = { A:'Excellent', B:'Very Good', C:'Good', D:'Fair', F:'Fail' };
  const termName = terms.find(t => t.id === filterTerm)?.term_name || '';
  const yearName = years.find(y => y.id === filterYear)?.year_name || '';

  if (view === 'card' && reportData) {
    const { student, marks, totals, position, total_students } = reportData;
    return (
      <div className="page-content">
        <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:'1.25rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setView('select')}><ArrowLeft size={14} /> Back</button>
          <h1 style={{ fontSize:20,fontWeight:700,flex:1 }}>Report Card</h1>
          <button className="btn btn-primary" onClick={handlePrint}><Printer size={15} /> Print Report</button>
        </div>

        <div ref={printRef}>
          <div className="report-wrap" style={{ fontFamily:"'Courier New',monospace",background:'#fff',border:'2px solid #333',padding:'1.5rem',maxWidth:680,margin:'0 auto',fontSize:13 }}>
            <h2 style={{ textAlign:'center',fontSize:18,fontWeight:700 }}>VICTOIR ACADEMY</h2>
            <div className="sub" style={{ textAlign:'center',fontSize:13,marginBottom:2 }}>PRIMARY SCHOOL RESULT SHEET</div>
            <div className="sub" style={{ textAlign:'center',fontSize:12,marginBottom:6 }}>TEL: 08140051255, 08165913178</div>
            <hr style={{ borderTop:'2px solid #333',margin:'8px 0' }} />

            {/* Student info */}
            <table style={{ width:'100%',borderCollapse:'collapse',marginBottom:8,fontSize:12 }}>
              <tbody>
                <tr>
                  <td style={{ padding:'3px 0' }}>NAME: <strong>{student.first_name} {student.last_name}</strong></td>
                  <td style={{ padding:'3px 0' }}>SEX: {student.gender}</td>
                  <td style={{ padding:'3px 0' }}>CLASS: {student.class_name}</td>
                </tr>
                <tr>
                  <td style={{ padding:'3px 0' }}>ID: {student.student_id_code}</td>
                  <td style={{ padding:'3px 0' }}>AGE: {student.age || '—'}</td>
                  <td style={{ padding:'3px 0' }}>TERM: {termName}</td>
                </tr>
                <tr>
                  <td style={{ padding:'3px 0' }}>YEAR: {yearName}</td>
                  <td style={{ padding:'3px 0' }}>{position ? `POSITION: ${position}/${total_students}` : ''}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
            <hr style={{ borderTop:'1px solid #333',margin:'8px 0' }} />

            {/* Marks table */}
            {marks.length === 0 ? (
              <div style={{ textAlign:'center',padding:'1rem',color:'#999' }}>No marks recorded for this term</div>
            ) : (
              <table style={{ width:'100%',borderCollapse:'collapse',margin:'8px 0',fontSize:12 }}>
                <thead>
                  <tr style={{ background:'#f0f0f0' }}>
                    <th style={{ border:'1px solid #333',padding:'5px 8px',textAlign:'left' }}>SUBJECT</th>
                    <th style={{ border:'1px solid #333',padding:'5px 8px' }}>TEST(40)</th>
                    <th style={{ border:'1px solid #333',padding:'5px 8px' }}>EXAM(60)</th>
                    <th style={{ border:'1px solid #333',padding:'5px 8px' }}>TOTAL(100)</th>
                    <th style={{ border:'1px solid #333',padding:'5px 8px' }}>GRADE</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map((m, i) => (
                    <tr key={i}>
                      <td style={{ border:'1px solid #333',padding:'4px 8px',fontWeight:600 }}>{m.subject_name}</td>
                      <td style={{ border:'1px solid #333',padding:'4px 8px',textAlign:'center' }}>{m.cat_score ?? '—'}</td>
                      <td style={{ border:'1px solid #333',padding:'4px 8px',textAlign:'center' }}>{m.exam_score ?? '—'}</td>
                      <td style={{ border:'1px solid #333',padding:'4px 8px',textAlign:'center',fontWeight:700 }}>{parseFloat(m.total_score||0).toFixed(0)}</td>
                      <td style={{ border:'1px solid #333',padding:'4px 8px',textAlign:'center',color:gradeColor[m.grade]||'#000',fontWeight:700 }}>{m.grade}</td>
                    </tr>
                  ))}
                  {/* Totals row */}
                  <tr style={{ background:'#f0f0f0',fontWeight:700 }}>
                    <td style={{ border:'1px solid #333',padding:'5px 8px' }}>TOTAL</td>
                    <td style={{ border:'1px solid #333',padding:'5px 8px',textAlign:'center' }}>{parseFloat(totals?.cat||0).toFixed(0)}</td>
                    <td style={{ border:'1px solid #333',padding:'5px 8px',textAlign:'center' }}>{parseFloat(totals?.exam||0).toFixed(0)}</td>
                    <td style={{ border:'1px solid #333',padding:'5px 8px',textAlign:'center' }}>{parseFloat(totals?.grand||0).toFixed(0)}</td>
                    <td style={{ border:'1px solid #333',padding:'5px 8px' }}></td>
                  </tr>
                </tbody>
              </table>
            )}

            {/* Grade scale */}
            <table style={{ width:'100%',fontSize:11,margin:'8px 0' }}>
              <tbody>
                <tr>
                  <td><strong>GRADE SCALE:</strong> 75-100 = A (Excellent)</td>
                  <td>65-74 = B (Very Good)</td>
                </tr>
                <tr>
                  <td>50-64 = C (Good)</td>
                  <td>40-49 = D (Fair) &nbsp; 0-39 = F (Fail)</td>
                </tr>
              </tbody>
            </table>
            <hr style={{ borderTop:'1px solid #333',margin:'8px 0' }} />

            {/* Psychomotor */}
            <div style={{ fontSize:12,marginBottom:6 }}><strong>PSYCHOMOTOR SKILLS:</strong> &nbsp; 5 &nbsp; 4 &nbsp; 3 &nbsp; 2 &nbsp; 1</div>
            <table style={{ width:'100%',borderCollapse:'collapse',fontSize:11 }}>
              <tbody>
                {[['Handwriting','✓','','','',''],['Verbal Fluency','','✓','','',''],['Games','','✓','','',''],['Sports','','','✓','',''],['Handling Tools','','✓','','',''],['Drawing & Painting','','','✓','',''],['Musical Skills','','','','✓','']].map(([label,...scores])=>(
                  <tr key={label}>
                    <td style={{ border:'1px solid #999',padding:'3px 8px',textAlign:'left' }}>{label}</td>
                    {scores.map((s,i)=><td key={i} style={{ border:'1px solid #999',padding:'3px 8px',textAlign:'center',width:40 }}>{s}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <hr style={{ borderTop:'1px solid #333',margin:'12px 0' }} />

            {/* Comments */}
            <div style={{ fontSize:12 }}>
              <div style={{ marginBottom:12 }}>CLASS TEACHER'S COMMENT: ___________________________________</div>
              <div style={{ marginBottom:12 }}>SIGN & DATE: ___________________________________</div>
              <div style={{ marginBottom:12 }}>HEAD TEACHER'S COMMENT: ___________________________________</div>
              <div style={{ marginBottom:12 }}>SIGN & DATE: ___________________________________</div>
              <div>SCHOOL RESUMES ON: ___________________________________</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <PageHeader title="Report Cards" subtitle="Generate and print student report cards" />

      {/* Filter panel */}
      <div className="card mb-2">
        <div className="card-header"><span className="card-title">Select Report Parameters</span></div>
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12 }}>
          <FormGroup label="Academic Year">
            <select className="form-control" value={filterYear} onChange={e => { setFilterYear(e.target.value); setFilterTerm(''); }}>
              <option value="">Select year</option>
              {years.map(y => <option key={y.id} value={y.id}>{y.year_name}</option>)}
            </select>
          </FormGroup>
          <FormGroup label="Term">
            <select className="form-control" value={filterTerm} onChange={e => setFilterTerm(e.target.value)} disabled={!filterYear}>
              <option value="">Select term</option>
              {terms.map(t => <option key={t.id} value={t.id}>{t.term_name}</option>)}
            </select>
          </FormGroup>
          <FormGroup label="Class">
            <select className="form-control" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormGroup>
        </div>
        {!filterTerm && <Alert type="info">Please select an academic year and term to view report cards.</Alert>}
      </div>

      {/* Student search */}
      <div className="card mb-2" style={{ padding:'1rem' }}>
        <div style={{ position:'relative', maxWidth:360 }}>
          <Search size={14} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted)' }} />
          <input className="form-control" placeholder="Search students…" value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft:32 }} />
        </div>
      </div>

      {/* Students list */}
      <div className="card" style={{ padding:0 }}>
        {loading ? (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}><Spinner /><span style={{ color:'var(--muted)' }}>Loading…</span></div>
        ) : students.length === 0 ? (
          <div className="empty-state"><GraduationCap size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No students found</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>ID</th><th>Class</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        <div className="avatar av-sm av-teal">{s.first_name[0]}{s.last_name[0]}</div>
                        <span style={{ fontWeight:600 }}>{s.first_name} {s.last_name}</span>
                      </div>
                    </td>
                    <td><code style={{ fontSize:11,background:'var(--bg)',padding:'2px 6px',borderRadius:4 }}>{s.student_id_code}</code></td>
                    <td><span className="badge badge-blue">{s.class_name || '—'}</span></td>
                    <td><span className={`badge ${s.status==='active'?'badge-green':'badge-amber'}`}>{s.status}</span></td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => viewReport(s)} disabled={!filterTerm || loadingReport}>
                        {loadingReport ? <Spinner size={12} /> : <FileText size={13} />} View Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
