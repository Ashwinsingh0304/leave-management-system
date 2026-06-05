const { validationResult, body, param } = require('express-validator');

// Handle validation errors
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Validation rules
const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
];

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage('Password must contain uppercase, lowercase, number and special character'),
  body('role').isIn(['admin', 'hr', 'manager', 'employee']).withMessage('Invalid role'),
  handleValidation,
];

const leaveApplicationRules = [
  body('leave_type_id').isInt({ min: 1 }).withMessage('Valid leave type required'),
  body('from_date').isDate().withMessage('Valid from date required'),
  body('to_date').isDate().withMessage('Valid to date required')
    .custom((value, { req }) => {
      if (new Date(value) < new Date(req.body.from_date)) {
        throw new Error('To date must be after from date');
      }
      return true;
    }),
  body('reason').trim().notEmpty().isLength({ min: 10 }).withMessage('Reason must be at least 10 characters'),
  handleValidation,
];

const approvalRules = [
  body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
  body('remarks').optional().trim().isLength({ max: 500 }),
  handleValidation,
];

module.exports = { loginRules, registerRules, leaveApplicationRules, approvalRules };
