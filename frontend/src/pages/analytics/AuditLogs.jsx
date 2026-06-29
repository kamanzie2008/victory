import { useState, useEffect } from 'react';
import { Shield, RefreshCw, Search } from 'lucide-react';
import { analyticsAPI } from '../../api';
import { Spinner, PageHeader, RoleBadge } from '../../components/common';
import toast from 'react-hot-toast';

const actionColor = (action) => {
  if (action?.includes('LOGIN')) return 'badge-blue';
  if (action?.includes('CREAT') || action?.includes('ADD')) return 'badge-green';
  if (action?.includes('UPDAT') || action?.includes('EDIT')) return 'badge-amber';
  if (action?.includes('DELET') || action?.includes('REMOV') || action?.includes('SUSPEND')) return 'badge-red';
  if (action?.includes('APPROV') || action?.includes('LOCK')) return 'badge-purple';
  if (action?.includes('SUBMIT')) return 'badge-teal';
  return 'badge-gray';
};

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await analyticsAPI.auditLogs(); setLogs(res.data.data); }
    catch { toast.error('Failed to load audit logs'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = logs.filter(l =>
    `${l.first_name} ${l.last_name} ${l.action} ${l.entity_type}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-content">
      <PageHeader
        title="Audit Log"
        subtitle="Track all system actions and changes"
        actions={
          <button className="btn btn-secondary btn-sm" onClick={load}>
            <RefreshCw size={13} /> Refresh
          </button>
        }
      />

      <div className="card mb-2" style={{ padding:'1rem' }}>
        <div style={{ position:'relative',maxWidth:400 }}>
          <Search size={14} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted)' }} />
          <input className="form-control" placeholder="Search logs…" value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft:32 }} />
        </div>
      </div>

      <div className="card" style={{ padding:0 }}>
        {loading ? (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem',gap:10 }}>
            <Spinner /><span style={{ color:'var(--muted)' }}>Loading logs…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Shield size={40} style={{ opacity:.2,display:'block',margin:'0 auto 12px' }} /><p>No audit logs found</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>User</th><th>Role</th><th>Action</th><th>Entity</th><th>Timestamp</th></tr>
              </thead>
              <tbody>
                {filtered.map((log, i) => (
                  <tr key={log.id}>
                    <td style={{ color:'var(--muted)',fontWeight:700,fontSize:12 }}>{i+1}</td>
                    <td>
                      <div style={{ fontWeight:600,fontSize:13 }}>{log.first_name} {log.last_name}</div>
                    </td>
                    <td>{log.role ? <RoleBadge role={log.role} /> : <span className="badge badge-gray">—</span>}</td>
                    <td>
                      <span className={`badge ${actionColor(log.action)}`} style={{ fontSize:11 }}>
                        {log.action?.replace(/_/g,' ')}
                      </span>
                    </td>
                    <td style={{ color:'var(--muted)',fontSize:12 }}>{log.entity_type || '—'}</td>
                    <td style={{ color:'var(--muted)',fontSize:12,whiteSpace:'nowrap' }}>
                      {new Date(log.created_at).toLocaleString()}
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
