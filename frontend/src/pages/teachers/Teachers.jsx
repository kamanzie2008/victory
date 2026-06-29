import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Eye, Edit2, Trash2, Link2, X, UserCheck } from 'lucide-react';
import { teachersAPI, usersAPI, classesAPI, subjectsAPI, academicAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, RoleBadge, PageHeader, FormGroup, Select, ConfirmModal } from '../../components/common';
import toast from 'react-hot-toast';

export default function Teachers() {
  const { hasRole } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const [teacherForm, setTeacherForm] = useState({ user_id: '', teacher_id_code: '', qualification: '', department_id: '', employment_date: '' });
  const [assignForm, setAssignForm] = useState({ teacher_id: '', class_id: '', subject_id: '', academic_year_id: '' });
  const [assignments, setAssignments] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, uRes, cRes, sRes, yRes] = await Promise.all([
        teachersAPI.getAll(), usersAPI.getAll(), classesAPI.getAll(),
        subjectsAPI.getAll(), academicAPI.getAll(),
      ]);
      setTeachers(tRes.data.data);
      setUsers(uRes.data.data.filter(u => u.role === 'TEACHER'));
      setClasses(cRes.data.data);
      setSubjects(sRes.data.data);
      setYears(yRes.data.data);
    } catch { toast.error('Failed to load'); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = teachers.filter(t =>
    `${t.first_name} ${t.last_name} ${t.email} ${t.teacher_id_code}`.toLowerCase().includes(search.toLowerCase())
  );

  const openView = async (t) => {
    setSelected(t);
    try {
      const res = await teachersAPI.getById(t.id);
      setAssignments(res.data.data.assignments || []);
    } catch { setAssignments([]); }
    setModal('view');
  };

  const openAdd = () => { setTeacherForm({ user_id:'',teacher_id_code:'',qualification:'',department_id:'',employment_date:'' }); setErr(''); setModal('add'); };
  const openAssign = (t) => { setSelected(t); setAssignForm({ teacher_id: t.id, class_id:'', subject_id:'', academic_year_id: years[0]?.id || '' }); setErr(''); setModal('assign'); };

  const handleAddTeacher = async () => {
    if (!teacherForm.user_id) { setErr('Please select a user account'); return; }
    setSaving(true); setErr('');
    try {
      await teachersAPI.create(teacherForm);
      toast.success('Teacher profile created');
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Failed to create teacher'); }
    setSaving(false);
  };

  const handleAssign = async () => {
    if (!assignForm.class_id || !assignForm.subject_id || !assignForm.academic_year_id) {
      setErr('All fields are required'); return;
    }
    setSaving(true); setErr('');
    try {
      await teachersAPI.assign(assignForm);
      toast.success('Assignment added');
      const res = await teachersAPI.getById(selected.id);
      setAssignments(res.data.data.assignments || []);
      setModal('view');
    } catch (e) { setErr(e.response?.data?.message || 'Assignment failed'); }
    setSaving(false);
  };

  const removeAssignment = async (id) => {
    try {
      await teachersAPI.removeAssignment(id);
      setAssignments(prev => prev.filter(a => a.id !== id));
      toast.success('Assignment removed');
    } catch { toast.error('Failed to remove'); }
  };

  const initials = t => `${t.first_name?.[0] || ''}${t.last_name?.[0] || ''}`.toUpperCase();

  const userOpts = users.filter(u => !teachers.find(t => t.user_id === u.id)).map(u => ({ value: u.id, label: `${u.first_name} ${u.last_name} (${u.username})` }));
  const classOpts = classes.map(c => ({ value: c.id, label: c.name }));
  const subjectOpts = subjects.map(s => ({ value: s.id, label: s.name }));
  const yearOpts = years.map(y => ({ value: y.id, label: y.year_name }));

  return (
    <div className="page-content">
      <PageHeader
        title="Teachers"
        subtitle={`${teachers.length} teacher profiles`}
        actions={hasRole('SUPER_ADMIN','DOS') && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Teacher Profile</button>}
      />

      <div className="card mb-2" style={{ padding:'1rem' }}>
        <div style={{ position:'relative', maxWidth:360 }}>
          <Search size={14} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted)' }} />
          <input className="form-control" placeholder="Search teachers…" value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft:32 }} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        {loading ? (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}>
            <Spinner /><span style={{ color:'var(--muted)' }}>Loading teachers…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><UserCheck size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No teachers found</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Teacher</th><th>Code</th><th>Email</th><th>Phone</th><th>Qualification</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        <div className="avatar av-sm av-green">{initials(t)}</div>
                        <div>
                          <div style={{ fontWeight:600 }}>{t.first_name} {t.last_name}</div>
                          <div style={{ fontSize:11,color:'var(--muted)' }}>{t.department_name || 'No dept'}</div>
                        </div>
                      </div>
                    </td>
                    <td><code style={{ fontSize:12,background:'var(--bg)',padding:'2px 6px',borderRadius:4 }}>{t.teacher_id_code}</code></td>
                    <td style={{ color:'var(--muted)',fontSize:13 }}>{t.email}</td>
                    <td style={{ color:'var(--muted)',fontSize:13 }}>{t.phone || '—'}</td>
                    <td style={{ fontSize:13 }}>{t.qualification || '—'}</td>
                    <td><span className={`badge ${t.status==='active'?'badge-green':'badge-red'}`}>{t.status}</span></td>
                    <td>
                      <div style={{ display:'flex',gap:4 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openView(t)} title="View"><Eye size={13} /></button>
                        {hasRole('SUPER_ADMIN','DOS') && <button className="btn btn-primary btn-sm" onClick={() => openAssign(t)} title="Assign"><Link2 size={13} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Teacher Modal */}
      <Modal open={modal==='add'} onClose={() => setModal(null)} title="Create Teacher Profile">
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <Alert type="info">Select an existing user with TEACHER role to create their teacher profile.</Alert>
          <FormGroup label="User Account *">
            <Select value={teacherForm.user_id} onChange={v => setTeacherForm(p=>({...p,user_id:v}))} options={userOpts} placeholder="Select teacher user account" />
          </FormGroup>
          <div className="form-row">
            <FormGroup label="Teacher Code"><input className="form-control" value={teacherForm.teacher_id_code} onChange={e => setTeacherForm(p=>({...p,teacher_id_code:e.target.value}))} placeholder="TCH001" /></FormGroup>
            <FormGroup label="Employment Date"><input className="form-control" type="date" value={teacherForm.employment_date} onChange={e => setTeacherForm(p=>({...p,employment_date:e.target.value}))} /></FormGroup>
          </div>
          <FormGroup label="Qualification"><input className="form-control" value={teacherForm.qualification} onChange={e => setTeacherForm(p=>({...p,qualification:e.target.value}))} placeholder="e.g. B.Ed Mathematics" /></FormGroup>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleAddTeacher} disabled={saving}>{saving ? <Spinner size={14} /> : null} Create Profile</button>
        </div>
      </Modal>

      {/* View / Assignments Modal */}
      <Modal open={modal==='view'} onClose={() => setModal(null)} title={`${selected?.first_name} ${selected?.last_name} — Assignments`} size="modal-lg">
        <div className="modal-body">
          <div style={{ display:'flex',gap:12,marginBottom:'1rem',flexWrap:'wrap' }}>
            {[['Code',selected?.teacher_id_code],['Email',selected?.email],['Qualification',selected?.qualification||'—']].map(([l,v])=>(
              <div key={l} style={{ background:'var(--bg)',borderRadius:'var(--radius)',padding:'8px 12px' }}>
                <div style={{ fontSize:11,color:'var(--muted)',marginBottom:2 }}>{l}</div>
                <div style={{ fontWeight:600,fontSize:13 }}>{v}</div>
              </div>
            ))}
            {hasRole('SUPER_ADMIN','DOS') && (
              <button className="btn btn-primary btn-sm" style={{ marginLeft:'auto' }} onClick={() => { setErr(''); setModal('assign'); }}>
                <Plus size={13} /> Add Assignment
              </button>
            )}
          </div>
          {assignments.length === 0 ? (
            <div className="empty-state"><p>No class/subject assignments yet</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Class</th><th>Subject</th><th>Academic Year</th><th>Action</th></tr></thead>
                <tbody>
                  {assignments.map(a => (
                    <tr key={a.id}>
                      <td><span className="badge badge-blue">{a.class_name}</span></td>
                      <td style={{ fontWeight:500 }}>{a.subject_name}</td>
                      <td style={{ color:'var(--muted)',fontSize:13 }}>{a.year_name}</td>
                      <td>
                        {hasRole('SUPER_ADMIN','DOS') && (
                          <button className="btn btn-danger btn-sm" onClick={() => removeAssignment(a.id)}><X size={12} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Close</button>
        </div>
      </Modal>

      {/* Assign Modal */}
      <Modal open={modal==='assign'} onClose={() => setModal('view')} title={`Assign ${selected?.first_name} to Class/Subject`}>
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <FormGroup label="Academic Year *">
            <Select value={assignForm.academic_year_id} onChange={v => setAssignForm(p=>({...p,academic_year_id:v}))} options={yearOpts} placeholder="Select year" />
          </FormGroup>
          <FormGroup label="Class *">
            <Select value={assignForm.class_id} onChange={v => setAssignForm(p=>({...p,class_id:v}))} options={classOpts} placeholder="Select class" />
          </FormGroup>
          <FormGroup label="Subject *">
            <Select value={assignForm.subject_id} onChange={v => setAssignForm(p=>({...p,subject_id:v}))} options={subjectOpts} placeholder="Select subject" />
          </FormGroup>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal('view')}>Back</button>
          <button className="btn btn-primary" onClick={handleAssign} disabled={saving}>{saving ? <Spinner size={14} /> : null} Save Assignment</button>
        </div>
      </Modal>
    </div>
  );
}
