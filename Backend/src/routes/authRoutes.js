const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { createRateLimiter } = require('../middleware/rateLimiter');
const { isValidPakistaniPhone, isValidCNIC } = require('../utils/formatters');

const router = express.Router();

const authSensitiveLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

const strongPasswordRule = (fieldName = 'password') =>
  body(fieldName)
    .isString()
    .withMessage('Password is required.')
    .isLength({ min: 8 })
    .withMessage('Use at least 8 characters.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage('Include uppercase, lowercase, and at least one number.');

router.post(
  '/register',
  authSensitiveLimiter,
  [
    body('fullName')
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage('Enter your full name (at least 3 characters).'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Enter a valid email address.')
      .normalizeEmail(),
    body('phone')
      .trim()
      .custom((value) => {
        if (!isValidPakistaniPhone(value)) {
          throw new Error('Use a valid Pakistani mobile e.g. 0300-1234567 or +92 300 1234567.');
        }
        return true;
      }),
    strongPasswordRule('password'),
    body('role')
      .isIn(['customer', 'provider', 'admin'])
      .withMessage('Role must be customer or provider.'),
    body('city')
      .trim()
      .notEmpty()
      .withMessage('City is required.'),
    body('area')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('Area name is too long.'),
    body('primaryCategory')
      .if(body('role').equals('provider'))
      .trim()
      .notEmpty()
      .withMessage('Primary service category is required for providers.'),
    body('experienceYears')
      .if(body('role').equals('provider'))
      .isInt({ min: 0, max: 60 })
      .withMessage('Enter valid years of experience (0-60).'),
    body('cnic')
      .if(body('role').equals('provider'))
      .trim()
      .custom((value) => {
        if (!isValidCNIC(value)) {
          throw new Error('Use 13-digit CNIC format: XXXXX-XXXXXXX-X.');
        }
        return true;
      }),
    validateRequest,
  ],
  authController.register
);

router.post(
  '/login',
  authSensitiveLimiter,
  [
    body().custom((_value, { req }) => {
      const identifier = req.body.identifier || req.body.email;
      if (!identifier || !String(identifier).trim()) {
        throw new Error('Enter your registered email or phone number.');
      }
      return true;
    }),
    body('password')
      .isString()
      .notEmpty()
      .withMessage('Enter your password.'),
    validateRequest,
  ],
  authController.login
);

router.get('/me', authenticate, authController.getCurrentUser);

router.post('/logout', authenticate, authController.logout);

router.post(
  '/forgot-password',
  authSensitiveLimiter,
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Enter a valid email address.')
      .normalizeEmail(),
    validateRequest,
  ],
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authSensitiveLimiter,
  [
    body('token')
      .trim()
      .notEmpty()
      .withMessage('Reset token is required.'),
    strongPasswordRule('password'),
    validateRequest,
  ],
  authController.resetPassword
);

module.exports = router;
