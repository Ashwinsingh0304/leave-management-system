const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

class AuthService {
  async login(email, password) {
    const result = await pool.query(
      `SELECT u.*, d.department_name 
       FROM users u 
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.email = $1 AND u.is_active = TRUE`,
      [email]
    );

    if (!result.rows.length) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    delete user.password;
    return { user, token };
  }

  async register(userData) {
    const { name, email, password, role, department_id, manager_id, employee_code, phone } = userData;

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      throw { statusCode: 409, message: 'Email already registered' };
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role, department_id, manager_id, employee_code, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, email, role, department_id, employee_code, created_at`,
      [name, email, hashedPassword, role, department_id || null, manager_id || null, employee_code || null, phone || null]
    );

    // Assign leave balances
    const leaveTypes = await pool.query('SELECT id, total_days FROM leave_types WHERE is_active = TRUE');
    const currentYear = new Date().getFullYear();

    for (const lt of leaveTypes.rows) {
      await pool.query(
        `INSERT INTO leave_balance (employee_id, leave_type_id, total_days, year)
         VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [result.rows[0].id, lt.id, lt.total_days, currentYear]
      );
    }

    return result.rows[0];
  }

  async getProfile(userId) {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.employee_code, u.phone, u.join_date, u.is_active,
              u.created_at, d.department_name, m.name AS manager_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN users m ON u.manager_id = m.id
       WHERE u.id = $1`,
      [userId]
    );
    return result.rows[0];
  }

  async changePassword(userId, currentPassword, newPassword) {
    const result = await pool.query('SELECT password FROM users WHERE id = $1', [userId]);
    const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password);
    if (!isMatch) throw { statusCode: 400, message: 'Current password is incorrect' };

    const hashed = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2', [hashed, userId]);
  }
}

module.exports = new AuthService();
