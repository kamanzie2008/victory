import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Award } from 'lucide-react';
import { subjectsAPI, depsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, PageHeader, FormGroup, Select } from '../../components/common';
import toast from 'react-hot-toast';

const EMPTY = { name:'', code:'', department_id:'', max_cat_score:40, max_exam_score:60, status:'active' };

export default function Subjects() {
  const { hasRole } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [deptForm, setDeptForm] = useState({ name:'', description:'' });
  const [savingDept, setSavingDept] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([subjectsAPI.getAll(), depsAPI.getAll()]);
      setSubjects(sRes.data.data);
      setDepartments(dRes.data.data);
    } catch { toast.error('Failed to load'); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name || !form.code) { setErr('Name and code are required'); return; }
    setSaving(true); setErr('');
    try {
      if (modal === 'add') { await subjectsAPI.create(form); toast.success('Subject created'); }
      else { await subjectsAPI.update(selected.id, form); toast.success('Subject updated'); }
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Save failed'); }
    setSaving(false);
  };

  const handleSaveDept = async () => {
    if (!deptForm.name) return;
    setSavingDept(true);
    try { await depsAPI.create(deptForm); toast.success('Department created'); setModal(null); load(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSavingDept(false);
  };

  const canEdit = hasRole('SUPER_ADMIN','DOS');
  const deptOpts = departments.map(d => ({ value: d.id, label: d.name }));

  return (
    <div className="page-content">
      <PageHeader
        title="Subjects"
        subtitle={`${subjects.length} subjects configured`}
        actions={canEdit && (
          <div style={{ display:'flex',gap:8 }}>
            <button className="btn btn-secondary" onClick={() => { setDeptForm({name:'',description:''}); setModal('dept'); }}>+ Department</button>
            <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setErr(''); setModal('add'); }}><Plus size={15} /> Add Subject</button>
          </div>
        )}
      />

      {loading ? (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}><Spinner /><span style={{ color:'var(--muted)' }}>Loading…</span></div>
      ) : (
        <div className="card" style={{ padding:0 }}>
          {subjects.length === 0 ? (
            <div className="empty-state"><Award size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No subjects created yet</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Subject</th><th>Code</th><th>Department</th><th>CAT Max</th><th>Exam Max</th><th>Status</th>{canEdit && <th>Actions</th>}</tr></thead>
                <tbody>
                  {subjects.map(s => (
                    <tr key={s.id}>
                      <td style={{ fontWeight:600 }}>{s.name}</td>
                      <td><code style={{ fontSize:12,background:'var(--bg)',padding:'2px 8px',borderRadius:4 }}>{s.code}</code></td>
                      <td style={{ color:'var(--muted)',fontSize:13 }}>{s.department_name || '—'}</td>
                      <td><span className="badge badge-blue">{s.max_cat_score}</span></td>
                      <td><span className="badge badge-green">{s.max_exam_score}</span></td>
                      <td><span className={`badge ${s.status==='active'?'badge-green':'badge-gray'}`}>{s.status}</span></td>
                      {canEdit && (
                        <td><button className="btn btn-secondary btn-sm" onClick={() => { setSelected(s); setForm({...s}); setErr(''); setModal('edit'); }}><Edit2 size={13} /></button></td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Departments panel */}
      {departments.length > 0 && (
        <div className="card mt-2">
          <div className="card-header"><span className="card-title">Departments ({departments.length})</span></div>
          <div style={{ display:'flex',flexWrap:'wrap',gap:8 }}>
            {departments.map(d => (
              <div key={d.id} style={{ background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'6px 12px',fontSize:13 }}>
                <span style={{ fontWeight:500 }}>{d.name}</span>
                {d.description && <span style={{ color:'var(--muted)',marginLeft:6,fontSize:12 }}>— {d.description}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subject Modal */}
      <Modal open={modal==='add'||modal==='edit'} onClose={() => setModal(null)} title={modal==='add'?'Add New Subject':'Edit Subject'}>
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <div className="form-row">
            <FormGroup label="Subject Name *"><input className="form-control" value={form.name} onChange={set('name')} placeholder="e.g. Mathematics" /></FormGroup>
            <FormGroup label="Subject Code *"><input className="form-control" value={form.code} onChange={set('code')} placeholder="e.g. MATH" /></FormGroup>
          </div>
          <FormGroup label="Department">
            <Select value={form.department_id} onChange={v => setForm(p=>({...p,department_id:v}))} options={deptOpts} placeholder="Select department" />
          </FormGroup>
          <div className="form-row">
            <FormGroup label="CAT Max Score"><input className="form-control" type="number" value={form.max_cat_score} onChange={set('max_cat_score')} min={1} max={100} /></FormGroup>
            <FormGroup label="Exam Max Score"><input className="form-control" type="number" value={form.max_exam_score} onChange={set('max_exam_score')} min={1} max={100} /></FormGroup>
          </div>
          <FormGroup label="Status">
            <select className="form-control" value={form.status} onChange={set('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FormGroup>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?<Spinner size={14}/>:null} Save Subject</button>
        </div>
      </Modal>

      {/* Department Modal */}
      <Modal open={modal==='dept'} onClose={() => setModal(null)} title="Add Department">
        <div className="modal-body">
          <FormGroup label="Department Name *"><input className="form-control" value={deptForm.name} onChange={e => setDeptForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Sciences" /></FormGroup>
          <FormGroup label="Description"><textarea className="form-control" value={deptForm.description} onChange={e => setDeptForm(p=>({...p,description:e.target.value}))} rows={2} placeholder="Brief description" /></FormGroup>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSaveDept} disabled={savingDept}>{savingDept?<Spinner size={14}/>:null} Create Department</button>
        </div>
      </Modal>
    </div>
  );
}
