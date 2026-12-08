const express = require('express');
const { body } = require('express-validator');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validateRequest = require('../middleware/validate');
const { isValidPakistaniPhone } = require('../utils/formatters');

const router = express.Router();

// Public live order tracker (redacts private customer details)
router.get('/track/:referenceCode', bookingController.trackByReference);

// Customer & Provider protected booking routes
router.get('/me', authenticate, authorize('customer'), bookingController.getMyBookings);
router.get('/provider', authenticate, authorize('provider'), bookingController.getProviderBookings);

router.post(
  '/',
  authenticate,
  authorize('customer'),
  [
    body('serviceId').trim().notEmpty().withMessage('Service package is required.'),
    body('providerId').trim().notEmpty().withMessage('Service provider is required.'),
    body('scheduledDate')
      .trim()
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Scheduled date must use YYYY-MM-DD format.'),
    body('timeSlot').trim().notEmpty().withMessage('Arrival time slot is required.'),
    body('city').trim().notEmpty().withMessage('City is required.'),
    body('area').trim().notEmpty().withMessage('Neighborhood or sector is required.'),
    body('addressLine')
      .trim()
      .isLength({ min: 6, max: 300 })
      .withMessage('Enter full house/flat & street address.'),
    body('contactPhone')
      .optional({ values: 'falsy' })
      .trim()
      .custom((value) => {
        if (!isValidPakistaniPhone(value)) {
          throw new Error('Enter a valid Pakistani phone e.g. 0300-1234567.');
        }
        return true;
      }),
    body('paymentMethod')
      .isIn(['wallet', 'cash_on_completion'])
      .withMessage('Payment method must be wallet or cash_on_completion.'),
    validateRequest,
  ],
  bookingController.createBooking
);

router.get('/:id', authenticate, bookingController.getBookingById);

router.patch(
  '/:id/status',
  authenticate,
  authorize('provider', 'admin'),
  [
    body('status')
      .isIn(['Accepted', 'Rejected', 'In Progress', 'Completed'])
      .withMessage('Invalid booking status update.'),
    body('note').optional().trim().isLength({ max: 400 }),
    validateRequest,
  ],
  bookingController.updateBookingStatus
);

router.post(
  '/:id/cancel',
  authenticate,
  authorize('customer', 'admin'),
  [body('reason').optional().trim().isLength({ max: 400 }), validateRequest],
  bookingController.cancelBooking
);

router.post(
  '/:id/review',
  authenticate,
  authorize('customer'),
  [
    body('rating')
      .isFloat({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5.'),
    body('comment')
      .trim()
      .isLength({ min: 3, max: 1000 })
      .withMessage('Please share at least 3 characters in your review.'),
    validateRequest,
  ],
  bookingController.submitReview
);

module.exports = router;
