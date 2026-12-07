const { body } = require('express-validator');

// Password rule shared with the frontend: 8-64 chars, at least one letter and one number.
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const signupRules = [
  body('username')
    .exists({ checkFalsy: true }).withMessage('Username is required').bail()
    .isString().withMessage('Username must be text').bail()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters').bail()
    .matches(/^[A-Za-z0-9_]+$/).withMessage('Username may contain only letters, numbers and underscores')
    .toLowerCase(),
  body('email')
    .exists({ checkFalsy: true }).withMessage('Email is required').bail()
    .isString().withMessage('Email must be text').bail()
    .trim()
    .isLength({ max: 254 }).withMessage('Email is too long').bail()
    .isEmail().withMessage('Email format is invalid')
    .toLowerCase(),
  body('password')
    .exists({ checkFalsy: true }).withMessage('Password is required').bail()
    .isString().withMessage('Password must be text').bail()
    .matches(PASSWORD_RULE)
    .withMessage('Password must be 8-64 characters and include at least one letter and one number'),
];

// Login accepts { username, password } OR { email, password }.
const loginRules = [
  body('username').optional({ values: 'falsy' }).isString().trim().isLength({ max: 254 }).withMessage('Username is too long'),
  body('email').optional({ values: 'falsy' }).isString().trim().isLength({ max: 254 }).withMessage('Email is too long'),
  body().custom((value) => {
    if (!value || (!value.username && !value.email)) {
      throw new Error('Username or email is required');
    }
    return true;
  }).withMessage('Username or email is required'),
  body('password')
    .exists({ checkFalsy: true }).withMessage('Password is required').bail()
    .isString().withMessage('Password must be text')
    .isLength({ max: 128 }).withMessage('Password is too long'),
];

module.exports = { signupRules, loginRules, PASSWORD_RULE };
