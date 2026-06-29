import { useState, useEffect, useCallback } from 'react';
import { Save, Send, CheckCircle, AlertTriangle, Lock, ClipboardList, ChevronRight } from 'lucide-react';
import { marksAPI, academicAPI, classesAPI, subjectsAPI, teachersAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner, PageHeader, FormGroup, Select } from '../../components/common';
import toast from 'react-hot-toast';

const PERIODS = ['CAT 1','CAT 2','Mid Term','End Term Exam'];

export default function MarksEntry() {
  const { user, hasRole } = useAuth();
  const [step, setStep] = useState(1);

  // Step selections
  const [years, setYears] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [selYear, setSelYear] = useState('');
  const [selTerm, setSelTerm] = useState('');
  const [selPeriod, setSelPeriod] = useState('');
  const [selDate, setSelDate] = useState(new Date().toISOString().slice(0,10));
  const [selClass, setSelClass] = useState('');
  const [selSubject, setSelSubject] = useState('');

  const [marks, setMarks] = useState({});
  const [termStatus, setTermStatus] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loadingApprovals, setLoadingApprovals] = useState(false);

  // Load initial data
  useEffect(() => {
    const init = async () => {
      try {
        const [yRes, cRes, sRes] = await Promise.all([
          academicAPI.getAll(), classesAPI.getAll(), subjectsAPI.getAll()
        ]);
        // Only show active years
        setYears(yRes.data.data.filter(y => y.status === 'active'));
        setClasses(cRes.data.data);
        setSubjects(sRes.data.data);

        // If teacher, load their assignments
        if (hasRole('TEACHER')) {
          const aRes = await teachersAPI.myAssignments();
          setAssignments(aRes.data.data);
        }

        // If DOS, load pending approvals
        if (hasRole('SUPER_ADMIN','DOS')) {
          loadPendingApprovals();
        }
      } catch { toast.error('Failed to initialize'); }
    };
    init();
  }, []);

  const loadPendingApprovals = async () => {
    setLoadingApprovals(true);
    // We load marks with submitted status grouped by class/subject
    try {
      // This would be a dedicated endpoint; we'll use analytics as proxy
    } catch {}
    setLoadingApprovals(false);
  };

  // Load terms when year changes
  useEffect(() => {
    if (!selYear) { setTerms([]); setSelTerm(''); return; }
    academicAPI.getTerms(selYear).then(res => {
      setTerms(res.data.data);
      const open = res.data.data.find(t => t.status === 'open');
      if (open) setSelTerm(open.id);
    }).catch(() => {});
  }, [selYear]);

  // Track term status
  useEffect(() => {
    if (!selTerm) { setTermStatus(null); return; }
    const term = terms.find(t => t.id === selTerm);
    setTermStatus(term?.status || null);
  }, [selTerm, terms]);

  // Filter classes/subjects for teachers
  const availableClasses = hasRole('TEACHER')
    ? classes.filter(c => assignments.some(a => a.class_id === c.id))
    : classes;

  const availableSubjects = hasRole('TEACHER')
    ? subjects.filter(s => selClass && assignments.some(a => a.subject_id === s.id && a.class_id === selClass))
    : subjects;

  // Load students when class+subject+term selected
  useEffect(() => {
    if (!selClass || !selSubject || !selYear || !selTerm) { setStudents([]); return; }
    setLoadingStudents(true);
    marksAPI.getStudents({ class_id: selClass, subject_id: selSubject, academic_year_id: selYear, term_id: selTerm, period: selPeriod })
      .then(res => {
        const data = res.data.data;
        setStudents(data);
        // Pre-fill marks from existing
        const m = {};
        data.forEach(s => {
          m[s.id] = { cat: s.cat_score ?? '', exam: s.exam_score ?? '', status: s.mark_status };
        });
        setMarks(m);
      })
      .catch(() => setStudents([]))
      .finally(() => setLoadingStudents(false));
  }, [selClass, selSubject, selYear, selTerm, selPeriod]);

  const setMark = (studentId, field, value) => {
    setMarks(prev => ({ ...prev, [studentId]: { ...(prev[studentId]||{}), [field]: value } }));
  };

  const validateMark = (field, value) => {
    const v = parseFloat(value);
    if (isNaN(v)) return false;
    if (field === 'cat' && (v < 0 || v > 40)) return false;
    if (field === 'exam' && (v < 0 || v > 60)) return false;
    return true;
  };

  const isLocked = termStatus === 'closed' || termStatus === 'future';
  const isApproved = students.some(s => marks[s.id]?.status === 'approved' || marks[s.id]?.status === 'locked');

  const handleSave = async () => {
    if (!selClass || !selSubject || !selYear || !selTerm || !selPeriod) {
      toast.error('Please complete all selections'); return;
    }
    if (isLocked) { toast.error('Term is closed. Contact DOS.'); return; }
    if (isApproved && hasRole('TEACHER')) { toast.error('Marks already approved. Editing disabled.'); return; }

    // Validate
    const errors = [];
    students.forEach(s => {
      const m = marks[s.id] || {};
      if (m.cat !== '' && m.cat !== undefined && !validateMark('cat', m.cat)) errors.push(`${s.first_name}: CAT must be 0–40`);
      if (m.exam !== '' && m.exam !== undefined && !validateMark('exam', m.exam)) errors.push(`${s.first_name}: Exam must be 0–60`);
    });
    if (errors.length) { toast.error(errors[0]); return; }

    setSaving(true);
    try {
      const marksData = students.map(s => ({
        student_id: s.id,
        subject_id: selSubject,
        class_id: selClass,
        academic_year_id: selYear,
        term_id: selTerm,
        period: selPeriod,
        assessment_date: selDate,
        cat_score: marks[s.id]?.cat !== '' ? parseFloat(marks[s.id]?.cat) : null,
        exam_score: marks[s.id]?.exam !== '' ? parseFloat(marks[s.id]?.exam) : null,
      }));
      await marksAPI.enter({ marks_data: marksData });
      toast.success(`Marks saved for ${students.length} students`);
      // Reload
      const res = await marksAPI.getStudents({ class_id: selClass, subject_id: selSubject, academic_year_id: selYear, term_id: selTerm, period: selPeriod });
      const data = res.data.data;
      setStudents(data);
      const m = {};
      data.forEach(s => { m[s.id] = { cat: s.cat_score ?? '', exam: s.exam_score ?? '', status: s.mark_status }; });
      setMarks(m);
    } catch (e) {
      const msg = e.response?.data?.message || 'Save failed';
      const code = e.response?.data?.code;
      if (code === 'TERM_CLOSED') toast.error('Term Closed. Marks Entry Disabled. Contact DOS.');
      else if (code === 'TERM_FUTURE') toast.error('Term Not Yet Open. Marks Entry Disabled.');
      else toast.error(msg);
    }
    setSaving(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await marksAPI.submit({ class_id: selClass, subject_id: selSubject, academic_year_id: selYear, term_id: selTerm, period: selPeriod });
      toast.success('Marks submitted for DOS approval');
    } catch (e) { toast.error(e.response?.data?.message || 'Submit failed'); }
    setSubmitting(false);
  };

  const handleApprove = async () => {
    setSaving(true);
    try {
      await marksAPI.approve({ class_id: selClass, subject_id: selSubject, academic_year_id: selYear, term_id: selTerm, period: selPeriod });
      toast.success('Marks approved and locked!');
      const res = await marksAPI.getStudents({ class_id: selClass, subject_id: selSubject, academic_year_id: selYear, term_id: selTerm, period: selPeriod });
      const data = res.data.data;
      setStudents(data);
      const m = {};
      data.forEach(s => { m[s.id] = { cat: s.cat_score ?? '', exam: s.exam_score ?? '', status: s.mark_status }; });
      setMarks(m);
    } catch (e) { toast.error(e.response?.data?.message || 'Approval failed'); }
    setSaving(false);
  };

  const className = classes.find(c => c.id === selClass)?.name || '';
  const subjectName = subjects.find(s => s.id === selSubject)?.name || '';
  const termObj = terms.find(t => t.id === selTerm);
  const yearObj = years.find(y => y.id === selYear);

  const selectionComplete = selYear && selTerm && selPeriod && selDate && selClass && selSubject;

  const gradeFor = (cat, exam) => {
    const c = parseFloat(cat) || 0;
    const e = parseFloat(exam) || 0;
    const t = c + e;
    if (t >= 75) return 'A'; if (t >= 65) return 'B'; if (t >= 50) return 'C';
    if (t >= 40) return 'D'; return t > 0 ? 'F' : '—';
  };

  return (
    <div className="page-content">
      <PageHeader title="Marks Entry" subtitle="Enter, submit, and approve student marks" />

      {/* Selection Panel */}
      <div className="card mb-2">
        <div className="card-header"><span className="card-title">Step 1 — Select Context</span></div>

        {years.length === 0 && (
          <Alert type="warning">No active academic year found. Ask the Admin to activate an academic year.</Alert>
        )}

        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12 }}>
          <FormGroup label="Academic Year">
            <select className="form-control" value={selYear} onChange={e => { setSelYear(e.target.value); setSelTerm(''); setSelClass(''); setSelSubject(''); }}>
              <option value="">Select year</option>
              {years.map(y => <option key={y.id} value={y.id}>{y.year_name}</option>)}
            </select>
          </FormGroup>

          <FormGroup label="Term">
            <select className="form-control" value={selTerm} onChange={e => setSelTerm(e.target.value)} disabled={!selYear}>
              <option value="">Select term</option>
              {terms.map(t => <option key={t.id} value={t.id}>{t.term_name} ({t.status})</option>)}
            </select>
          </FormGroup>

          <FormGroup label="Assessment Period">
            <select className="form-control" value={selPeriod} onChange={e => setSelPeriod(e.target.value)} disabled={!selTerm}>
              <option value="">Select period</option>
              {PERIODS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </FormGroup>

          <FormGroup label="Assessment Date">
            <input className="form-control" type="date" value={selDate} onChange={e => setSelDate(e.target.value)} />
          </FormGroup>

          <FormGroup label="Class">
            <select className="form-control" value={selClass} onChange={e => { setSelClass(e.target.value); setSelSubject(''); }} disabled={!selTerm}>
              <option value="">Select class</option>
              {availableClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormGroup>

          <FormGroup label="Subject">
            <select className="form-control" value={selSubject} onChange={e => setSelSubject(e.target.value)} disabled={!selClass}>
              <option value="">Select subject</option>
              {availableSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormGroup>
        </div>

        {/* Term status alert */}
        {selTerm && termStatus && (
          <div style={{ marginTop:12 }}>
            {termStatus === 'closed' && (
              <Alert type="error"><Lock size={14} /> <strong>Term Closed.</strong> Marks Entry Disabled. Contact DOS to reopen.</Alert>
            )}
            {termStatus === 'future' && (
              <Alert type="warning"><AlertTriangle size={14} /> <strong>Term Not Yet Open.</strong> DOS must open this term first.</Alert>
            )}
            {termStatus === 'open' && (
              <Alert type="success"><CheckCircle size={14} /> <strong>Term Open.</strong> Marks entry is enabled.</Alert>
            )}
          </div>
        )}
      </div>

      {/* Marks Table */}
      {selectionComplete && (
        <div className="card">
          <div className="card-header">
            <div>
              <span className="card-title">{className} — {subjectName}</span>
              <div style={{ fontSize:12,color:'var(--muted)',marginTop:2 }}>
                {yearObj?.year_name} · {termObj?.term_name} · {selPeriod}
              </div>
            </div>
            <div style={{ display:'flex',gap:8,alignItems:'center' }}>
              {isApproved && <span className="badge badge-green"><Lock size={10} /> Approved</span>}
              {isLocked && !isApproved && <span className="badge badge-red"><Lock size={10} /> Locked</span>}
              {!isLocked && !isApproved && hasRole('TEACHER','SUPER_ADMIN','DOS') && (
                <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving || students.length === 0}>
                  {saving ? <Spinner size={13} /> : <Save size={13} />} Save Marks
                </button>
              )}
              {!isApproved && hasRole('TEACHER') && students.length > 0 && (
                <button className="btn btn-warning btn-sm" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? <Spinner size={13} /> : <Send size={13} />} Submit to DOS
                </button>
              )}
              {hasRole('SUPER_ADMIN','DOS') && students.length > 0 && !isApproved && (
                <button className="btn btn-success btn-sm" onClick={handleApprove} disabled={saving}>
                  {saving ? <Spinner size={13} /> : <CheckCircle size={13} />} Approve & Lock
                </button>
              )}
            </div>
          </div>

          {isApproved && hasRole('TEACHER') && (
            <Alert type="warning"><Lock size={13} /> Marks Already Approved By DOS. Editing Disabled.</Alert>
          )}

          {loadingStudents ? (
            <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}>
              <Spinner /><span style={{ color:'var(--muted)' }}>Loading students…</span>
            </div>
          ) : students.length === 0 ? (
            <div className="empty-state"><ClipboardList size={36} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No active students in this class</p></div>
          ) : (
            <div className="table-wrap marks-table">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>CAT Score <span style={{ color:'var(--muted)',fontWeight:400 }}>(max 40)</span></th>
                    <th>Exam Score <span style={{ color:'var(--muted)',fontWeight:400 }}>(max 60)</span></th>
                    <th>Total</th>
                    <th>Grade</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => {
                    const m = marks[s.id] || {};
                    const total = (parseFloat(m.cat)||0) + (parseFloat(m.exam)||0);
                    const g = gradeFor(m.cat, m.exam);
                    const locked = m.status === 'approved' || m.status === 'locked' || isLocked;
                    const catInvalid = m.cat !== '' && m.cat !== undefined && !validateMark('cat', m.cat);
                    const examInvalid = m.exam !== '' && m.exam !== undefined && !validateMark('exam', m.exam);
                    return (
                      <tr key={s.id}>
                        <td style={{ color:'var(--muted)',fontWeight:700 }}>{i+1}</td>
                        <td><code style={{ fontSize:11,background:'var(--bg)',padding:'2px 6px',borderRadius:4 }}>{s.student_id_code}</code></td>
                        <td style={{ fontWeight:600 }}>{s.last_name}, {s.first_name}</td>
                        <td>
                          <input type="number" min={0} max={40} step={0.5}
                            className={catInvalid ? 'invalid' : ''}
                            value={m.cat ?? ''}
                            onChange={e => setMark(s.id, 'cat', e.target.value)}
                            disabled={locked}
                            placeholder="0–40"
                          />
                          {catInvalid && <div style={{ fontSize:10,color:'var(--red)',marginTop:2 }}>Max 40</div>}
                        </td>
                        <td>
                          <input type="number" min={0} max={60} step={0.5}
                            className={examInvalid ? 'invalid' : ''}
                            value={m.exam ?? ''}
                            onChange={e => setMark(s.id, 'exam', e.target.value)}
                            disabled={locked}
                            placeholder="0–60"
                          />
                          {examInvalid && <div style={{ fontSize:10,color:'var(--red)',marginTop:2 }}>Max 60</div>}
                        </td>
                        <td>
                          <strong style={{ fontSize:15 }}>
                            {(m.cat !== '' && m.cat !== undefined) || (m.exam !== '' && m.exam !== undefined) ? total.toFixed(1) : '—'}
                          </strong>
                        </td>
                        <td><span className={`grade-${g}`} style={{ fontSize:15 }}>{g}</span></td>
                        <td>
                          <span className={`badge ${m.status==='approved'||m.status==='locked'?'badge-green':m.status==='submitted'?'badge-amber':m.status==='draft'?'badge-gray':'badge-gray'}`}>
                            {m.status || 'not entered'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ background:'var(--bg)' }}>
                    <td colSpan={3} style={{ fontWeight:700,padding:'10px 12px' }}>CLASS TOTALS</td>
                    <td style={{ fontWeight:700 }}>{students.reduce((a,s)=>a+(parseFloat(marks[s.id]?.cat)||0),0).toFixed(1)}</td>
                    <td style={{ fontWeight:700 }}>{students.reduce((a,s)=>a+(parseFloat(marks[s.id]?.exam)||0),0).toFixed(1)}</td>
                    <td style={{ fontWeight:700 }}>{students.reduce((a,s)=>a+(parseFloat(marks[s.id]?.cat)||0)+(parseFloat(marks[s.id]?.exam)||0),0).toFixed(1)}</td>
                    <td colSpan={2} style={{ color:'var(--muted)',fontSize:12 }}>
                      Avg: {students.length ? (students.reduce((a,s)=>a+(parseFloat(marks[s.id]?.cat)||0)+(parseFloat(marks[s.id]?.exam)||0),0)/students.length).toFixed(1) : 0}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Grade scale reference */}
      <div className="card mt-2" style={{ padding:'12px 16px' }}>
        <div style={{ display:'flex',gap:24,flexWrap:'wrap',fontSize:12 }}>
          <span style={{ fontWeight:700,color:'var(--muted)' }}>GRADE SCALE:</span>
          {[['75–100','A','Excellent','var(--green)'],['65–74','B','Very Good','var(--blue)'],['50–64','C','Good','var(--amber)'],['40–49','D','Fair','#ea580c'],['0–39','F','Fail','var(--red)']].map(([r,g,l,c])=>(
            <span key={g} style={{ display:'flex',alignItems:'center',gap:4 }}>
              <span style={{ fontWeight:700,color:c }}>{g}</span>
              <span style={{ color:'var(--muted)' }}>{r} — {l}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
