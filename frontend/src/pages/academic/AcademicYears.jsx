import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Lock, Unlock, Play, Square, Archive, ChevronDown, ChevronUp } from 'lucide-react';
import { academicAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, PageHeader, FormGroup, ConfirmModal } from '../../components/common';
import toast from 'react-hot-toast';

export default function AcademicYears() {
  const { hasRole } = useAuth();
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [terms, setTerms] = useState({});
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ year_name:'', start_date:'', end_date:'' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await academicAPI.getAll(); setYears(res.data.data); }
    catch { toast.error('Failed to load'); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleExpand = async (yearId) => {
    const next = !expanded[yearId];
    setExpanded(p => ({ ...p, [yearId]: next }));
    if (next && !terms[yearId]) {
      try {
        const res = await academicAPI.getTerms(yearId);
        setTerms(p => ({ ...p, [yearId]: res.data.data }));
      } catch {}
    }
  };

  const handleCreate = async () => {
    if (!form.year_name) { setErr('Year name is required'); return; }
    setSaving(true); setErr('');
    try {
      await academicAPI.create(form);
      toast.success('Academic year created with 3 terms');
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Failed'); }
    setSaving(false);
  };

  const handleYearStatus = async (id, status) => {
    try {
      await academicAPI.updateStatus(id, status);
      toast.success(`Academic year ${status}`);
      load();
      // refresh terms
      setTerms({});
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleTermAction = async (termId, action, yearId) => {
    setSaving(true);
    try {
      if (action === 'open') { await academicAPI.openTerm(termId); toast.success('Term opened'); }
      else { await academicAPI.closeTerm(termId); toast.success('Term closed'); }
      const res = await academicAPI.getTerms(yearId);
      setTerms(p => ({ ...p, [yearId]: res.data.data }));
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSaving(false);
  };

  const termStatusColor = { open:'badge-green', closed:'badge-red', future:'badge-amber' };
  const yearStatusColor = { active:'badge-green', closed:'badge-red', archived:'badge-gray' };

  const canManage = hasRole('SUPER_ADMIN','DOS');

  return (
    <div className="page-content">
      <PageHeader
        title="Academic Years"
        subtitle="Manage academic years, terms, and term locks"
        actions={canManage && <button className="btn btn-primary" onClick={() => { setForm({ year_name:'',start_date:'',end_date:'' }); setErr(''); setModal('add'); }}><Plus size={15} /> New Academic Year</button>}
      />

      {loading ? (
        <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'4rem',gap:10 }}>
          <Spinner /><span style={{ color:'var(--muted)' }}>Loading academic years…</span>
        </div>
      ) : years.length === 0 ? (
        <div className="card"><div className="empty-state"><Calendar size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No academic years created yet</p></div></div>
      ) : years.map(year => (
        <div className="card mb-2" key={year.id}>
          {/* Year header */}
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer' }} onClick={() => toggleExpand(year.id)}>
            <div style={{ display:'flex',alignItems:'center',gap:12 }}>
              <div style={{ width:40,height:40,background:'var(--blue-lt)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <Calendar size={18} color="var(--blue)" />
              </div>
              <div>
                <div style={{ fontWeight:700,fontSize:16 }}>{year.year_name}</div>
                <div style={{ fontSize:12,color:'var(--muted)' }}>
                  {year.start_date ? new Date(year.start_date).toLocaleDateString() : 'No dates set'}
                  {year.student_count != null && ` · ${year.student_count} students`}
                </div>
              </div>
            </div>
            <div style={{ display:'flex',alignItems:'center',gap:8 }}>
              <span className={`badge ${yearStatusColor[year.status]||'badge-gray'}`}>{year.status}</span>
              {canManage && (
                <div style={{ display:'flex',gap:4 }} onClick={e => e.stopPropagation()}>
                  {year.status !== 'active' && (
                    <button className="btn btn-success btn-sm" onClick={() => handleYearStatus(year.id,'active')} title="Activate">
                      <Play size={12} /> Activate
                    </button>
                  )}
                  {year.status === 'active' && (
                    <button className="btn btn-warning btn-sm" onClick={() => handleYearStatus(year.id,'closed')} title="Close">
                      <Square size={12} /> Close
                    </button>
                  )}
                  {year.status === 'closed' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => handleYearStatus(year.id,'archived')} title="Archive">
                      <Archive size={12} /> Archive
                    </button>
                  )}
                </div>
              )}
              {expanded[year.id] ? <ChevronUp size={16} color="var(--muted)" /> : <ChevronDown size={16} color="var(--muted)" />}
            </div>
          </div>

          {/* Terms accordion */}
          {expanded[year.id] && (
            <div style={{ marginTop:'1rem',borderTop:'1px solid var(--border)',paddingTop:'1rem' }}>
              <div style={{ fontSize:12,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.5px',marginBottom:10 }}>Terms</div>
              {!terms[year.id] ? (
                <div style={{ display:'flex',gap:8,color:'var(--muted)',fontSize:13 }}><Spinner size={14} /> Loading terms…</div>
              ) : (
                <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10 }}>
                  {terms[year.id].map(term => (
                    <div key={term.id} style={{ border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'12px 14px' }}>
                      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8 }}>
                        <div style={{ fontWeight:600,fontSize:14 }}>{term.term_name}</div>
                        <span className={`badge ${termStatusColor[term.status]||'badge-gray'}`}>{term.status}</span>
                      </div>
                      {term.opened_at && <div style={{ fontSize:11,color:'var(--muted)',marginBottom:4 }}>Opened: {new Date(term.opened_at).toLocaleDateString()}</div>}
                      {term.closed_at && <div style={{ fontSize:11,color:'var(--muted)',marginBottom:8 }}>Closed: {new Date(term.closed_at).toLocaleDateString()}</div>}
                      {canManage && year.status === 'active' && (
                        <div style={{ display:'flex',gap:6,marginTop:8 }}>
                          {term.status !== 'open' && (
                            <button className="btn btn-success btn-sm" disabled={saving} onClick={() => handleTermAction(term.id,'open',year.id)}>
                              <Unlock size={11} /> Open Term
                            </button>
                          )}
                          {term.status === 'open' && (
                            <button className="btn btn-danger btn-sm" disabled={saving} onClick={() => handleTermAction(term.id,'close',year.id)}>
                              <Lock size={11} /> Close Term
                            </button>
                          )}
                        </div>
                      )}
                      {year.status !== 'active' && (
                        <div style={{ fontSize:11,color:'var(--muted)',fontStyle:'italic' }}>Year not active</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canManage && (
                <div style={{ marginTop:'1rem',padding:'10px 14px',background:'var(--amber-lt)',border:'1px solid var(--amber-bd)',borderRadius:'var(--radius)',fontSize:12,color:'var(--amber)' }}>
                  <strong>DOS Term Controls:</strong> Only one term can be open at a time. Opening a term automatically closes any previously open term. Closed terms lock all mark entry for teachers.
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {/* Create Modal */}
      <Modal open={modal==='add'} onClose={() => setModal(null)} title="Create New Academic Year">
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          <Alert type="info">Creating an academic year automatically generates Term 1, Term 2, and Term 3 in <strong>future</strong> status. Open each term when ready.</Alert>
          <FormGroup label="Academic Year Name *">
            <input className="form-control" value={form.year_name} onChange={e => setForm(p=>({...p,year_name:e.target.value}))} placeholder="e.g. 2025-2026" />
          </FormGroup>
          <div className="form-row">
            <FormGroup label="Start Date"><input className="form-control" type="date" value={form.start_date} onChange={e => setForm(p=>({...p,start_date:e.target.value}))} /></FormGroup>
            <FormGroup label="End Date"><input className="form-control" type="date" value={form.end_date} onChange={e => setForm(p=>({...p,end_date:e.target.value}))} /></FormGroup>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving?<Spinner size={14}/>:null} Create Year</button>
        </div>
      </Modal>
    </div>
  );
}
