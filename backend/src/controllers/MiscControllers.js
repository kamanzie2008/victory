const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');
const { calculateGrade, calculateRankings, getClassStats } = require('../utils/gradeCalculator');

// ---- CLASS CONTROLLER ----
const getAllClasses = async (req, res) => {
  try {
    const [classes] = await pool.query(
      `SELECT c.*, COUNT(s.id) as student_count
       FROM classes c LEFT JOIN students s ON s.current_class_id = c.id AND s.status = 'active'
       GROUP BY c.id ORDER BY c.name`
    );
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createClass = async (req, res) => {
  try {
    const { name, level, stream, capacity } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Class name required' });
    const id = uuidv4();
    await pool.query('INSERT INTO classes (id, name, level, stream, capacity) VALUES (?,?,?,?,?)',
      [id, name, level, stream, capacity || 40]);
    res.status(201).json({ success: true, message: 'Class created', data: { id } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Class already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateClass = async (req, res) => {
  try {
    const { name, level, stream, capacity, status } = req.body;
    await pool.query('UPDATE classes SET name=?,level=?,stream=?,capacity=?,status=? WHERE id=?',
      [name, level, stream, capacity, status, req.params.id]);
    res.json({ success: true, message: 'Class updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteClass = async (req, res) => {
  try {
    await pool.query('DELETE FROM classes WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ---- SUBJECT CONTROLLER ----
const getAllSubjects = async (req, res) => {
  try {
    const [subjects] = await pool.query(
      `SELECT s.*, d.name as department_name FROM subjects s
       LEFT JOIN departments d ON s.department_id = d.id
       WHERE s.status = 'active' ORDER BY s.name`
    );
    res.json({ success: true, data: subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createSubject = async (req, res) => {
  try {
    const { name, code, department_id, max_cat_score, max_exam_score } = req.body;
    const id = uuidv4();
    await pool.query('INSERT INTO subjects (id, name, code, department_id, max_cat_score, max_exam_score) VALUES (?,?,?,?,?,?)',
      [id, name, code, department_id || null, max_cat_score || 40, max_exam_score || 60]);
    res.status(201).json({ success: true, message: 'Subject created', data: { id } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Subject code already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateSubject = async (req, res) => {
  try {
    const { name, code, department_id, status } = req.body;
    await pool.query('UPDATE subjects SET name=?,code=?,department_id=?,status=? WHERE id=?',
      [name, code, department_id || null, status, req.params.id]);
    res.json({ success: true, message: 'Subject updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ---- DEPARTMENTS ----
const getAllDepartments = async (req, res) => {
  try {
    const [depts] = await pool.query('SELECT * FROM departments ORDER BY name');
    res.json({ success: true, data: depts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;
    const id = uuidv4();
    await pool.query('INSERT INTO departments (id, name, description) VALUES (?,?,?)', [id, name, description]);
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ---- PROMOTION CONTROLLER ----
const promoteStudents = async (req, res) => {
  try {
    const { student_ids, from_class_id, to_class_id, from_year_id, to_year_id, promotion_type, remarks } = req.body;

    // Validate to_year is active or future, not closed/archived
    const [toYear] = await pool.query('SELECT status FROM academic_years WHERE id = ?', [to_year_id]);
    if (toYear.length && (toYear[0].status === 'closed' || toYear[0].status === 'archived')) {
      return res.status(403).json({ success: false, message: 'Cannot promote students to a closed/archived academic year' });
    }

    const results = [];

    for (const sid of student_ids) {
      const pid = uuidv4();
      await pool.query(
        'INSERT INTO promotions (id, student_id, from_class_id, to_class_id, from_year_id, to_year_id, promotion_type, promoted_by, remarks) VALUES (?,?,?,?,?,?,?,?,?)',
        [pid, sid, from_class_id, to_class_id, from_year_id, to_year_id, promotion_type || 'promoted', req.user.id, remarks]
      );
      const newStatus = promotion_type === 'graduated' ? 'graduated' : promotion_type === 'transferred' ? 'transferred' : 'active';
      await pool.query(
        'UPDATE students SET current_class_id = ?, academic_year_id = ?, status = ? WHERE id = ?',
        [to_class_id, to_year_id, newStatus, sid]
      );
      results.push({ student_id: sid, status: 'promoted' });
    }

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type) VALUES (?,?,?,?)',
      [uuidv4(), req.user.id, 'STUDENTS_PROMOTED', 'students']);

    res.json({ success: true, message: `${results.length} students promoted`, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Psychomotor Skills endpoints
const getPsychomotorSkills = async (req, res) => {
  try {
    const { student_id, term_id } = req.query;
    let query = 'SELECT ps.*, s.first_name, s.last_name, s.student_id_code, t.term_name FROM psychomotor_skills ps JOIN students s ON ps.student_id = s.id JOIN terms t ON ps.term_id = t.id WHERE 1=1';
    const params = [];
    if (student_id) { query += ' AND ps.student_id = ?'; params.push(student_id); }
    if (term_id) { query += ' AND ps.term_id = ?'; params.push(term_id); }

    const [skills] = await pool.query(query, params);
    res.json({ success: true, data: skills });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const savePsychomotorSkills = async (req, res) => {
  try {
    const { student_id, term_id, handwriting, verbal_fluency, games, sports, handling_tools, drawing_painting, musical_skills } = req.body;

    // Only TEACHER and DOS/SUPER_ADMIN can save
    if (!['TEACHER', 'DOS', 'SUPER_ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // For teachers, verify they have access to the student's class
    if (req.user.role === 'TEACHER') {
      const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
      if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
      const [student] = await pool.query('SELECT current_class_id FROM students WHERE id = ?', [student_id]);
      if (!student.length) return res.status(404).json({ success: false, message: 'Student not found' });
      const [assignment] = await pool.query(
        'SELECT id FROM teacher_assignments WHERE teacher_id = ? AND class_id = ?',
        [teacher[0].id, student[0].current_class_id]
      );
      if (!assignment.length) {
        return res.status(403).json({ success: false, message: 'Access denied to this student' });
      }
    }

    // Validate scores are 1-5 or null
    const skillValues = { handwriting, verbal_fluency, games, sports, handling_tools, drawing_painting, musical_skills };
    for (const [key, value] of Object.entries(skillValues)) {
      if (value !== undefined && value !== null && (value < 1 || value > 5)) {
        return res.status(400).json({ success: false, message: `${key} must be between 1 and 5` });
      }
    }

    const [existing] = await pool.query('SELECT id FROM psychomotor_skills WHERE student_id = ? AND term_id = ?', [student_id, term_id]);

    if (existing.length) {
      await pool.query(
        'UPDATE psychomotor_skills SET handwriting=?, verbal_fluency=?, games=?, sports=?, handling_tools=?, drawing_painting=?, musical_skills=?, recorded_by = ?, recorded_at = NOW() WHERE id = ?',
        [handwriting || null, verbal_fluency || null, games || null, sports || null, handling_tools || null, drawing_painting || null, musical_skills || null, req.user.id, existing[0].id]
      );
      res.json({ success: true, message: 'Psychomotor skills updated' });
    } else {
      const id = uuidv4();
      await pool.query(
        'INSERT INTO psychomotor_skills (id, student_id, term_id, handwriting, verbal_fluency, games, sports, handling_tools, drawing_painting, musical_skills, recorded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        [id, student_id, term_id, handwriting || null, verbal_fluency || null, games || null, sports || null, handling_tools || null, drawing_painting || null, musical_skills || null, req.user.id]
      );
      res.status(201).json({ success: true, message: 'Psychomotor skills saved' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ---- REPORT CONTROLLER ----
const getReportCard = async (req, res) => {
  try {
    const { student_id, academic_year_id, term_id } = req.params;
    const [student] = await pool.query(
      `SELECT s.*, c.name as class_name, ay.year_name, t.term_name
       FROM students s
       LEFT JOIN classes c ON s.current_class_id = c.id
       LEFT JOIN academic_years ay ON ay.id = ?
       LEFT JOIN terms t ON t.id = ?
       WHERE s.id = ?`,
      [academic_year_id, term_id, student_id]
    );
    if (!student.length) return res.status(404).json({ success: false, message: 'Student not found' });

    const [marks] = await pool.query(
      `SELECT m.*, sub.name as subject_name, sub.code,
         u.first_name as teacher_fname, u.last_name as teacher_lname
       FROM marks m
       JOIN subjects sub ON m.subject_id = sub.id
       JOIN teachers t ON m.teacher_id = t.id
       JOIN users u ON t.user_id = u.id
       WHERE m.student_id = ? AND m.academic_year_id = ? AND m.term_id = ?
       ORDER BY sub.name`,
      [student_id, academic_year_id, term_id]
    );

    // Calculate totals
    let totalCat = 0, totalExam = 0, grandTotal = 0;
    const marksWithGrade = marks.map(m => {
      const total = parseFloat(m.total_score) || 0;
      totalCat += parseFloat(m.cat_score) || 0;
      totalExam += parseFloat(m.exam_score) || 0;
      grandTotal += total;
      return { ...m, ...calculateGrade(total) };
    });

// Get class ranking
    const [classMarks] = await pool.query(
      `SELECT m.student_id, SUM(m.total_score) as total
       FROM marks m
       WHERE m.academic_year_id = ? AND m.term_id = ? AND m.class_id = ?
       GROUP BY m.student_id`,
       [academic_year_id, term_id, student[0].current_class_id]
    );
    const ranked = calculateRankings(classMarks);
    const myRank = ranked.find(r => r.student_id === student_id);

    // Get psychomotor skills (optional - may not exist in DB yet)
    let psychomotor = null;
    try {
      const [psy] = await pool.query(
        'SELECT * FROM psychomotor_skills WHERE student_id = ? AND term_id = ?',
        [student_id, term_id]
      );
      psychomotor = psy[0] || null;
    } catch (e) {
      // Table may not exist, continue without psychomotor
    }

    res.json({
      success: true,
      data: {
        student: student[0],
        marks: marksWithGrade,
        psychomotor: psychomotor,
        totals: { cat: totalCat.toFixed(1), exam: totalExam.toFixed(1), grand: grandTotal.toFixed(1) },
        position: myRank?.position || null,
        total_students: classMarks.length,
        stats: getClassStats(marks),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getClassReport = async (req, res) => {
  try {
    const { class_id, academic_year_id, term_id } = req.query;

    // If teacher role, filter to assigned classes only
    let targetClassIds = [];
    if (req.user.role === 'TEACHER') {
      const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
      if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
      const [assignedClasses] = await pool.query(
        'SELECT DISTINCT class_id FROM teacher_assignments WHERE teacher_id = ?',
        [teacher[0].id]
      );
      targetClassIds = assignedClasses.map(a => a.class_id);
      // If class_id specified, verify teacher has access to it
      if (class_id && !targetClassIds.includes(class_id)) {
        return res.status(403).json({ success: false, message: 'Access denied to this class' });
      }
      targetClassIds = class_id ? [class_id] : targetClassIds;
    } else {
      targetClassIds = class_id ? [class_id] : [];
    }

    // Filter students by class
    let studentsQuery = 'SELECT * FROM students WHERE status = "active"';
    let studentsParams = [];
    if (targetClassIds.length > 0) {
      studentsQuery += ' AND current_class_id IN (?)';
      studentsParams = [targetClassIds];
    }
    studentsQuery += ' ORDER BY last_name';

    const [students] = await pool.query(studentsQuery, studentsParams);
    const reportCards = [];
    for (const s of students) {
      const [marks] = await pool.query(
        'SELECT m.*, sub.name as subject_name FROM marks m JOIN subjects sub ON m.subject_id = sub.id WHERE m.student_id = ? AND m.academic_year_id = ? AND m.term_id = ?',
        [s.id, academic_year_id, term_id]
      );
      let psychomotor = null;
      try {
        const [psy] = await pool.query(
          'SELECT * FROM psychomotor_skills WHERE student_id = ? AND term_id = ?',
          [s.id, term_id]
        );
        psychomotor = psy[0] || null;
      } catch (e) {
        // Table may not exist
      }
      const total = marks.reduce((acc, m) => acc + (parseFloat(m.total_score) || 0), 0);
      reportCards.push({ student: s, marks, psychomotor, total });
    }
    const ranked = calculateRankings(reportCards.map(r => ({ ...r, total: r.total })));
    res.json({ success: true, data: ranked });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getAnalytics = async (req, res) => {
  try {
    const [studentStats] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'graduated' THEN 1 ELSE 0 END) as graduated,
        SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended,
        SUM(CASE WHEN gender = 'Male' THEN 1 ELSE 0 END) as male,
        SUM(CASE WHEN gender = 'Female' THEN 1 ELSE 0 END) as female
      FROM students`);

    const [classStats] = await pool.query(`
      SELECT c.name, COUNT(s.id) as student_count
      FROM classes c LEFT JOIN students s ON s.current_class_id = c.id AND s.status = 'active'
      GROUP BY c.id ORDER BY c.name`);

    const [marksStats] = await pool.query(`
      SELECT
        AVG(total_score) as avg_score,
        MAX(total_score) as highest,
        MIN(total_score) as lowest,
        SUM(CASE WHEN total_score >= 40 THEN 1 ELSE 0 END) as passed,
        COUNT(*) as total_marks
      FROM marks WHERE status = 'approved'`);

    const [subjectPerf] = await pool.query(`
      SELECT sub.name, AVG(m.total_score) as avg_score, COUNT(m.id) as count
      FROM marks m JOIN subjects sub ON m.subject_id = sub.id
      WHERE m.status = 'approved'
      GROUP BY m.subject_id ORDER BY avg_score DESC LIMIT 10`);

    res.json({
      success: true,
      data: {
        students: studentStats[0],
        classes: classStats,
        marks: marksStats[0],
        subjects: subjectPerf,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const [logs] = await pool.query(
      `SELECT al.*, u.first_name, u.last_name, u.role FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC LIMIT 100`
    );
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Teacher report endpoint
const getTeacherReport = async (req, res) => {
  try {
    const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });

    const { class_id, subject_id, academic_year_id, term_id } = req.query;
    let query = `SELECT m.*, s.first_name, s.last_name, s.student_id_code, sub.name as subject_name, sub.max_cat_score, sub.max_exam_score
      FROM marks m
      JOIN students s ON m.student_id = s.id
      JOIN subjects sub ON m.subject_id = sub.id
      WHERE m.teacher_id = ?`;
    const params = [teacher[0].id];

    if (class_id) { query += ' AND m.class_id = ?'; params.push(class_id); }
    if (subject_id) { query += ' AND m.subject_id = ?'; params.push(subject_id); }
    if (academic_year_id) { query += ' AND m.academic_year_id = ?'; params.push(academic_year_id); }
    if (term_id) { query += ' AND m.term_id = ?'; params.push(term_id); }

    query += ' ORDER BY s.last_name, s.first_name';

    const [marks] = await pool.query(query, params);

    // Get assignments for filter options
    const [assignments] = await pool.query(
      `SELECT DISTINCT c.id as class_id, c.name as class_name, s.id as subject_id, s.name as subject_name, s.max_cat_score, s.max_exam_score
       FROM teacher_assignments ta
       JOIN classes c ON ta.class_id = c.id
       JOIN subjects s ON ta.subject_id = s.id
       WHERE ta.teacher_id = ?`,
       [teacher[0].id]
    );

    res.json({ success: true, data: marks, assignments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Teacher report endpoint for viewing all reports in their assigned classes
const printClassReport = async (req, res) => {
  try {
    let targetClassId = null;
    let allowedClassIds = [];

    // For teachers, only allow access to assigned classes
    if (req.user.role === 'TEACHER') {
      const [teacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
      if (!teacher.length) return res.status(404).json({ success: false, message: 'Teacher profile not found' });
      const [assignedClasses] = await pool.query(
        'SELECT DISTINCT class_id FROM teacher_assignments WHERE teacher_id = ?',
        [teacher[0].id]
      );
      allowedClassIds = assignedClasses.map(a => a.class_id);
    }

    const { class_id, academic_year_id, term_id } = req.query;

    // Determine target class
    if (req.user.role === 'TEACHER') {
      targetClassId = class_id || allowedClassIds[0];
      if (targetClassId && !allowedClassIds.includes(targetClassId)) {
        return res.status(403).json({ success: false, message: 'Access denied to this class' });
      }
    } else {
      targetClassId = class_id;
    }

    // If no class available
    if (!targetClassId) {
      return res.json({ success: true, data: [], message: 'No class specified or assigned' });
    }

    const [students] = await pool.query(
      'SELECT * FROM students WHERE status = "active" AND current_class_id = ? ORDER BY last_name',
      [targetClassId]
    );

    const reportCards = [];
    for (const s of students) {
      const [marks] = await pool.query(
        'SELECT m.*, sub.name as subject_name, sub.code, sub.max_cat_score, sub.max_exam_score, ay.year_name, t.term_name FROM marks m JOIN subjects sub ON m.subject_id = sub.id JOIN academic_years ay ON m.academic_year_id = ay.id JOIN terms t ON m.term_id = t.id WHERE m.student_id = ? AND m.academic_year_id = ? AND m.term_id = ?',
        [s.id, academic_year_id, term_id]
      );
      let psychomotor = null;
      try {
        const [psy] = await pool.query(
          'SELECT * FROM psychomotor_skills WHERE student_id = ? AND term_id = ?',
          [s.id, term_id]
        );
        psychomotor = psy[0] || null;
      } catch (e) {
        // Table may not exist
      }
      const total = marks.reduce((acc, m) => acc + (parseFloat(m.total_score) || 0), 0);
      const cats = marks.reduce((acc, m) => acc + (parseFloat(m.cat_score) || 0), 0);
      const exams = marks.reduce((acc, m) => acc + (parseFloat(m.exam_score) || 0), 0);
      reportCards.push({
        student: s,
        marks,
        psychomotor: psychomotor,
        total,
        total_cat: cats,
        total_exam: exams
      });
    }
    const ranked = calculateRankings(reportCards.map(r => ({ ...r, total: r.total })));
    res.json({ success: true, data: ranked });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllClasses, createClass, updateClass, deleteClass,
  getAllSubjects, createSubject, updateSubject,
  getAllDepartments, createDepartment,
  promoteStudents, getReportCard, getClassReport, getAnalytics, getAuditLogs, getTeacherReport, printClassReport,
  getPsychomotorSkills, savePsychomotorSkills,
};
