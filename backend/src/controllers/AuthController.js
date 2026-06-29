const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');
const { generateToken } = require('../config/jwt');

const register = async (req, res) => {
  try {
    const { username, email, password, role, first_name, last_name, phone } = req.body;

    if (!username || !email || !password || !first_name || !last_name) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided' });
    }

    // Only SUPER_ADMIN can be registered openly; DOS/TEACHER created by admin
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing.length) {
      return res.status(409).json({ success: false, message: 'Email or username already exists' });
    }

    // Check if this is first user (becomes SUPER_ADMIN)
    const [count] = await pool.query('SELECT COUNT(*) as total FROM users');
    const assignedRole = count[0].total === 0 ? 'SUPER_ADMIN' : (role || 'TEACHER');

    const hashed = await bcrypt.hash(password, 10);
    const id = uuidv4();

    await pool.query(
      'INSERT INTO users (id, username, email, password, role, first_name, last_name, phone) VALUES (?,?,?,?,?,?,?,?)',
      [id, username, email, hashed, assignedRole, first_name, last_name, phone || null]
    );

    const token = generateToken({ id, role: assignedRole });

    await pool.query(
      'INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), id, 'USER_REGISTERED', 'users', id]
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { id, username, email, role: assignedRole, first_name, last_name },
      token,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const [users] = await pool.query(
      'SELECT * FROM users WHERE (username = ? OR email = ?) AND status = "active"',
      [username, username]
    );

    if (!users.length) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const user = users[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Get teacher profile if role is TEACHER
    let teacherData = null;
    if (user.role === 'TEACHER') {
      const [teachers] = await pool.query(
        'SELECT * FROM teachers WHERE user_id = ?', [user.id]
      );
      teacherData = teachers[0] || null;
    }

    const token = generateToken({ id: user.id, role: user.role });

    await pool.query(
      'INSERT INTO audit_logs (id, user_id, action, entity_type) VALUES (?,?,?,?)',
      [uuidv4(), user.id, 'USER_LOGIN', 'users']
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: user.id, username: user.username, email: user.email,
        role: user.role, first_name: user.first_name, last_name: user.last_name,
        phone: user.phone, teacher: teacherData,
      },
      token,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, email, role, first_name, last_name, phone, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    let teacherData = null;
    if (req.user.role === 'TEACHER') {
      const [teachers] = await pool.query(
        `SELECT t.*, d.name as department_name FROM teachers t
         LEFT JOIN departments d ON t.department_id = d.id WHERE t.user_id = ?`,
        [req.user.id]
      );
      teacherData = teachers[0] || null;
    }
    res.json({ success: true, data: { ...users[0], teacher: teacherData } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    const [users] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    const match = await bcrypt.compare(current_password, users[0].password);
    if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { register, login, getProfile, changePassword };
