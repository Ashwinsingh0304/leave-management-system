const analyticsService = require('../services/analyticsService');
const { pool } = require('../config/database');

class AnalyticsController {
  async getDashboard(req, res, next) {
    try {
      const stats = await analyticsService.getDashboardStats(req.user.role, req.user.id);
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }

  async getLeaveBalance(req, res, next) {
    try {
      const empId = req.params.employeeId || req.user.id;
      const data = await analyticsService.getLeaveBalance(empId);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getDepartmentReport(req, res, next) {
    try {
      const data = await analyticsService.getDepartmentReport();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getEmployeeReport(req, res, next) {
    try {
      const data = await analyticsService.getEmployeeLeaveReport(req.query);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getMonthlyTrend(req, res, next) {
    try {
      const data = await analyticsService.getMonthlyTrend(req.query.year);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getTopAbsentees(req, res, next) {
    try {
      const data = await analyticsService.getTopAbsentees(req.query.limit);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getLeaveBalanceReport(req, res, next) {
    try {
      const data = await analyticsService.getLeaveBalanceReport();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getDepartments(req, res, next) {
    try {
      const result = await pool.query(`
        SELECT d.*, COUNT(u.id) AS employee_count
        FROM departments d
        LEFT JOIN users u ON u.department_id = d.id AND u.is_active = TRUE
        GROUP BY d.id ORDER BY d.department_name
      `);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AnalyticsController();
