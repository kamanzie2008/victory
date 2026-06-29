import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, CheckSquare, Square, Users } from 'lucide-react';
import { studentsAPI, classesAPI, academicAPI, promotionsAPI } from '../../api';
import { Alert, Spinner, PageHeader, FormGroup, Select } from '../../components/common';
import toast from 'react-hot-toast';

export default function Promotions() {
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState([]);
  const [fromClass, setFromClass] = useState('');
  const [toClass, setToClass] = useState('');
  const [fromYear, setFromYear] = useState('');
  const [toYear, setToYear] = useState('');
  const [type, setType] = useState('promoted');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const init = async () => {
      const [cRes, yRes] = await Promise.all([classesAPI.getAll(), academicAPI.getAll()]);
      setClasses(cRes.data.data);
      setYears(yRes.data.data);
      const active = yRes.data.data.find(y => y.status === 'active');
      if (active) setFromYear(active.id);
    };
    init().catch(() => {});
  }, []);

  useEffect(() => {
    if (!fromClass || !fromYear) { setStudents([]); setSelected([]); return; }
    setLoading(true);
    studentsAPI.getAll({ class_id: fromClass, academic_year_id: fromYear, status: 'active' })
      .then(r => { setStudents(r.data.data); setSelected([]); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [fromClass, fromYear]);

  const toggleStudent = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };
  const toggleAll = () => {
    setSelected(selected.length === students.length ? [] : students.map(s => s.id));
  };

  const handlePromote = async () => {
    if (!fromClass || !toYear) { setErr('Please select from-class and destination year'); return; }
    if (!toClass && type !== 'graduated') { setErr('Please select a destination class'); return; }
    if (selected.length === 0) { setErr('Please select at least one student'); return; }
    setErr(''); setSaving(true);
    try {
      await promotionsAPI.promote({
        student_ids: selected,
        from_class_id: fromClass,
        to_class_id: toClass || fromClass,
        from_year_id: fromYear,
        to_year_id: toYear,
        promotion_type: type,
        remarks,
      });
      toast.success(`${selected.length} student(s) ${type} successfully`);
      setSelected([]);
      // Reload students
      const r = await studentsAPI.getAll({ class_id: fromClass, academic_year_id: fromYear, status: 'active' });
      setStudents(r.data.data);
    } catch (e) { setErr(e.response?.data?.message || 'Promotion failed'); }
    setSaving(false);
  };

  const classOpts = classes.map(c => ({ value: c.id, label: c.name }));
  const yearOpts = years.map(y => ({ value: y.id, label: `${y.year_name} (${y.status})` }));

  const typeColors = {
    promoted: 'badge-green', graduated: 'badge-purple',
    repeated: 'badge-amber', transferred: 'badge-blue'
  };

  return (
    <div className="page-content">
      <PageHeader
        title="Student Promotions"
        subtitle="Promote, graduate, or transfer students between classes and years"
      />

      <div className="grid-2 mb-2">
        {/* Source selection */}
        <div className="card">
          <div className="card-header"><span className="card-title">Source</span></div>
          <FormGroup label="From Academic Year">
            <Select value={fromYear} onChange={setFromYear} options={yearOpts} placeholder="Select year" />
          </FormGroup>
          <FormGroup label="From Class">
            <Select value={fromClass} onChange={setFromClass} options={classOpts} placeholder="Select class" />
          </FormGroup>
        </div>

        {/* Destination selection */}
        <div className="card">
          <div className="card-header"><span className="card-title">Destination & Type</span></div>
          <FormGroup label="Promotion Type">
            <select className="form-control" value={type} onChange={e => setType(e.target.value)}>
              <option value="promoted">Promoted (next class)</option>
              <option value="graduated">Graduated</option>
              <option value="repeated">Repeated (same class)</option>
              <option value="transferred">Transferred</option>
            </select>
          </FormGroup>
          <FormGroup label="To Academic Year">
            <Select value={toYear} onChange={setToYear} options={yearOpts} placeholder="Select destination year" />
          </FormGroup>
          {type !== 'graduated' && (
            <FormGroup label="To Class">
              <Select value={toClass} onChange={setToClass} options={classOpts} placeholder="Select destination class" />
            </FormGroup>
          )}
          <FormGroup label="Remarks (Optional)">
            <input className="form-control" value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="e.g. End of academic year promotion" />
          </FormGroup>
        </div>
      </div>

      {/* Students list */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">
            Students {students.length > 0 && `(${students.length} active)`}
          </span>
          {students.length > 0 && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{selected.length} selected</span>
              <button className="btn btn-secondary btn-sm" onClick={toggleAll}>
                {selected.length === students.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                className={`btn btn-sm ${type === 'graduated' ? 'btn-purple' : 'btn-success'}`}
                style={{ background: type === 'graduated' ? 'var(--purple)' : 'var(--green)', color: '#fff' }}
                onClick={handlePromote}
                disabled={saving || selected.length === 0}
              >
                {saving ? <Spinner size={13} /> : <TrendingUp size={13} />}
                {saving ? 'Processing…' : `${type.charAt(0).toUpperCase() + type.slice(1)} Selected (${selected.length})`}
              </button>
            </div>
          )}
        </div>

        {err && <Alert type="error">{err}</Alert>}

        {!fromClass ? (
          <div className="empty-state">
            <Users size={36} style={{ opacity: .2, display: 'block', margin: '0 auto 12px' }} />
            <p>Select a class above to view students</p>
          </div>
        ) : loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem', gap: 10 }}>
            <Spinner /><span style={{ color: 'var(--muted)' }}>Loading students…</span>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state"><p>No active students in this class for the selected year</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" checked={selected.length === students.length && students.length > 0}
                      onChange={toggleAll} style={{ cursor: 'pointer', width: 16, height: 16 }} />
                  </th>
                  <th>Student</th>
                  <th>ID</th>
                  <th>Gender</th>
                  <th>Age</th>
                  <th>Class</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => {
                  const isSelected = selected.includes(s.id);
                  return (
                    <tr key={s.id} onClick={() => toggleStudent(s.id)} style={{ cursor: 'pointer', background: isSelected ? 'var(--blue-lt)' : undefined }}>
                      <td onClick={e => e.stopPropagation()}>
                        <input type="checkbox" checked={isSelected} onChange={() => toggleStudent(s.id)}
                          style={{ cursor: 'pointer', width: 16, height: 16 }} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar av-sm av-teal">{s.first_name[0]}{s.last_name[0]}</div>
                          <span style={{ fontWeight: 600 }}>{s.first_name} {s.last_name}</span>
                        </div>
                      </td>
                      <td><code style={{ fontSize: 11, background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{s.student_id_code}</code></td>
                      <td>{s.gender}</td>
                      <td>{s.age || '—'}</td>
                      <td><span className="badge badge-blue">{s.class_name}</span></td>
                      <td><span className="badge badge-green">{s.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info box */}
      <div className="card mt-2" style={{ border: '1px solid var(--amber-bd)', background: 'var(--amber-lt)' }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          {[
            ['Promoted', 'Student moves to the next class in the new year', 'var(--green)'],
            ['Graduated', 'Student completes their final class (P6/S6)', 'var(--purple)'],
            ['Repeated', 'Student remains in the same class for another year', 'var(--amber)'],
            ['Transferred', 'Student transfers to another school', 'var(--blue)'],
          ].map(([t, d, c]) => (
            <div key={t} style={{ minWidth: 180 }}>
              <div style={{ fontWeight: 700, color: c, marginBottom: 2 }}>{t}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
