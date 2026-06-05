const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middleware/auth');

/**
 * @swagger
 * /analytics/dashboard:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Dashboard stats
 */
router.get('/dashboard', authenticate, analyticsController.getDashboard);

/**
 * @swagger
 * /analytics/leave-balance:
 *   get:
 *     summary: Get current user leave balance
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Leave balance
 */
router.get('/leave-balance', authenticate, analyticsController.getLeaveBalance);

/**
 * @swagger
 * /analytics/leave-balance/{employeeId}:
 *   get:
 *     summary: Get leave balance for specific employee (HR/Admin)
 *     tags: [Analytics]
 *     parameters:
 *       - in: path
 *         name: employeeId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Employee leave balance
 */
router.get('/leave-balance/:employeeId', authenticate, authorize('admin', 'hr', 'manager'), analyticsController.getLeaveBalance);

/**
 * @swagger
 * /analytics/department-report:
 *   get:
 *     summary: Department-wise leave report (HR/Admin)
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Department report
 */
router.get('/department-report', authenticate, authorize('admin', 'hr'), analyticsController.getDepartmentReport);

/**
 * @swagger
 * /analytics/employee-report:
 *   get:
 *     summary: Employee-wise leave report (HR/Admin)
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: year
 *         schema: { type: integer }
 *       - in: query
 *         name: departmentId
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Employee report
 */
router.get('/employee-report', authenticate, authorize('admin', 'hr'), analyticsController.getEmployeeReport);

/**
 * @swagger
 * /analytics/monthly-trend:
 *   get:
 *     summary: Monthly leave trend
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: year
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Monthly trend data
 */
router.get('/monthly-trend', authenticate, authorize('admin', 'hr', 'manager'), analyticsController.getMonthlyTrend);

/**
 * @swagger
 * /analytics/top-absentees:
 *   get:
 *     summary: Top absent employees (HR/Admin)
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Top absentees
 */
router.get('/top-absentees', authenticate, authorize('admin', 'hr'), analyticsController.getTopAbsentees);

/**
 * @swagger
 * /analytics/balance-report:
 *   get:
 *     summary: Full leave balance report (HR/Admin)
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Balance report
 */
router.get('/balance-report', authenticate, authorize('admin', 'hr'), analyticsController.getLeaveBalanceReport);

/**
 * @swagger
 * /analytics/departments:
 *   get:
 *     summary: Get all departments
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Departments list
 */
router.get('/departments', authenticate, analyticsController.getDepartments);

module.exports = router;
