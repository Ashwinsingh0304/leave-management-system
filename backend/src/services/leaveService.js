const { pool, withTransaction } = require('../config/database');

class LeaveService {
  // Calculate business days between two dates
  calculateDays(fromDate, toDate) {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    let days = 0;
    const current = new Date(start);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) days++;
      current.setDate(current.getDate() + 1);
    }
    return days;
  }

  // Apply for leave
  async applyLeave(employeeId, leaveData) {
    const { leave_type_id, from_date, to_date, reason } = leaveData;
    const totalDays = this.calculateDays(from_date, to_date);
    const currentYear = new Date(from_date).getFullYear();

    return await withTransaction(async (client) => {
      // Check leave balance
      const balanceResult = await client.query(
        `SELECT * FROM leave_balance WHERE employee_id = $1 AND leave_type_id = $2 AND year = $3`,
        [employeeId, leave_type_id, currentYear]
      );

      if (!balanceResult.rows.length) {
        throw { statusCode: 400, message: 'No leave balance found for this leave type' };
      }

      const balance = balanceResult.rows[0];
      if (balance.available_days < totalDays) {
        throw {
          statusCode: 400,
          message: `Insufficient leave balance. Available: ${balance.available_days} days, Requested: ${totalDays} days`,
        };
      }

      // Check for overlapping leaves
      const overlap = await client.query(
        `SELECT id FROM leave_applications 
         WHERE employee_id = $1 AND status NOT IN ('rejected', 'hr_rejected', 'cancelled')
         AND (from_date, to_date) OVERLAPS ($2::DATE, $3::DATE)`,
        [employeeId, from_date, to_date]
      );

      if (overlap.rows.length) {
        throw { statusCode: 409, message: 'You already have a leave application for this period' };
      }

      // Get manager
      const userResult = await client.query('SELECT manager_id FROM users WHERE id = $1', [employeeId]);
      const managerId = userResult.rows[0]?.manager_id;

      // Insert application
      const appResult = await client.query(
        `INSERT INTO leave_applications 
         (employee_id, leave_type_id, from_date, to_date, total_days, reason, status, manager_id)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7)
         RETURNING *`,
        [employeeId, leave_type_id, from_date, to_date, totalDays, reason, managerId]
      );

      // Insert audit log
      await client.query(
        `INSERT INTO approval_history (leave_id, approved_by, role, action, remarks)
         VALUES ($1, $2, 'employee', 'submitted', 'Leave application submitted')`,
        [appResult.rows[0].id, employeeId]
      );

      // Notify manager
      if (managerId) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, related_leave_id)
           VALUES ($1, 'New Leave Request', 'An employee has submitted a leave request for your approval', 'leave_request', $2)`,
          [managerId, appResult.rows[0].id]
        );
      }

      return appResult.rows[0];
    });
  }

  // Manager approves/rejects
  async managerAction(leaveId, managerId, action, remarks) {
    return await withTransaction(async (client) => {
      const leaveResult = await client.query(
        `SELECT la.*, u.manager_id FROM leave_applications la
         JOIN users u ON la.employee_id = u.id
         WHERE la.id = $1`,
        [leaveId]
      );

      if (!leaveResult.rows.length) {
        throw { statusCode: 404, message: 'Leave application not found' };
      }

      const leave = leaveResult.rows[0];

      if (leave.status !== 'pending') {
        throw { statusCode: 400, message: `Cannot act on leave with status: ${leave.status}` };
      }

      if (leave.manager_id !== managerId) {
        throw { statusCode: 403, message: 'You are not the assigned manager for this employee' };
      }

      const newStatus = action === 'approve' ? 'manager_approved' : 'manager_rejected';
      const historyAction = action === 'approve' ? 'manager_approved' : 'manager_rejected';

      await client.query(
        `UPDATE leave_applications SET status = $1, updated_at = NOW() WHERE id = $2`,
        [newStatus, leaveId]
      );

      await client.query(
        `INSERT INTO approval_history (leave_id, approved_by, role, action, remarks)
         VALUES ($1, $2, 'manager', $3, $4)`,
        [leaveId, managerId, historyAction, remarks || null]
      );

      // Notify HR if approved by manager
      if (action === 'approve') {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, related_leave_id)
           SELECT id, 'Leave Awaiting HR Approval', 
                  'A leave request has been approved by manager and requires HR review', 
                  'leave_request', $1
           FROM users WHERE role IN ('hr', 'admin')`,
          [leaveId]
        );
      }

      // Notify employee
      await client.query(
        `INSERT INTO notifications (user_id, title, message, type, related_leave_id)
         VALUES ($1, $2, $3, 'leave_update', $4)`,
        [
          leave.employee_id,
          action === 'approve' ? 'Leave Approved by Manager' : 'Leave Rejected by Manager',
          action === 'approve'
            ? 'Your leave has been approved by your manager and forwarded to HR'
            : `Your leave was rejected by manager. Remarks: ${remarks || 'N/A'}`,
          leaveId,
        ]
      );

      return { success: true, status: newStatus };
    });
  }

  // HR final approval/rejection
  async hrAction(leaveId, hrId, action, remarks) {
    return await withTransaction(async (client) => {
      const leaveResult = await client.query(
        `SELECT * FROM leave_applications WHERE id = $1`,
        [leaveId]
      );

      if (!leaveResult.rows.length) throw { statusCode: 404, message: 'Leave not found' };
      const leave = leaveResult.rows[0];

      if (leave.status !== 'manager_approved') {
        throw { statusCode: 400, message: 'Leave must be manager-approved before HR action' };
      }

      const newStatus = action === 'approve' ? 'approved' : 'hr_rejected';
      const historyAction = action === 'approve' ? 'approved' : 'hr_rejected';

      await client.query(
        `UPDATE leave_applications SET status = $1, hr_id = $2, updated_at = NOW() WHERE id = $3`,
        [newStatus, hrId, leaveId]
      );

      await client.query(
        `INSERT INTO approval_history (leave_id, approved_by, role, action, remarks)
         VALUES ($1, $2, 'hr', $3, $4)`,
        [leaveId, hrId, historyAction, remarks || null]
      );

      // If approved, deduct leave balance
      if (action === 'approve') {
        const year = new Date(leave.from_date).getFullYear();
        await client.query(
          `UPDATE leave_balance 
           SET used_days = used_days + $1, updated_at = NOW()
           WHERE employee_id = $2 AND leave_type_id = $3 AND year = $4`,
          [leave.total_days, leave.employee_id, leave.leave_type_id, year]
        );
      }

      // Notify employee
      await client.query(
        `INSERT INTO notifications (user_id, title, message, type, related_leave_id)
         VALUES ($1, $2, $3, 'leave_update', $4)`,
        [
          leave.employee_id,
          action === 'approve' ? '✅ Leave Approved' : '❌ Leave Rejected by HR',
          action === 'approve'
            ? `Your leave from ${leave.from_date.toDateString()} to ${leave.to_date.toDateString()} has been approved`
            : `Your leave was rejected by HR. Remarks: ${remarks || 'N/A'}`,
          leaveId,
        ]
      );

      return { success: true, status: newStatus };
    });
  }

  // Get leaves with filters
  async getLeaves(filters = {}) {
    const { employeeId, managerId, status, page = 1, limit = 10, role } = filters;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramCount = 1;

    if (employeeId) {
      conditions.push(`la.employee_id = $${paramCount++}`);
      params.push(employeeId);
    }
    if (managerId && role === 'manager') {
      conditions.push(`u.manager_id = $${paramCount++}`);
      params.push(managerId);
    }
    if (status) {
      conditions.push(`la.status = $${paramCount++}`);
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT la.*, 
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
      ${where}
      ORDER BY la.created_at DESC
      LIMIT $${paramCount++} OFFSET $${paramCount++}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);

    const countQuery = `
      SELECT COUNT(*) FROM leave_applications la
      JOIN users u ON la.employee_id = u.id
      ${where}
    `;
    const countResult = await pool.query(countQuery, params.slice(0, -2));

    return {
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult.rows[0].count / limit),
      },
    };
  }

  // Cancel leave
  async cancelLeave(leaveId, employeeId) {
    return await withTransaction(async (client) => {
      const result = await client.query(
        `SELECT * FROM leave_applications WHERE id = $1 AND employee_id = $2`,
        [leaveId, employeeId]
      );
      if (!result.rows.length) throw { statusCode: 404, message: 'Leave not found' };

      const leave = result.rows[0];
      if (!['pending', 'manager_approved'].includes(leave.status)) {
        throw { statusCode: 400, message: 'Cannot cancel this leave' };
      }

      await client.query(
        `UPDATE leave_applications SET status = 'cancelled', updated_at = NOW() WHERE id = $1`,
        [leaveId]
      );

      await client.query(
        `INSERT INTO approval_history (leave_id, approved_by, role, action, remarks)
         VALUES ($1, $2, 'employee', 'cancelled', 'Leave cancelled by employee')`,
        [leaveId, employeeId]
      );

      return { success: true };
    });
  }

  // Get approval history for a leave
  async getApprovalHistory(leaveId) {
    const result = await pool.query(
      `SELECT ah.*, u.name AS actor_name, u.role AS actor_role
       FROM approval_history ah
       JOIN users u ON ah.approved_by = u.id
       WHERE ah.leave_id = $1
       ORDER BY ah.created_at ASC`,
      [leaveId]
    );
    return result.rows;
  }
}

module.exports = new LeaveService();
