const { pool } = require('../config/database');

class AnalyticsService {
  // Dashboard stats
  async getDashboardStats(role, userId) {
    const stats = {};

    // Total users (admin/hr)
    if (['admin', 'hr'].includes(role)) {
      const empCount = await pool.query(
        `SELECT COUNT(*) as total,
                COUNT(*) FILTER (WHERE role = 'employee') AS employees,
                COUNT(*) FILTER (WHERE role = 'manager') AS managers
         FROM users WHERE is_active = TRUE`
      );
      stats.users = empCount.rows[0];

      const deptCount = await pool.query(`SELECT COUNT(*) as total FROM departments`);
      stats.departments = deptCount.rows[0].total;
    }

    // Leave stats
    let leaveQuery;
    if (role === 'employee') {
      leaveQuery = await pool.query(
        `SELECT 
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE status = 'pending') AS pending,
           COUNT(*) FILTER (WHERE status = 'approved') AS approved,
           COUNT(*) FILTER (WHERE status IN ('rejected', 'hr_rejected', 'manager_rejected')) AS rejected,
           COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled
         FROM leave_applications WHERE employee_id = $1`,
        [userId]
      );
    } else if (role === 'manager') {
      leaveQuery = await pool.query(
        `SELECT 
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE la.status = 'pending') AS pending,
           COUNT(*) FILTER (WHERE la.status = 'manager_approved') AS manager_approved,
           COUNT(*) FILTER (WHERE la.status = 'approved') AS approved,
           COUNT(*) FILTER (WHERE la.status IN ('manager_rejected')) AS rejected
         FROM leave_applications la
         JOIN users u ON la.employee_id = u.id
         WHERE u.manager_id = $1`,
        [userId]
      );
    } else {
      leaveQuery = await pool.query(
        `SELECT 
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE status = 'pending') AS pending,
           COUNT(*) FILTER (WHERE status = 'manager_approved') AS awaiting_hr,
           COUNT(*) FILTER (WHERE status = 'approved') AS approved,
           COUNT(*) FILTER (WHERE status IN ('rejected', 'hr_rejected', 'manager_rejected')) AS rejected
         FROM leave_applications`
      );
    }

    stats.leaves = leaveQuery.rows[0];
    return stats;
  }

  // Leave balance for an employee
  async getLeaveBalance(employeeId) {
    const year = new Date().getFullYear();
    const result = await pool.query(
      `SELECT lb.*, lt.leave_name, lt.total_days AS type_total
       FROM leave_balance lb
       JOIN leave_types lt ON lb.leave_type_id = lt.id
       WHERE lb.employee_id = $1 AND lb.year = $2
       ORDER BY lt.leave_name`,
      [employeeId, year]
    );
    return result.rows;
  }

  // Department-wise leave report
  async getDepartmentReport() {
    const result = await pool.query(`
      SELECT 
        d.department_name,
        COUNT(DISTINCT u.id) AS employee_count,
        COUNT(la.id) AS total_leaves,
        COUNT(la.id) FILTER (WHERE la.status = 'approved') AS approved_leaves,
        SUM(la.total_days) FILTER (WHERE la.status = 'approved') AS total_days_taken,
        ROUND(AVG(la.total_days) FILTER (WHERE la.status = 'approved'), 2) AS avg_days_per_leave
      FROM departments d
      LEFT JOIN users u ON u.department_id = d.id AND u.role = 'employee'
      LEFT JOIN leave_applications la ON la.employee_id = u.id
      GROUP BY d.id, d.department_name
      ORDER BY total_leaves DESC
    `);
    return result.rows;
  }

