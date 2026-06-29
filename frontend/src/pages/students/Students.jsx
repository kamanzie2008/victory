import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit2, Trash2, UserCheck, Filter, Download, GraduationCap } from 'lucide-react';
import { studentsAPI, classesAPI, academicAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, StatusBadge, PageHeader, FormGroup, Select, ConfirmModal } from '../../components/common';
import toast from 'react-hot-toast';

const EMPTY = { student_id_code:'',registration_number:'',first_name:'',last_name:'',gender:'Male',date_of_birth:'',age:'',current_class_id:'',academic_year_id:'',parent_name:'',parent_phone:'',address:'',admission_date:'',status:'active' };

export default function Students() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modal, setModal] = useState(null); // null | 'add' | 'edit' | 'view' | 'delete'
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes, yRes] = await Promise.all([
        studentsAPI.getAll({ search, class_id: filterClass, status: filterStatus }),
        classesAPI.getAll(),
        academicAPI.getAll(),
      ]);
      setStudents(sRes.data.data);
      setClasses(cRes.data.data);
      setYears(yRes.data.data);
    } catch { toast.error('Failed to load students'); }
    setLoading(false);
  }, [search, filterClass, filterStatus]);

  useEffect(() => { load(); }, [load]);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target?.value ?? e }));

  const openAdd = () => { setForm(EMPTY); setErr(''); setModal('add'); };
  const openEdit = (s) => { setSelected(s); setForm({ ...s, age: s.age || '' }); setErr(''); setModal('edit'); };
  const openDelete = (s) => { setSelected(s); setModal('delete'); };

  const handleSave = async () => {
    if (!form.first_name || !form.last_name || !form.gender) { setErr('First name, last name and gender are required'); return; }
    setSaving(true); setErr('');
    try {
      if (modal === 'add') {
        await studentsAPI.create(form);
        toast.success('Student added successfully');
      } else {
        await studentsAPI.update(selected.id, form);
        toast.success('Student updated');
      }
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Save failed'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await studentsAPI.delete(selected.id);
      toast.success('Student removed');
      setModal(null); load();
    } catch (e) { toast.error(e.response?.data?.message || 'Delete failed'); }
    setSaving(false);
  };

  const handleStatusChange = async (id, status) => {
    try {
      await studentsAPI.updateStatus(id, status);
      toast.success(`Status updated to ${status}`);
      load();
    } catch { toast.error('Update failed'); }
  };

  const statusColor = { active:'badge-green', graduated:'badge-purple', suspended:'badge-red', transferred:'badge-amber' };
  const initials = s => `${s.first_name[0]}${s.last_name[0]}`.toUpperCase();
  const canEdit = hasRole('SUPER_ADMIN', 'DOS');

  const classOpts = classes.map(c => ({ value: c.id, label: c.name }));
  const yearOpts = years.map(y => ({ value: y.id, label: y.year_name }));

  return (
    <div className="page-content">
      <PageHeader
        title="Students"
        subtitle={`${students.length} students registered`}
        actions={canEdit && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Student</button>}
      />

      {/* Filters */}
      <div className="card mb-2" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted)' }} />
            <input className="form-control" placeholder="Search by name or ID…" value={search}
              onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
          </div>
          <select className="form-control" style={{ width: 160 }} value={filterClass} onChange={e => setFilterClass(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="form-control" style={{ width: 140 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {['active','graduated','suspended','transferred'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}>
            <Spinner /> <span style={{ color:'var(--muted)' }}>Loading students…</span>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state"><GraduationCap size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No students found</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th><th>ID</th><th>Gender</th><th>Age</th><th>Class</th><th>Status</th><th>Parent</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        <div className="avatar av-sm av-teal">{initials(s)}</div>
                        <div>
                          <div style={{ fontWeight:600 }}>{s.last_name}, {s.first_name}</div>
                          <div style={{ fontSize:11,color:'var(--muted)' }}>{s.registration_number || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td><code style={{ fontSize:12,background:'var(--bg)',padding:'2px 6px',borderRadius:4 }}>{s.student_id_code}</code></td>
                    <td>{s.gender}</td>
                    <td>{s.age || '—'}</td>
                    <td><span className="badge badge-blue">{s.class_name || '—'}</span></td>
                    <td><span className={`badge ${statusColor[s.status]||'badge-gray'}`}>{s.status}</span></td>
                    <td>
                      <div style={{ fontSize:12 }}>{s.parent_name || '—'}</div>
                      <div style={{ fontSize:11,color:'var(--muted)' }}>{s.parent_phone || ''}</div>
                    </td>
                    <td>
                      <div style={{ display:'flex',gap:4 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/students/${s.id}`)} title="View"><Eye size={13} /></button>
                        {canEdit && <>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)} title="Edit"><Edit2 size={13} /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => openDelete(s)} title="Delete"><Trash2 size={13} /></button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modal === 'add' || modal === 'edit'} onClose={() => setModal(null)}
        title={modal === 'add' ? 'Add New Student' : 'Edit Student'} size="modal-lg">
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12 }}>
            <FormGroup label="Student ID *"><input className="form-control" value={form.student_id_code} onChange={set('student_id_code')} placeholder="e.g. VA25001" /></FormGroup>
            <FormGroup label="Registration No"><input className="form-control" value={form.registration_number} onChange={set('registration_number')} placeholder="REG-001" /></FormGroup>
            <FormGroup label="Admission Date"><input className="form-control" type="date" value={form.admission_date} onChange={set('admission_date')} /></FormGroup>
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
            <FormGroup label="First Name *"><input className="form-control" value={form.first_name} onChange={set('first_name')} placeholder="First name" /></FormGroup>
            <FormGroup label="Last Name *"><input className="form-control" value={form.last_name} onChange={set('last_name')} placeholder="Last name" /></FormGroup>
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12 }}>
            <FormGroup label="Gender *">
              <select className="form-control" value={form.gender} onChange={set('gender')}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </FormGroup>
            <FormGroup label="Date of Birth"><input className="form-control" type="date" value={form.date_of_birth} onChange={set('date_of_birth')} /></FormGroup>
            <FormGroup label="Age"><input className="form-control" type="number" value={form.age} onChange={set('age')} placeholder="Age" min={3} max={25} /></FormGroup>
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
            <FormGroup label="Class">
              <Select value={form.current_class_id} onChange={set('current_class_id')} options={classOpts} placeholder="Select class" />
            </FormGroup>
            <FormGroup label="Academic Year">
              <Select value={form.academic_year_id} onChange={set('academic_year_id')} options={yearOpts} placeholder="Select year" />
            </FormGroup>
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
            <FormGroup label="Parent Name"><input className="form-control" value={form.parent_name} onChange={set('parent_name')} placeholder="Parent/Guardian name" /></FormGroup>
            <FormGroup label="Parent Phone"><input className="form-control" value={form.parent_phone} onChange={set('parent_phone')} placeholder="08000000000" /></FormGroup>
          </div>
          <FormGroup label="Address"><textarea className="form-control" value={form.address} onChange={set('address')} rows={2} placeholder="Home address" /></FormGroup>
          {modal === 'edit' && (
            <FormGroup label="Status">
              <select className="form-control" value={form.status} onChange={set('status')}>
                {['active','graduated','suspended','transferred'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormGroup>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)} disabled={saving}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Spinner size={14} /> : null} {saving ? 'Saving…' : 'Save Student'}
          </button>
        </div>
      </Modal>

      <ConfirmModal open={modal === 'delete'} onClose={() => setModal(null)} onConfirm={handleDelete} loading={saving}
        title="Delete Student" message={`Remove ${selected?.first_name} ${selected?.last_name} and all their academic records? This cannot be undone.`} />
    </div>
  );
}
