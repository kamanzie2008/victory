const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');

const getAllStudents = async (req, res) => {
  try {
    const { class_id, academic_year_id, status, search } = req.query;
    let query = `SELECT s.*, c.name as class_name, ay.year_name
      FROM students s
      LEFT JOIN classes c ON s.current_class_id = c.id
      LEFT JOIN academic_years ay ON s.academic_year_id = ay.id
      WHERE 1=1`;
    const params = [];
    if (class_id) { query += ' AND s.current_class_id = ?'; params.push(class_id); }
    if (academic_year_id) { query += ' AND s.academic_year_id = ?'; params.push(academic_year_id); }
    if (status) { query += ' AND s.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (s.first_name LIKE ? OR s.last_name LIKE ? OR s.student_id_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY s.last_name, s.first_name';
    const [students] = await pool.query(query, params);
    res.json({ success: true, data: students, total: students.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getStudentById = async (req, res) => {
  try {
    const [students] = await pool.query(
      `SELECT s.*, c.name as class_name, ay.year_name
       FROM students s
       LEFT JOIN classes c ON s.current_class_id = c.id
       LEFT JOIN academic_years ay ON s.academic_year_id = ay.id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (!students.length) return res.status(404).json({ success: false, message: 'Student not found' });

    // Get promotion history
    const [promotions] = await pool.query(
      `SELECT p.*, fc.name as from_class, tc.name as to_class, fy.year_name as from_year, ty.year_name as to_year
       FROM promotions p
       LEFT JOIN classes fc ON p.from_class_id = fc.id
       LEFT JOIN classes tc ON p.to_class_id = tc.id
       LEFT JOIN academic_years fy ON p.from_year_id = fy.id
       LEFT JOIN academic_years ty ON p.to_year_id = ty.id
       WHERE p.student_id = ? ORDER BY p.promoted_at DESC`,
      [req.params.id]
    );

    res.json({ success: true, data: { ...students[0], promotions } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createStudent = async (req, res) => {
  try {
    const { student_id_code, registration_number, first_name, last_name, gender,
      date_of_birth, age, current_class_id, academic_year_id, parent_name,
      parent_phone, address, admission_date } = req.body;

    if (!first_name || !last_name || !gender) {
      return res.status(400).json({ success: false, message: 'Required fields missing' });
    }

    const id = uuidv4();
    const code = student_id_code || `VA${Date.now().toString().slice(-5)}`;

    await pool.query(
      `INSERT INTO students (id, student_id_code, registration_number, first_name, last_name, gender,
        date_of_birth, age, current_class_id, academic_year_id, parent_name, parent_phone,
        address, admission_date, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, code, registration_number, first_name, last_name, gender, date_of_birth, age,
        current_class_id, academic_year_id, parent_name, parent_phone, address, admission_date, req.user.id]
    );

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'STUDENT_CREATED', 'students', id]);

    res.status(201).json({ success: true, message: 'Student created', data: { id, student_id_code: code } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const allowedFields = ['student_id_code', 'registration_number', 'first_name', 'last_name', 'gender',
      'date_of_birth', 'age', 'current_class_id', 'academic_year_id', 'parent_name',
      'parent_phone', 'address', 'admission_date', 'status'];
    const fields = req.body;
    const validFields = Object.keys(fields).filter(k => allowedFields.includes(k));
    if (!validFields.length) return res.status(400).json({ success: false, message: 'No valid fields to update' });
    const sets = validFields.map(k => `${k} = ?`).join(', ');
    const values = validFields.map(k => fields[k]);
    await pool.query(`UPDATE students SET ${sets} WHERE id = ?`, [...values, id]);
    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'STUDENT_UPDATED', 'students', id]);
    res.json({ success: true, message: 'Student updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await pool.query('UPDATE students SET status = ? WHERE id = ?', [status, id]);
    res.json({ success: true, message: `Student status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Student deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getStudentAcademicHistory = async (req, res) => {
  try {
    const [marks] = await pool.query(
      `SELECT m.*, s.name as subject_name, s.code as subject_code,
         ay.year_name, t.term_name, c.name as class_name
       FROM marks m
       JOIN subjects s ON m.subject_id = s.id
       JOIN academic_years ay ON m.academic_year_id = ay.id
       JOIN terms t ON m.term_id = t.id
       JOIN classes c ON m.class_id = c.id
       WHERE m.student_id = ? ORDER BY ay.year_name, t.term_name`,
      [req.params.id]
    );
    res.json({ success: true, data: marks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllStudents, getStudentById, createStudent, updateStudent,
  updateStudentStatus, deleteStudent, getStudentAcademicHistory };
