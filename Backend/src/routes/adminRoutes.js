const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/overview', adminController.getOverview);
router.get('/analytics', adminController.getAnalytics);

router.get('/customers', adminController.getCustomers);
router.patch(
  '/customers/:id/status',
  [
    body('status').isIn(['active', 'suspended']).withMessage('Status must be active or suspended.'),
    validateRequest,
  ],
  adminController.updateCustomerStatus
);

router.get('/providers', adminController.getProviders);
router.patch(
  '/providers/:id/verification',
  [
    body('decision')
      .isIn(['verified', 'rejected', 'unverified'])
      .withMessage('Decision must be verified, rejected, or unverified.'),
    body('notes').optional().trim().isLength({ max: 500 }),
    validateRequest,
  ],
  adminController.updateProviderVerification
);

router.get('/verifications', adminController.getVerificationQueue);
router.patch(
  '/verifications/:id',
  [
    body('decision')
      .isIn(['verified', 'rejected'])
      .withMessage('Decision must be verified or rejected.'),
    body('notes').optional().trim().isLength({ max: 500 }),
    validateRequest,
  ],
  adminController.reviewVerificationRequest
);
router.get('/verifications/:id/documents/:filename', adminController.getVerificationDocument);

router.get('/bookings', adminController.getAllBookings);
router.get('/transactions', adminController.getAllTransactions);

router.post(
  '/categories',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Category name is required.'),
    body('tagline').optional().trim().isLength({ max: 200 }),
    body('startingPrice')
      .isFloat({ min: 300 })
      .withMessage('Starting price must be at least PKR 300.'),
    body('accentColor')
      .optional()
      .isIn(['emerald', 'royal', 'gold'])
      .withMessage('Invalid accent color.'),
    validateRequest,
  ],
  adminController.createCategory
);

router.post(
  '/services',
  [
    body('categoryId').trim().notEmpty().withMessage('Category ID is required.'),
    body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Service title is required.'),
    body('shortDescription').trim().isLength({ min: 5, max: 300 }).withMessage('Short description is required.'),
    body('basePrice').isFloat({ min: 300 }).withMessage('Base price must be at least PKR 300.'),
    validateRequest,
  ],
  adminController.createService
);

router.patch('/services/:id', adminController.updateService);

router.get('/settings', adminController.getSettings);
router.put(
  '/settings',
  [
    body('customerPlatformFeePercent')
      .optional()
      .isFloat({ min: 0, max: 25 })
      .withMessage('Customer platform fee must be between 0% and 25%.'),
    body('providerCommissionPercent')
      .optional()
      .isFloat({ min: 0, max: 30 })
      .withMessage('Provider commission must be between 0% and 30%.'),
    body('freeCancelCutoffHours')
      .optional()
      .isInt({ min: 0, max: 48 })
      .withMessage('Cancel window must be between 0 and 48 hours.'),
    body('supportEmail')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Provide a valid support email.'),
    validateRequest,
  ],
  adminController.updateSettings
);

router.get('/inquiries', adminController.getContactInquiries);

module.exports = router;
