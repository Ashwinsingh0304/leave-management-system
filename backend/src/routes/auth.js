const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { loginRules, registerRules } = require('../middleware/validation');

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           example:
 *             email: employee@company.com
 *             password: Password@123
 *     responses:
 *       200:
 *         description: Login successful with JWT token
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', loginRules, authController.login);

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register new user (Admin only)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               role: { type: string, enum: [admin, hr, manager, employee] }
 *               department_id: { type: integer }
 *               manager_id: { type: integer }
 *               employee_code: { type: string }
 *               phone: { type: string }
 *     responses:
 *       201:
 *         description: User registered
 */
router.post('/register', authenticate, authorize('admin', 'hr'), registerRules, authController.register);

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: User profile
 */
router.get('/profile', authenticate, authController.getProfile);

/**
 * @swagger
 * /auth/change-password:
 *   put:
 *     summary: Change password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed
 */
router.put('/change-password', authenticate, authController.changePassword);

/**
 * @swagger
 * /auth/users:
 *   get:
 *     summary: Get all users (Admin/HR)
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: role
 *         schema: { type: string }
 *       - in: query
 *         name: department_id
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: List of users
 */
router.get('/users', authenticate, authorize('admin', 'hr', 'manager'), authController.getUsers);

module.exports = router;