  // Employee-wise leave summary
  async getEmployeeLeaveReport(filters = {}) {
    const { departmentId, year = new Date().getFullYear() } = filters;
    let where = `WHERE la.status = 'approved'`;
    const params = [year];

    if (departmentId) {
      where += ` AND u.department_id = $2`;
      params.push(departmentId);
    }

    const result = await pool.query(`
      SELECT 
        u.name, u.employee_code, d.department_name,
        lt.leave_name,
        COUNT(la.id) AS times_taken,
        SUM(la.total_days) AS total_days,
        -- Window function: rank by most absent
        RANK() OVER (PARTITION BY lt.id ORDER BY SUM(la.total_days) DESC) AS absence_rank
      FROM users u
      JOIN leave_applications la ON la.employee_id = u.id
      JOIN leave_types lt ON la.leave_type_id = lt.id
      LEFT JOIN departments d ON u.department_id = d.id
      ${where}
        AND EXTRACT(YEAR FROM la.from_date) = $1
      GROUP BY u.id, u.name, u.employee_code, d.department_name, lt.id, lt.leave_name
      ORDER BY total_days DESC
    `, params);
    return result.rows;
  }

  // Monthly leave trend
  async getMonthlyTrend(year = new Date().getFullYear()) {
    const result = await pool.query(`
      SELECT 
        TO_CHAR(from_date, 'Mon') AS month,
        EXTRACT(MONTH FROM from_date) AS month_num,
        COUNT(*) AS total_applications,
        COUNT(*) FILTER (WHERE status = 'approved') AS approved,
        COUNT(*) FILTER (WHERE status IN ('rejected', 'hr_rejected', 'manager_rejected')) AS rejected,
        SUM(total_days) FILTER (WHERE status = 'approved') AS total_days_approved
      FROM leave_applications
      WHERE EXTRACT(YEAR FROM from_date) = $1
      GROUP BY TO_CHAR(from_date, 'Mon'), EXTRACT(MONTH FROM from_date)
      ORDER BY month_num
    `, [year]);
    return result.rows;
  }

  // Top absentees (window function example)
  async getTopAbsentees(limit = 10) {
    const result = await pool.query(`
      WITH ranked_employees AS (
        SELECT 
          u.id,
          u.name,
          u.employee_code,
          d.department_name,
          SUM(la.total_days) AS total_days_absent,
          COUNT(la.id) AS leave_count,
          ROW_NUMBER() OVER (ORDER BY SUM(la.total_days) DESC) AS rank
        FROM users u
        JOIN leave_applications la ON la.employee_id = u.id AND la.status = 'approved'
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE EXTRACT(YEAR FROM la.from_date) = EXTRACT(YEAR FROM CURRENT_DATE)
        GROUP BY u.id, u.name, u.employee_code, d.department_name
      )
      SELECT * FROM ranked_employees
      WHERE rank <= $1
    `, [limit]);
    return result.rows;
  }

  // Leave balance summary (HR report)
  async getLeaveBalanceReport() {
    const year = new Date().getFullYear();
    const result = await pool.query(`
      SELECT 
        u.name, u.employee_code, d.department_name,
        lt.leave_name,
        lb.total_days,
        lb.used_days,
        lb.available_days,
        ROUND((lb.used_days::NUMERIC / NULLIF(lb.total_days, 0)) * 100, 1) AS utilization_percent
      FROM leave_balance lb
      JOIN users u ON lb.employee_id = u.id
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.is_active = TRUE AND lb.year = $1 AND u.role = 'employee'
      ORDER BY u.name, lt.leave_name
    `, [year]);
    return result.rows;
  }

  // Above-average absence query
  async getAboveAverageAbsence() {
    const result = await pool.query(`
      SELECT u.name, u.employee_code, d.department_name, 
             SUM(la.total_days) AS total_absent_days
      FROM users u
      JOIN leave_applications la ON la.employee_id = u.id AND la.status = 'approved'
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE EXTRACT(YEAR FROM la.from_date) = EXTRACT(YEAR FROM CURRENT_DATE)
      GROUP BY u.id, u.name, u.employee_code, d.department_name
      HAVING SUM(la.total_days) > (
        SELECT AVG(emp_days)
        FROM (
          SELECT SUM(la2.total_days) AS emp_days
          FROM leave_applications la2
          WHERE la2.status = 'approved'
            AND EXTRACT(YEAR FROM la2.from_date) = EXTRACT(YEAR FROM CURRENT_DATE)
          GROUP BY la2.employee_id
        ) sub
      )
      ORDER BY total_absent_days DESC
    `);
    return result.rows;
  }
}

module.exports = new AnalyticsService();
