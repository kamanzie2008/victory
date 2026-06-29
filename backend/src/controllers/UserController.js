const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');

const getAllUsers = async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, email, role, status, first_name, last_name, phone, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createUser = async (req, res) => {
  try {
    const { username, email, password, role, first_name, last_name, phone } = req.body;
    const requestingRole = req.user.role;

    // DOS can only create TEACHER role
    if (requestingRole === 'DOS' && role !== 'TEACHER') {
      return res.status(403).json({ success: false, message: 'DOS can only create Teacher accounts' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing.length) return res.status(409).json({ success: false, message: 'Email or username already exists' });

    const hashed = await bcrypt.hash(password || 'School@123', 10);
    const id = uuidv4();
    await pool.query(
      'INSERT INTO users (id, username, email, password, role, first_name, last_name, phone) VALUES (?,?,?,?,?,?,?,?)',
      [id, username, email, hashed, role, first_name, last_name, phone]
    );

    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'USER_CREATED', 'users', id]);

    res.status(201).json({ success: true, message: 'User created', data: { id, username, email, role, first_name, last_name } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, phone, role, status } = req.body;
    await pool.query(
      'UPDATE users SET first_name=?, last_name=?, phone=?, role=?, status=? WHERE id=?',
      [first_name, last_name, phone, role, status, id]
    );
    await pool.query('INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?,?,?,?,?)',
      [uuidv4(), req.user.id, 'USER_UPDATED', 'users', id]);
    res.json({ success: true, message: 'User updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot delete yourself' });
    await pool.query('UPDATE users SET status = "suspended" WHERE id = ?', [id]);
    res.json({ success: true, message: 'User suspended' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllUsers, createUser, updateUser, deleteUser };
