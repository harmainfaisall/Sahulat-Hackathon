const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { isValidPakistaniPhone } = require('../utils/formatters');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);

router.patch(
  '/profile',
  [
    body('fullName')
      .optional()
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage('Full name must be at least 3 characters.'),
    body('phone')
      .optional()
      .trim()
      .custom((value) => {
        if (!isValidPakistaniPhone(value)) {
          throw new Error('Use a valid Pakistani mobile number.');
        }
        return true;
      }),
    body('city')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('City cannot be empty.'),
    body('area')
      .optional()
      .trim()
      .isLength({ max: 80 })
      .withMessage('Area cannot exceed 80 characters.'),
    body('avatarUrl')
      .optional({ values: 'falsy' })
      .trim()
      .isURL({ require_protocol: true })
      .withMessage('Avatar URL must be a valid URL.'),
    validateRequest,
  ],
  userController.updateProfile
);

router.patch(
  '/password',
  [
    body('currentPassword')
      .isString()
      .notEmpty()
      .withMessage('Current password is required.'),
    body('newPassword')
      .isString()
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters.')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      .withMessage('New password must include uppercase, lowercase, and at least one number.'),
    validateRequest,
  ],
  userController.changePassword
);

module.exports = router;
