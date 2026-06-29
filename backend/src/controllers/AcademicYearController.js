const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');

// ACADEMIC YEARS
const getAllAcademicYears = async (req, res) => {
  try {
    const [years] = await pool.query(
      `SELECT ay.*, u.first_name, u.last_name,
         (SELECT COUNT(*) FROM students WHERE academic_year_id = ay.id) as student_count
       FROM academic_years ay
       LEFT JOIN users u ON ay.created_by = u.id
       ORDER BY ay.year_name DESC`
    );
    res.json({ success: true, data: years });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createAcademicYear = async (req, res) => {
  try {
    const { year_name, start_date, end_date } = req.body;
    if (!year_name) return res.status(400).json({ success: false, message: 'Year name is required' });

    const id = uuidv4();
    await pool.query(
      'INSERT INTO academic_years (id, year_name, status, start_date, end_date, created_by) VALUES (?,?,?,?,?,?)',
      [id, year_name, 'active', start_date, end_date, req.user.id]
    );

    // Create 3 terms for this year
    for (const termName of ['Term 1', 'Term 2', 'Term 3']) {
      await pool.query(
        'INSERT INTO terms (id, academic_year_id, term_name, status) VALUES (?,?,?,?)',
        [uuidv4(), id, termName, 'future']
      );
    }

    res.status(201).json({ success: true, message: 'Academic year created with 3 terms', data: { id } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Academic year already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateAcademicYearStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'closed', 'archived'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    if (status === 'active') {
      await pool.query('UPDATE academic_years SET status = "closed" WHERE status = "active" AND id != ?', [id]);
    }
    await pool.query('UPDATE academic_years SET status = ? WHERE id = ?', [status, id]);
    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, `ACADEMIC_YEAR_${status.toUpperCase()}`, 'academic_years', id]);
    res.json({ success: true, message: `Academic year ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getActiveYear = async (req, res) => {
  try {
    const [years] = await pool.query('SELECT * FROM academic_years WHERE status = "active" LIMIT 1');
    if (!years.length) return res.json({ success: true, data: null });
    const [terms] = await pool.query('SELECT * FROM terms WHERE academic_year_id = ? ORDER BY term_name', [years[0].id]);
    res.json({ success: true, data: { ...years[0], terms } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// TERMS
const getTerms = async (req, res) => {
  try {
    const { academic_year_id } = req.query;
    const [terms] = await pool.query(
      'SELECT * FROM terms WHERE academic_year_id = ? ORDER BY term_name',
      [academic_year_id]
    );
    res.json({ success: true, data: terms });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const openTerm = async (req, res) => {
  try {
    const { id } = req.params;
    // Close any currently open terms in same year
    const [term] = await pool.query('SELECT * FROM terms WHERE id = ?', [id]);
    if (!term.length) return res.status(404).json({ success: false, message: 'Term not found' });
    await pool.query(
      'UPDATE terms SET status = "closed", closed_by = ?, closed_at = NOW() WHERE academic_year_id = ? AND status = "open"',
      [req.user.id, term[0].academic_year_id]
    );
    await pool.query(
      'UPDATE terms SET status = "open", opened_by = ?, opened_at = NOW() WHERE id = ?',
      [req.user.id, id]
    );
    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'TERM_OPENED', 'terms', id]);
    res.json({ success: true, message: 'Term opened successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const closeTerm = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      'UPDATE terms SET status = "closed", closed_by = ?, closed_at = NOW() WHERE id = ?',
      [req.user.id, id]
    );
    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'TERM_CLOSED', 'terms', id]);
    res.json({ success: true, message: 'Term closed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllAcademicYears, createAcademicYear, updateAcademicYearStatus, getActiveYear, getTerms, openTerm, closeTerm };
