const asyncHandler = require('../utils/asyncHandler');
const walletService = require('../services/walletService');

const getWalletSummary = asyncHandler(async (req, res) => {
  const wallet = await walletService.getWalletSummary(req.user._id);
  res.status(200).json({ wallet });
});

const getTransactions = asyncHandler(async (req, res) => {
  const result = await walletService.getWalletTransactions(req.user._id, req.query);
  res.status(200).json(result);
});

const topUpWallet = asyncHandler(async (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  const result = await walletService.topUpWallet(req.user._id, req.body, idempotencyKey);
  res.status(result.replayed ? 200 : 201).json({
    wallet: result.wallet,
    transaction: result.transaction,
  });
});

module.exports = {
  getWalletSummary,
  getTransactions,
  topUpWallet,
};
