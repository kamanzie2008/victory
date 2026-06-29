import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, BookOpen } from 'lucide-react';
import { classesAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, PageHeader, FormGroup, ConfirmModal } from '../../components/common';
import toast from 'react-hot-toast';

const EMPTY = { name:'', level:'', stream:'', capacity:40, status:'active' };

export default function Classes() {
  const { hasRole } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await classesAPI.getAll(); setClasses(res.data.data); }
    catch { toast.error('Failed to load'); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name) { setErr('Class name is required'); return; }
    setSaving(true); setErr('');
    try {
      if (modal === 'add') { await classesAPI.create(form); toast.success('Class created'); }
      else { await classesAPI.update(selected.id, form); toast.success('Class updated'); }
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Save failed'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await classesAPI.delete(selected.id); toast.success('Class deleted'); setModal(null); load(); }
    catch (e) { toast.error(e.response?.data?.message || 'Delete failed'); }
    setSaving(false);
  };

  const canEdit = hasRole('SUPER_ADMIN','DOS');

  // Group classes by level
  const grouped = classes.reduce((acc, c) => {
    const level = c.level || 'Other';
    if (!acc[level]) acc[level] = [];
    acc[level].push(c);
    return acc;
  }, {});

  return (
    <div className="page-content">
      <PageHeader
        title="Classes"
        subtitle={`${classes.length} classes configured`}
        actions={canEdit && <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setErr(''); setModal('add'); }}><Plus size={15} /> Add Class</button>}
      />

      {loading ? (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}><Spinner /><span style={{ color:'var(--muted)' }}>Loading…</span></div>
      ) : classes.length === 0 ? (
        <div className="card"><div className="empty-state"><BookOpen size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No classes created yet</p></div></div>
      ) : (
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:'1rem' }}>
          {classes.map(c => (
            <div className="card" key={c.id} style={{ position:'relative' }}>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start' }}>
                <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                  <div style={{ width:44,height:44,background:'var(--blue-lt)',borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:16,color:'var(--blue)' }}>
                    {c.name[0]}
                  </div>
                  <div>
                    <div style={{ fontWeight:700,fontSize:16 }}>{c.name}</div>
                    <div style={{ fontSize:12,color:'var(--muted)' }}>{c.level || '—'} {c.stream ? `· ${c.stream}` : ''}</div>
                  </div>
                </div>
                <span className={`badge ${c.status==='active'?'badge-green':'badge-gray'}`}>{c.status}</span>
              </div>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12,paddingTop:12,borderTop:'1px solid var(--border)' }}>
                <div style={{ fontSize:13,color:'var(--muted)' }}>
                  <span style={{ fontWeight:600,color:'var(--text)' }}>{c.student_count || 0}</span> students · Capacity: {c.capacity}
                </div>
                {canEdit && (
                  <div style={{ display:'flex',gap:4 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setSelected(c); setForm({...c}); setErr(''); setModal('edit'); }}><Edit2 size={13} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => { setSelected(c); setModal('delete'); }}><Trash2 size={13} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal==='add'||modal==='edit'} onClose={() => setModal(null)} title={modal==='add'?'Add New Class':'Edit Class'}>
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <FormGroup label="Class Name *"><input className="form-control" value={form.name} onChange={set('name')} placeholder="e.g. Primary 4, S1A" /></FormGroup>
          <div className="form-row">
            <FormGroup label="Level"><input className="form-control" value={form.level} onChange={set('level')} placeholder="e.g. Primary, Secondary" /></FormGroup>
            <FormGroup label="Stream"><input className="form-control" value={form.stream} onChange={set('stream')} placeholder="e.g. A, B, C" /></FormGroup>
          </div>
          <div className="form-row">
            <FormGroup label="Capacity"><input className="form-control" type="number" value={form.capacity} onChange={set('capacity')} min={1} max={200} /></FormGroup>
            <FormGroup label="Status">
              <select className="form-control" value={form.status} onChange={set('status')}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </FormGroup>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?<Spinner size={14}/>:null} Save Class</button>
        </div>
      </Modal>

      <ConfirmModal open={modal==='delete'} onClose={() => setModal(null)} onConfirm={handleDelete} loading={saving}
        title="Delete Class" message={`Delete class "${selected?.name}"? Students in this class will need to be reassigned.`} />
    </div>
  );
}
