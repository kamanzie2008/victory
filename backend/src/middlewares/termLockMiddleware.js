const { pool } = require('../config/db');

const termLockMiddleware = async (req, res, next) => {
  try {
    const termId = req.body.term_id || req.query.term_id;
    const academicYearId = req.body.academic_year_id || req.query.academic_year_id;

    if (!termId || !academicYearId) {
      return res.status(400).json({ success: false, message: 'Term ID and Academic Year ID are required' });
    }

    const [terms] = await pool.query(
      `SELECT t.*, ay.status as year_status FROM terms t
       JOIN academic_years ay ON t.academic_year_id = ay.id
       WHERE t.id = ? AND t.academic_year_id = ?`,
      [termId, academicYearId]
    );

    if (!terms.length) {
      return res.status(404).json({ success: false, message: 'Term not found' });
    }

    const term = terms[0];

    if (term.year_status === 'closed' || term.year_status === 'archived') {
      return res.status(403).json({
        success: false,
        message: 'Academic year is closed or archived. Marks entry disabled.',
        code: 'YEAR_CLOSED',
      });
    }

    if (term.status === 'closed') {
      return res.status(403).json({
        success: false,
        message: 'Term Closed. Marks Entry Disabled. Contact DOS.',
        code: 'TERM_CLOSED',
      });
    }

    if (term.status === 'future') {
      return res.status(403).json({
        success: false,
        message: 'Term Not Yet Open. Marks Entry Disabled.',
        code: 'TERM_FUTURE',
      });
    }

    req.term = term;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = termLockMiddleware;
