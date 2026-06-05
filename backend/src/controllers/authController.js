const authService = require('../services/authService');

class AuthController {
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const data = await authService.login(email, password);
      res.json({ success: true, message: 'Login successful', data });
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    try {
      const user = await authService.register(req.body);
      res.status(201).json({ success: true, message: 'User registered successfully', data: user });
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req, res, next) {
    try {
      const user = await authService.getProfile(req.user.id);
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user.id, currentPassword, newPassword);
      res.json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
      next(error);
    }
  }

  async getUsers(req, res, next) {
    try {
      const { pool } = require('../config/database');
      const { role, department_id } = req.query;
      let query = `
        SELECT u.id, u.name, u.email, u.role, u.employee_code, u.phone, u.is_active,
               u.join_date, d.department_name, m.name AS manager_name
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users m ON u.manager_id = m.id
        WHERE u.is_active = TRUE
      `;
      const params = [];
      let paramCount = 1;

      if (role) {
        query += ` AND u.role = $${paramCount++}`;
        params.push(role);
      }
      if (department_id) {
        query += ` AND u.department_id = $${paramCount++}`;
        params.push(department_id);
      }
      query += ' ORDER BY u.name';

      const result = await pool.query(query, params);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
