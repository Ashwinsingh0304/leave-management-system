const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leaveController');
const { authenticate, authorize } = require('../middleware/auth');
const { leaveApplicationRules, approvalRules } = require('../middleware/validation');

/**
 * @swagger
 * /leaves/types:
 *   get:
 *     summary: Get all leave types
 *     tags: [Leaves]
 *     responses:
 *       200:
 *         description: Leave types list
 */
router.get('/types', authenticate, leaveController.getLeaveTypes);

/**
 * @swagger
 * /leaves/apply:
 *   post:
 *     summary: Apply for leave (Employee)
 *     tags: [Leaves]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LeaveApplication'
 *     responses:
 *       201:
 *         description: Leave applied
 *       400:
 *         description: Insufficient balance or validation error
 */
router.post('/apply', authenticate, authorize('employee', 'manager', 'hr'), leaveApplicationRules, leaveController.applyLeave);

/**
 * @swagger
 * /leaves/my:
 *   get:
 *     summary: Get my leave applications
 *     tags: [Leaves]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: My leaves with pagination
 */
router.get('/my', authenticate, leaveController.getMyLeaves);

/**
 * @swagger
 * /leaves:
 *   get:
 *     summary: Get all leaves (Manager sees team, HR/Admin sees all)
 *     tags: [Leaves]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Leaves list
 */
router.get('/', authenticate, authorize('admin', 'hr', 'manager'), leaveController.getAllLeaves);

/**
 * @swagger
 * /leaves/{id}:
 *   get:
 *     summary: Get leave details with approval history
 *     tags: [Leaves]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Leave details
 */
router.get('/:id', authenticate, leaveController.getLeaveById);

/**
 * @swagger
 * /leaves/{id}/manager-action:
 *   put:
 *     summary: Manager approve/reject leave
 *     tags: [Leaves]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ApprovalAction'
 *     responses:
 *       200:
 *         description: Action completed
 */
router.put('/:id/manager-action', authenticate, authorize('manager', 'admin'), approvalRules, leaveController.managerAction);

/**
 * @swagger
 * /leaves/{id}/hr-action:
 *   put:
 *     summary: HR final approve/reject leave
 *     tags: [Leaves]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ApprovalAction'
 *     responses:
 *       200:
 *         description: Action completed
 */
router.put('/:id/hr-action', authenticate, authorize('hr', 'admin'), approvalRules, leaveController.hrAction);

/**
 * @swagger
 * /leaves/{id}/cancel:
 *   put:
 *     summary: Cancel a leave application
 *     tags: [Leaves]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Leave cancelled
 */
router.put('/:id/cancel', authenticate, leaveController.cancelLeave);

/**
 * @swagger
 * /leaves/notifications/list:
 *   get:
 *     summary: Get user notifications
 *     tags: [Leaves]
 *     responses:
 *       200:
 *         description: Notifications list
 */
router.get('/notifications/list', authenticate, leaveController.getNotifications);

/**
 * @swagger
 * /leaves/notifications/{id}/read:
 *   put:
 *     summary: Mark notification as read
 *     tags: [Leaves]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Marked as read
 */
router.put('/notifications/:id/read', authenticate, leaveController.markNotificationRead);

module.exports = router;
