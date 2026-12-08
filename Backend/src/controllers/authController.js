const crypto = require('crypto');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { serializeUser } = require('../utils/serializers');
const { normalizePakistaniPhone, hashSensitiveValue } = require('../utils/formatters');
const { signAccessToken, registerUserAccount } = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUserAccount(req.body);

  res.status(201).json({
    token,
    user: serializeUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const rawIdentifier = String(req.body.identifier || req.body.email || '').trim();
  const password = String(req.body.password || '');

  let query;
  if (rawIdentifier.includes('@')) {
    query = { email: rawIdentifier.toLowerCase() };
  } else {
    const normalizedPhone = normalizePakistaniPhone(rawIdentifier);
    if (!normalizedPhone) {
      throw new AppError(401, 'Invalid email/phone or password.', 'INVALID_CREDENTIALS');
    }
    query = { phone: normalizedPhone };
  }

  const user = await User.findOne(query).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Invalid email/phone or password.', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email/phone or password.', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      'Your account has been suspended. Please contact Sahulat support.',
      'ACCOUNT_SUSPENDED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signAccessToken(user);

  res.status(200).json({
    token,
    user: serializeUser(user),
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: serializeUser(req.user),
  });
});

const logout = asyncHandler(async (req, res) => {
  if (req.auth && req.auth.tokenHash) {
    const expiresAt =
      typeof req.auth.exp === 'number'
        ? new Date(req.auth.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await TokenBlacklist.updateOne(
      { tokenHash: req.auth.tokenHash },
      {
        $setOnInsert: {
          tokenHash: req.auth.tokenHash,
          userId: req.user._id,
          expiresAt,
        },
      },
      { upsert: true }
    );
  }

  res.status(200).json({
    message: 'Signed out successfully.',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (user && user.isActive) {
    const rawResetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = hashSensitiveValue(rawResetToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
  }

  res.status(200).json({
    message: 'If an account matches that email, a reset link has been sent.',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const rawToken = String(req.body.token || '').trim();
  const newPassword = String(req.body.password || '');
  const tokenHash = hashSensitiveValue(rawToken);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new AppError(
      400,
      'Password reset token is invalid or has expired.',
      'INVALID_RESET_TOKEN'
    );
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.status(200).json({
    message: 'Your password has been updated successfully.',
  });
});

module.exports = {
  register,
  login,
  getCurrentUser,
  logout,
  forgotPassword,
  resetPassword,
};
