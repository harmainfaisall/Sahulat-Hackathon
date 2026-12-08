const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.post(
  '/wallet-pay',
  authorize('customer'),
  [
    body('bookingId').trim().notEmpty().withMessage('Booking ID is required.'),
    body('amount')
      .optional()
      .isFloat({ min: 1 })
      .withMessage('Payment amount must be positive.'),
    validateRequest,
  ],
  paymentController.payWithWallet
);

router.get('/:bookingId/status', paymentController.getPaymentStatus);

module.exports = router;
