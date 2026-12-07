const { body, param, query } = require('express-validator');

const TEXT_MAX = 50;
const NAME_RULE = /^[\p{L}\p{M}' .-]+$/u; // letters (any language), spaces, apostrophes, dots, hyphens

// Builds the rule set for create (all required) or update (all optional).
const employeeBodyRules = (isUpdate) => {
  const start = (field, label) =>
    isUpdate
      ? body(field).optional()
      : body(field).exists({ checkFalsy: true }).withMessage(`${label} is required`).bail();

  return [
    start('first_name', 'First name')
      .isString().withMessage('First name must be text').bail()
      .trim().notEmpty().withMessage('First name cannot be empty').bail()
      .isLength({ max: TEXT_MAX }).withMessage(`First name must be at most ${TEXT_MAX} characters`).bail()
      .matches(NAME_RULE).withMessage('First name contains invalid characters'),
    start('last_name', 'Last name')
      .isString().withMessage('Last name must be text').bail()
      .trim().notEmpty().withMessage('Last name cannot be empty').bail()
      .isLength({ max: TEXT_MAX }).withMessage(`Last name must be at most ${TEXT_MAX} characters`).bail()
      .matches(NAME_RULE).withMessage('Last name contains invalid characters'),
    start('email', 'Email')
      .isString().withMessage('Email must be text').bail()
      .trim().isLength({ max: 254 }).withMessage('Email is too long').bail()
      .isEmail().withMessage('Email format is invalid')
      .toLowerCase(),
    start('position', 'Position')
      .isString().withMessage('Position must be text').bail()
      .trim().notEmpty().withMessage('Position cannot be empty').bail()
      .isLength({ max: TEXT_MAX }).withMessage(`Position must be at most ${TEXT_MAX} characters`),
    start('department', 'Department')
      .isString().withMessage('Department must be text').bail()
      .trim().notEmpty().withMessage('Department cannot be empty').bail()
      .isLength({ max: TEXT_MAX }).withMessage(`Department must be at most ${TEXT_MAX} characters`),
    start('salary', 'Salary')
      .isFloat({ gt: 0, max: 100000000 }).withMessage('Salary must be a positive number')
      .toFloat(),
    start('date_of_joining', 'Date of joining')
      .isISO8601({ strict: true }).withMessage('Date of joining must be a valid date (YYYY-MM-DD)').bail()
      .custom((value) => {
        const d = new Date(value);
        const min = new Date('1950-01-01');
        const max = new Date();
        max.setFullYear(max.getFullYear() + 1);
        if (d < min || d > max) throw new Error('Date of joining is out of the allowed range');
        return true;
      })
      .toDate(),
    // Clients must never choose the owner. Reject the attempt instead of silently ignoring it.
    body('user').not().exists().withMessage('The owner of an employee cannot be set by the client'),
    body('_id').not().exists().withMessage('Employee ID cannot be set by the client'),
    body('remove_picture').optional().isIn(['true', 'false', true, false]).withMessage('remove_picture must be true or false'),
  ];
};

const eidParamRule = [param('eid').isMongoId().withMessage('Invalid employee ID')];
const eidQueryRule = [
  query('eid')
    .exists({ checkFalsy: true }).withMessage('Employee ID (eid) query parameter is required').bail()
    .isMongoId().withMessage('Invalid employee ID'),
];

const searchRules = [
  query('department').optional().isString().trim().isLength({ max: TEXT_MAX })
    .withMessage(`Department search must be at most ${TEXT_MAX} characters`),
  query('position').optional().isString().trim().isLength({ max: TEXT_MAX })
    .withMessage(`Position search must be at most ${TEXT_MAX} characters`),
  query().custom((q) => {
    const dep = typeof q.department === 'string' ? q.department.trim() : '';
    const pos = typeof q.position === 'string' ? q.position.trim() : '';
    if (!dep && !pos) throw new Error('Provide a department, a position, or both to search');
    return true;
  }),
];

module.exports = {
  createEmployeeRules: employeeBodyRules(false),
  updateEmployeeRules: employeeBodyRules(true),
  eidParamRule,
  eidQueryRule,
  searchRules,
};
