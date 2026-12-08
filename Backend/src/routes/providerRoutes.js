const express = require('express');
const { body } = require('express-validator');
const providerController = require('../controllers/providerController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validateRequest = require('../middleware/validate');
const { uploadVerificationDocs } = require('../middleware/upload');

const router = express.Router();

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_RE = /^\d{2}:\d{2}$/;

// Authenticated Provider Studio routes (must be mounted BEFORE /:id)
router.get('/me', authenticate, authorize('provider'), providerController.getMyProviderProfile);
router.get('/me/earnings', authenticate, authorize('provider'), providerController.getMyEarnings);
router.get('/me/verification', authenticate, authorize('provider'), providerController.getMyVerificationStatus);
router.post(
  '/me/verification-documents',
  authenticate,
  authorize('provider'),
  uploadVerificationDocs.array('documents', 5),
  providerController.uploadVerificationDocuments
);

router.patch(
  '/me/profile',
  authenticate,
  authorize('provider'),
  [
    body('fullName')
      .optional()
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage('Display name must be at least 3 characters.'),
    body('headline')
      .optional()
      .trim()
      .isLength({ max: 140 })
      .withMessage('Headline cannot exceed 140 characters.'),
    body('bio')
      .optional()
      .trim()
      .isLength({ max: 1200 })
      .withMessage('Bio cannot exceed 1200 characters.'),
    body('city')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('City cannot be empty.'),
    body('experienceYears')
      .optional()
      .isInt({ min: 0, max: 60 })
      .withMessage('Experience years must be between 0 and 60.'),
    validateRequest,
  ],
  providerController.updateMyProviderProfile
);

router.put(
  '/me/services',
  authenticate,
  authorize('provider'),
  [
    body('offerings')
      .isArray()
      .withMessage('Offerings must be an array.'),
    body('offerings.*.serviceId')
      .trim()
      .notEmpty()
      .withMessage('Each offering requires a serviceId.'),
    body('offerings.*.serviceTitle')
      .trim()
      .notEmpty()
      .withMessage('Each offering requires a service title.'),
    body('offerings.*.categoryName')
      .trim()
      .notEmpty()
      .withMessage('Each offering requires a category name.'),
    body('offerings.*.price')
      .isFloat({ min: 300, max: 500000 })
      .withMessage('Each offering price must be at least PKR 300.'),
    validateRequest,
  ],
  providerController.updateMyOfferings
);

router.put(
  '/me/availability',
  authenticate,
  authorize('provider'),
  [
    body('weeklyAvailability')
      .isArray({ min: 1, max: 7 })
      .withMessage('Weekly availability schedule is required.'),
    body('weeklyAvailability.*.day')
      .isIn(DAYS)
      .withMessage('Day must be Mon through Sun.'),
    body('weeklyAvailability.*.enabled')
      .isBoolean()
      .withMessage('Enabled must be true or false.'),
    body('weeklyAvailability.*.startTime')
      .matches(TIME_RE)
      .withMessage('startTime must use HH:mm format.'),
    body('weeklyAvailability.*.endTime')
      .matches(TIME_RE)
      .withMessage('endTime must use HH:mm format.'),
    body('serviceAreas')
      .isArray()
      .withMessage('serviceAreas must be an array.'),
    validateRequest,
  ],
  providerController.updateMyAvailability
);

// Public Provider Directory routes
router.get('/', providerController.getProviders);
router.get('/:id/reviews', providerController.getProviderReviews);
router.get('/:id', providerController.getProviderById);

module.exports = router;
