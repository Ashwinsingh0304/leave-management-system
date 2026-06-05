const leaveService = require('../services/leaveService');
const { pool } = require('../config/database');

class LeaveController {
  async applyLeave(req, res, next) {
    try {
      const leave = await leaveService.applyLeave(req.user.id, req.body);
      res.status(201).json({ success: true, message: 'Leave applied successfully', data: leave });
    } catch (error) {
      next(error);
    }
  }

  async getMyLeaves(req, res, next) {
    try {
      const { status, page, limit } = req.query;
      const data = await leaveService.getLeaves({
        employeeId: req.user.id,
        status,
        page,
        limit,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getAllLeaves(req, res, next) {
    try {
      const { status, page, limit, employee_id } = req.query;
      const filters = { status, page, limit, role: req.user.role };

      if (req.user.role === 'manager') {
        filters.managerId = req.user.id;
      } else if (employee_id) {
        filters.employeeId = employee_id;
      }

      const data = await leaveService.getLeaves(filters);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getLeaveById(req, res, next) {
    try {
      const result = await pool.query(
        `SELECT la.*, 
                u.name AS employee_name, u.employee_code,
                lt.leave_name,
                d.department_name,
                m.name AS manager_name,
                hr.name AS hr_name
         FROM leave_applications la
         JOIN users u ON la.employee_id = u.id
         JOIN leave_types lt ON la.leave_type_id = lt.id
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN users m ON la.manager_id = m.id
         LEFT JOIN users hr ON la.hr_id = hr.id
         WHERE la.id = $1`,
        [req.params.id]
      );
      if (!result.rows.length) {
        return res.status(404).json({ success: false, message: 'Leave not found' });
      }
      const history = await leaveService.getApprovalHistory(req.params.id);
      res.json({ success: true, data: { ...result.rows[0], history } });
    } catch (error) {
      next(error);
    }
  }

  async managerAction(req, res, next) {
    try {
      const { action, remarks } = req.body;
      const data = await leaveService.managerAction(req.params.id, req.user.id, action, remarks);
      res.json({ success: true, message: `Leave ${action}d successfully`, data });
    } catch (error) {
      next(error);
    }
  }

  async hrAction(req, res, next) {
    try {
      const { action, remarks } = req.body;
      const data = await leaveService.hrAction(req.params.id, req.user.id, action, remarks);
      res.json({ success: true, message: `Leave ${action}d by HR`, data });
    } catch (error) {
      next(error);
    }
  }

  async cancelLeave(req, res, next) {
    try {
      await leaveService.cancelLeave(req.params.id, req.user.id);
      res.json({ success: true, message: 'Leave cancelled successfully' });
    } catch (error) {
      next(error);
    }
  }

  async getLeaveTypes(req, res, next) {
    try {
      const result = await pool.query(`SELECT * FROM leave_types WHERE is_active = TRUE ORDER BY leave_name`);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      next(error);
    }
  }

  async getNotifications(req, res, next) {
    try {
      const result = await pool.query(
        `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
        [req.user.id]
      );
      res.json({ success: true, data: result.rows });
    } catch (error) {
      next(error);
    }
  }

  async markNotificationRead(req, res, next) {
    try {
      await pool.query(
        `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND id = $2`,
        [req.user.id, req.params.id]
      );
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LeaveController();
