const express = require('express');
const { body } = require('express-validator');
const walletController = require('../controllers/walletController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/', walletController.getWalletSummary);
router.get('/transactions', walletController.getTransactions);

router.post(
  '/topup',
  [
    body('amount')
      .isFloat({ min: 500, max: 250000 })
      .withMessage('Top-up amount must be between PKR 500 and PKR 250,000.'),
    body('channel')
      .isIn(['JazzCash', 'Easypaisa', 'Bank Transfer', 'Card'])
      .withMessage('Invalid top-up funding channel.'),
    validateRequest,
  ],
  walletController.topUpWallet
);

module.exports = router;
