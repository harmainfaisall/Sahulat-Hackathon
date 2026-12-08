const asyncHandler = require('../utils/asyncHandler');
const walletService = require('../services/walletService');

const payWithWallet = asyncHandler(async (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  const result = await walletService.payBookingWithWallet(
    req.user._id,
    req.body,
    idempotencyKey
  );
  res.status(200).json({
    booking: result.booking,
    transaction: result.transaction,
    newBalance: result.newBalance,
  });
});

const getPaymentStatus = asyncHandler(async (req, res) => {
  const result = await walletService.getPaymentStatus(
    req.user._id,
    req.user.role,
    req.params.bookingId
  );
  res.status(200).json(result);
});

module.exports = {
  payWithWallet,
  getPaymentStatus,
};
