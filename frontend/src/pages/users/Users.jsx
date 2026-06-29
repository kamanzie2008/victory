import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, UserX, Shield, Users } from 'lucide-react';
import { usersAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Alert, Spinner, RoleBadge, PageHeader, FormGroup, ConfirmModal } from '../../components/common';
import toast from 'react-hot-toast';

const EMPTY = { username:'', email:'', password:'School@123', role:'TEACHER', first_name:'', last_name:'', phone:'' };

export default function UsersPage() {
  const { user: currentUser, hasRole } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await usersAPI.getAll(); setUsers(res.data.data); }
    catch { toast.error('Failed to load users'); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = users.filter(u =>
    `${u.first_name} ${u.last_name} ${u.email} ${u.username} ${u.role}`.toLowerCase().includes(search.toLowerCase())
  );

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const openAdd = () => { setForm(EMPTY); setErr(''); setModal('add'); };
  const openEdit = (u) => { setSelected(u); setForm({ ...u, password: '' }); setErr(''); setModal('edit'); };
  const openDelete = (u) => { setSelected(u); setModal('delete'); };

  // DOS can only create TEACHER role
  const allowedRoles = hasRole('SUPER_ADMIN')
    ? ['SUPER_ADMIN', 'DOS', 'TEACHER']
    : ['TEACHER'];

  const handleSave = async () => {
    if (!form.first_name || !form.last_name || !form.username || !form.email) { setErr('All required fields must be filled'); return; }
    if (modal === 'add' && !form.password) { setErr('Password is required'); return; }
    setSaving(true); setErr('');
    try {
      if (modal === 'add') {
        await usersAPI.create(form);
        toast.success('User created successfully');
      } else {
        await usersAPI.update(selected.id, { first_name: form.first_name, last_name: form.last_name, phone: form.phone, role: form.role, status: form.status });
        toast.success('User updated');
      }
      setModal(null); load();
    } catch (e) { setErr(e.response?.data?.message || 'Save failed'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await usersAPI.delete(selected.id); toast.success('User suspended'); setModal(null); load(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSaving(false);
  };

  const initials = u => `${u.first_name?.[0]||''}${u.last_name?.[0]||''}`.toUpperCase();
  const avatarColor = { SUPER_ADMIN:'av-purple', DOS:'av-blue', TEACHER:'av-green' };

  const roleCount = (role) => users.filter(u => u.role === role).length;

  return (
    <div className="page-content">
      <PageHeader
        title="User Management"
        subtitle="Manage system users and their roles"
        actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add User</button>}
      />

      {/* Role summary */}
      <div className="stat-grid mb-2">
        {[['SUPER_ADMIN','Super Admins','var(--purple)'],['DOS','Directors of Study','var(--blue)'],['TEACHER','Teachers','var(--green)']].map(([role,label,color])=>(
          <div className="stat-card" key={role}>
            <div className="stat-val" style={{ color }}>{roleCount(role)}</div>
            <div className="stat-lbl">{label}</div>
          </div>
        ))}
      </div>

      <div className="card mb-2" style={{ padding:'1rem' }}>
        <div style={{ position:'relative', maxWidth:360 }}>
          <Search size={14} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted)' }} />
          <input className="form-control" placeholder="Search users…" value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft:32 }} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        {loading ? (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}>
            <Spinner /><span style={{ color:'var(--muted)' }}>Loading users…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Users size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No users found</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>User</th><th>Username</th><th>Email</th><th>Role</th><th>Phone</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        <div className={`avatar av-sm ${avatarColor[u.role]||'av-blue'}`}>{initials(u)}</div>
                        <span style={{ fontWeight:600 }}>{u.first_name} {u.last_name}</span>
                      </div>
                    </td>
                    <td><code style={{ fontSize:12,background:'var(--bg)',padding:'2px 6px',borderRadius:4 }}>{u.username}</code></td>
                    <td style={{ color:'var(--muted)',fontSize:13 }}>{u.email}</td>
                    <td><RoleBadge role={u.role} /></td>
                    <td style={{ color:'var(--muted)',fontSize:13 }}>{u.phone || '—'}</td>
                    <td><span className={`badge ${u.status==='active'?'badge-green':'badge-red'}`}>{u.status}</span></td>
                    <td style={{ color:'var(--muted)',fontSize:12 }}>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display:'flex',gap:4 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}><Edit2 size={13} /></button>
                        {hasRole('SUPER_ADMIN') && u.id !== currentUser.id && (
                          <button className="btn btn-danger btn-sm" onClick={() => openDelete(u)}><UserX size={13} /></button>
                        )}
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
      <Modal open={modal==='add'||modal==='edit'} onClose={() => setModal(null)} title={modal==='add'?'Add New User':'Edit User'}>
        <div className="modal-body">
          {err && <Alert type="error">{err}</Alert>}
          {!hasRole('SUPER_ADMIN') && (
            <Alert type="info">As DOS, you can only create <strong>Teacher</strong> accounts.</Alert>
          )}
          <div className="form-row">
            <FormGroup label="First Name *"><input className="form-control" value={form.first_name} onChange={set('first_name')} placeholder="First name" /></FormGroup>
            <FormGroup label="Last Name *"><input className="form-control" value={form.last_name} onChange={set('last_name')} placeholder="Last name" /></FormGroup>
          </div>
          <FormGroup label="Username *"><input className="form-control" value={form.username} onChange={set('username')} placeholder="e.g. john.math" disabled={modal==='edit'} /></FormGroup>
          <FormGroup label="Email Address *"><input className="form-control" type="email" value={form.email} onChange={set('email')} placeholder="user@school.edu" disabled={modal==='edit'} /></FormGroup>
          <FormGroup label="Phone"><input className="form-control" value={form.phone} onChange={set('phone')} placeholder="08000000000" /></FormGroup>
          <div className="form-row">
            <FormGroup label="Role *">
              <select className="form-control" value={form.role} onChange={set('role')} disabled={modal==='edit' && !hasRole('SUPER_ADMIN')}>
                {allowedRoles.map(r => <option key={r} value={r}>{r.replace('_',' ')}</option>)}
              </select>
            </FormGroup>
            {modal==='edit' && (
              <FormGroup label="Status">
                <select className="form-control" value={form.status} onChange={set('status')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </FormGroup>
            )}
          </div>
          {modal==='add' && (
            <FormGroup label="Password *"><input className="form-control" type="password" value={form.password} onChange={set('password')} placeholder="Min 8 characters" /></FormGroup>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModal(null)} disabled={saving}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?<Spinner size={14}/>:null} {saving?'Saving…':'Save User'}</button>
        </div>
      </Modal>

      <ConfirmModal open={modal==='delete'} onClose={() => setModal(null)} onConfirm={handleDelete} loading={saving}
        title="Suspend User" message={`Suspend ${selected?.first_name} ${selected?.last_name}? They will no longer be able to log in.`} />
    </div>
  );
}
