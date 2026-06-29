const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');

const getMarksForClass = async (req, res) => {
  try {
    const { class_id, subject_id, academic_year_id, term_id, period } = req.query;

    // For teachers, verify access to this class
    if (req.user.role === 'TEACHER') {
      const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
      if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
      const [assignment] = await pool.query(
        'SELECT id FROM teacher_assignments WHERE teacher_id = ? AND class_id = ? AND subject_id = ? AND academic_year_id = ?',
        [teacher[0].id, class_id, subject_id, academic_year_id]
      );
      if (!assignment.length) return res.status(403).json({ success: false, message: 'Access denied to this class or subject' });
    }

    const [marks] = await pool.query(
      `SELECT m.*, s.first_name, s.last_name, s.student_id_code,
         sub.name as subject_name, u.first_name as teacher_fname, u.last_name as teacher_lname
       FROM marks m
       JOIN students s ON m.student_id = s.id
       JOIN subjects sub ON m.subject_id = sub.id
       JOIN teachers t ON m.teacher_id = t.id
       JOIN users u ON t.user_id = u.id
       WHERE m.class_id = ? AND m.subject_id = ? AND m.academic_year_id = ? AND m.term_id = ?
         ${period ? 'AND m.period = ?' : ''}
       ORDER BY s.last_name, s.first_name`,
      period
        ? [class_id, subject_id, academic_year_id, term_id, period]
        : [class_id, subject_id, academic_year_id, term_id]
    );
    res.json({ success: true, data: marks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const enterMarks = async (req, res) => {
  try {
    const { marks_data } = req.body;
    // marks_data: array of { student_id, subject_id, class_id, academic_year_id, term_id, period, assessment_date, cat_score, exam_score }
    if (!Array.isArray(marks_data) || !marks_data.length) {
      return res.status(400).json({ success: false, message: 'No marks data provided' });
    }

    const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacher.length) return res.status(403).json({ success: false, message: 'Teacher profile not found' });
    const teacherId = teacher[0].id;

    // Validate term is open
    const firstMark = marks_data[0];
    const [term] = await pool.query(
      `SELECT t.status, ay.status as year_status FROM terms t
       JOIN academic_years ay ON t.academic_year_id = ay.id
       WHERE t.id = ? AND t.academic_year_id = ?`,
       [firstMark.term_id, firstMark.academic_year_id]
    );

    if (!term.length) return res.status(404).json({ success: false, message: 'Term not found' });
    if (term[0].year_status !== 'active') {
      return res.status(403).json({ success: false, message: 'Academic year is not active' });
    }
    if (term[0].status !== 'open') {
      return res.status(403).json({
        success: false,
        message: term[0].status === 'closed'
          ? 'Term Closed. Marks Entry Disabled. Contact DOS.'
          : 'Term Not Yet Open. Marks Entry Disabled.',
        code: term[0].status === 'closed' ? 'TERM_CLOSED' : 'TERM_FUTURE',
      });
    }

    // Check teacher is assigned to class + subject
    const { class_id, subject_id, academic_year_id } = firstMark;
    const [assignment] = await pool.query(
      'SELECT id FROM teacher_assignments WHERE teacher_id = ? AND class_id = ? AND subject_id = ? AND academic_year_id = ?',
      [teacherId, class_id, subject_id, academic_year_id]
    );
    if (!assignment.length && req.user.role === 'TEACHER') {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class or subject' });
    }

    // Get subject max scores for dynamic validation
    const [subject] = await pool.query('SELECT max_cat_score, max_exam_score FROM subjects WHERE id = ?', [subject_id]);
    const maxCatScore = subject.length ? (subject[0].max_cat_score || 40) : 40;
    const maxExamScore = subject.length ? (subject[0].max_exam_score || 60) : 60;

    // Validate scores
    const errors = [];
    marks_data.forEach((m, i) => {
      if (m.cat_score !== undefined && m.cat_score !== null) {
        if (m.cat_score < 0 || m.cat_score > maxCatScore) errors.push(`Row ${i + 1}: CAT score must be 0-${maxCatScore}`);
      }
      if (m.exam_score !== undefined && m.exam_score !== null) {
        if (m.exam_score < 0 || m.exam_score > maxExamScore) errors.push(`Row ${i + 1}: Exam score must be 0-${maxExamScore}`);
      }
    });
    if (errors.length) return res.status(400).json({ success: false, message: 'Validation failed', errors });

    // Check if any marks are locked/approved
    const studentIds = marks_data.map(m => m.student_id);
    const [lockedMarks] = await pool.query(
      `SELECT student_id FROM marks WHERE student_id IN (?) AND subject_id = ? AND class_id = ?
       AND term_id = ? AND status IN ('approved','locked')`,
      [studentIds, subject_id, class_id, firstMark.term_id]
    );
    if (lockedMarks.length && req.user.role === 'TEACHER') {
      return res.status(403).json({ success: false, message: 'Marks Already Approved By DOS. Editing Disabled.' });
    }

    // Upsert marks
    const results = [];
    for (const m of marks_data) {
      const [existing] = await pool.query(
        'SELECT id, status FROM marks WHERE student_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ? AND period = ?',
        [m.student_id, m.subject_id, m.academic_year_id, m.term_id, m.period]
      );

      if (existing.length) {
        if (['approved', 'locked'].includes(existing[0].status) && req.user.role === 'TEACHER') {
          results.push({ student_id: m.student_id, status: 'skipped', reason: 'Already approved' });
          continue;
        }
        await pool.query(
          'UPDATE marks SET cat_score=?, exam_score=?, assessment_date=?, updated_at=NOW() WHERE id=?',
          [m.cat_score ?? null, m.exam_score ?? null, m.assessment_date, existing[0].id]
        );
        results.push({ student_id: m.student_id, status: 'updated' });
      } else {
        const id = uuidv4();
        await pool.query(
          `INSERT INTO marks (id, student_id, subject_id, class_id, teacher_id, academic_year_id, term_id, period, assessment_date, cat_score, exam_score)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
          [id, m.student_id, m.subject_id, class_id, teacherId, academic_year_id, m.term_id, m.period, m.assessment_date, m.cat_score ?? null, m.exam_score ?? null]
        );
        results.push({ student_id: m.student_id, status: 'created' });
      }
    }

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type) VALUES (?,?,?,?)',
      [uuidv4(), req.user.id, 'MARKS_ENTERED', 'marks']);

    res.json({ success: true, message: 'Marks saved', results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const submitMarks = async (req, res) => {
  try {
    const { class_id, subject_id, academic_year_id, term_id, period } = req.body;
    const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacher.length) return res.status(403).json({ success: false, message: 'Teacher profile not found' });

    const [missing] = await pool.query(
      `SELECT s.id FROM students s
       WHERE s.current_class_id = ? AND s.status = 'active'
       AND s.id NOT IN (
         SELECT student_id FROM marks WHERE class_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ? AND period = ?
       )`,
      [class_id, class_id, subject_id, academic_year_id, term_id, period]
    );

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `${missing.length} student(s) are missing marks. All marks must be entered before submission.`,
        missing_count: missing.length,
      });
    }

    await pool.query(
      `UPDATE marks SET status = 'submitted', submitted_at = NOW()
       WHERE class_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ? AND period = ? AND teacher_id = ? AND status = 'draft'`,
      [class_id, subject_id, academic_year_id, term_id, period, teacher[0].id]
    );

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type) VALUES (?,?,?,?)',
      [uuidv4(), req.user.id, 'MARKS_SUBMITTED', 'marks']);

    res.json({ success: true, message: 'Marks submitted for DOS approval' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const approveMarks = async (req, res) => {
  try {
    const { class_id, subject_id, academic_year_id, term_id, period } = req.body;

    // Check for missing marks
    const [missing] = await pool.query(
      `SELECT COUNT(*) as cnt FROM students WHERE current_class_id = ? AND status = 'active'
       AND id NOT IN (SELECT student_id FROM marks WHERE class_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ? AND period = ?)`,
      [class_id, class_id, subject_id, academic_year_id, term_id, period]
    );
    if (missing[0].cnt > 0) {
      return res.status(400).json({ success: false, message: `${missing[0].cnt} student(s) missing marks. Cannot approve.` });
    }

    await pool.query(
      `UPDATE marks SET status = 'approved', approved_by = ?, approved_at = NOW()
       WHERE class_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ? AND period = ? AND status = 'submitted'`,
      [req.user.id, class_id, subject_id, academic_year_id, term_id, period]
    );

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type) VALUES (?,?,?,?)',
      [uuidv4(), req.user.id, 'MARKS_APPROVED', 'marks']);

    res.json({ success: true, message: 'Marks approved and locked' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getMissingMarks = async (req, res) => {
  try {
    const { class_id, subject_id, academic_year_id, term_id, period } = req.query;
    const [missing] = await pool.query(
      `SELECT s.id, s.first_name, s.last_name, s.student_id_code
       FROM students s
       WHERE s.current_class_id = ? AND s.status = 'active'
       AND s.id NOT IN (
         SELECT student_id FROM marks WHERE class_id = ? AND subject_id = ? AND academic_year_id = ? AND term_id = ?
         ${period ? 'AND period = ?' : ''}
       )`,
      period ? [class_id, class_id, subject_id, academic_year_id, term_id, period]
              : [class_id, class_id, subject_id, academic_year_id, term_id]
    );
    res.json({ success: true, data: missing, count: missing.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getStudentsForMarksEntry = async (req, res) => {
  try {
    const { class_id, subject_id, academic_year_id, term_id, period } = req.query;

    // For teachers, verify access to this class
    if (req.user.role === 'TEACHER') {
      const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
      if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
      const [assignment] = await pool.query(
        'SELECT id FROM teacher_assignments WHERE teacher_id = ? AND class_id = ? AND subject_id = ? AND academic_year_id = ?',
        [teacher[0].id, class_id, subject_id, academic_year_id]
      );
      if (!assignment.length) return res.status(403).json({ success: false, message: 'Access denied to this class or subject' });
    }

    const [students] = await pool.query(
      `SELECT s.id, s.first_name, s.last_name, s.student_id_code, c.name as class_name,
         m.id as mark_id, m.cat_score, m.exam_score, m.total_score, m.grade, m.status as mark_status
        FROM students s
        LEFT JOIN marks m ON m.student_id = s.id AND m.subject_id = ? AND m.academic_year_id = ?
          AND m.term_id = ? ${period ? 'AND m.period = ?' : ''}
        LEFT JOIN classes c ON s.current_class_id = c.id
        WHERE s.current_class_id = ? AND s.status = 'active'
        ORDER BY s.last_name, s.first_name`,
      period
        ? [subject_id, academic_year_id, term_id, period, class_id, class_id]
        : [subject_id, academic_year_id, term_id, class_id]
    );
    res.json({ success: true, data: students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getMarksForClass, enterMarks, submitMarks, approveMarks, getMissingMarks, getStudentsForMarksEntry };
