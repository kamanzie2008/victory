const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');

const getAllTeachers = async (req, res) => {
  try {
    const [teachers] = await pool.query(
      `SELECT t.*, u.first_name, u.last_name, u.email, u.phone, u.username, u.status as user_status,
         d.name as department_name
       FROM teachers t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN departments d ON t.department_id = d.id
       ORDER BY u.last_name`
    );
    res.json({ success: true, data: teachers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getTeacherById = async (req, res) => {
  try {
    const [teachers] = await pool.query(
      `SELECT t.*, u.first_name, u.last_name, u.email, u.phone, u.username,
         d.name as department_name
       FROM teachers t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN departments d ON t.department_id = d.id
       WHERE t.id = ?`,
      [req.params.id]
    );
    if (!teachers.length) return res.status(404).json({ success: false, message: 'Teacher not found' });

    const [assignments] = await pool.query(
      `SELECT ta.*, c.name as class_name, s.name as subject_name, s.code as subject_code, ay.year_name
       FROM teacher_assignments ta
       JOIN classes c ON ta.class_id = c.id
       JOIN subjects s ON ta.subject_id = s.id
       JOIN academic_years ay ON ta.academic_year_id = ay.id
       WHERE ta.teacher_id = ? ORDER BY ay.year_name, c.name`,
      [req.params.id]
    );

    res.json({ success: true, data: { ...teachers[0], assignments } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createTeacher = async (req, res) => {
  try {
    const { user_id, teacher_id_code, qualification, department_id, employment_date } = req.body;

    const [existing] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [user_id]);
    if (existing.length) return res.status(409).json({ success: false, message: 'Teacher profile already exists' });

    const id = uuidv4();
    const code = teacher_id_code || `TCH${Date.now().toString().slice(-4)}`;

    await pool.query(
      'INSERT INTO teachers (id, user_id, teacher_id_code, qualification, department_id, employment_date) VALUES (?,?,?,?,?,?)',
      [id, user_id, code, qualification, department_id || null, employment_date]
    );

    res.status(201).json({ success: true, message: 'Teacher profile created', data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const { qualification, department_id, employment_date, status } = req.body;
    await pool.query(
      'UPDATE teachers SET qualification=?, department_id=?, employment_date=?, status=? WHERE id=?',
      [qualification, department_id || null, employment_date, status, id]
    );
    res.json({ success: true, message: 'Teacher updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const assignTeacher = async (req, res) => {
  try {
    const { teacher_id, class_id, subject_id, academic_year_id } = req.body;
    const id = uuidv4();
    await pool.query(
      'INSERT INTO teacher_assignments (id, teacher_id, class_id, subject_id, academic_year_id, assigned_by) VALUES (?,?,?,?,?,?)',
      [id, teacher_id, class_id, subject_id, academic_year_id, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Teacher assigned successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Assignment already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
};

const removeAssignment = async (req, res) => {
  try {
    await pool.query('DELETE FROM teacher_assignments WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Assignment removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getMyAssignments = async (req, res) => {
  try {
    const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });

    const { academic_year_id } = req.query;
    let query = `SELECT ta.*, c.name as class_name, s.name as subject_name, s.code, ay.year_name
      FROM teacher_assignments ta
      JOIN classes c ON ta.class_id = c.id
      JOIN subjects s ON ta.subject_id = s.id
      JOIN academic_years ay ON ta.academic_year_id = ay.id
      WHERE ta.teacher_id = ?`;
    const params = [teacher[0].id];
    if (academic_year_id) { query += ' AND ta.academic_year_id = ?'; params.push(academic_year_id); }
    const [assignments] = await pool.query(query, params);
    res.json({ success: true, data: assignments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getTeacherDashboard = async (req, res) => {
  try {
    const [teacher] = await pool.query('SELECT * FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
    const tid = teacher[0].id;

    const [activeYear] = await pool.query('SELECT * FROM academic_years WHERE status = "active" LIMIT 1');
    const [activeTerm] = await pool.query(
      'SELECT * FROM terms WHERE status = "open" AND academic_year_id = ? LIMIT 1',
      activeYear.length ? [activeYear[0].id] : ['']
    );
    const [assignments] = await pool.query(
      `SELECT DISTINCT c.id, c.name as class_name, s.id as subject_id, s.name as subject_name
       FROM teacher_assignments ta
       JOIN classes c ON ta.class_id = c.id
       JOIN subjects s ON ta.subject_id = s.id
       WHERE ta.teacher_id = ? AND ta.academic_year_id = ?`,
      [tid, activeYear.length ? activeYear[0].id : '']
    );
    const [pendingMarks] = await pool.query(
      'SELECT COUNT(*) as total FROM marks WHERE teacher_id = ? AND status = "draft"',
      [tid]
    );

    res.json({
      success: true,
      data: {
        teacher: { ...teacher[0], user: req.user },
        active_year: activeYear[0] || null,
        active_term: activeTerm[0] || null,
        assignments,
        pending_marks: pendingMarks[0].total,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllTeachers, getTeacherById, createTeacher, updateTeacher,
  assignTeacher, removeAssignment, getMyAssignments, getTeacherDashboard };
