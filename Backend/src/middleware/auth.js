const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { hashSensitiveValue } = require('../utils/formatters');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  if (req.cookies && typeof req.cookies.sahulat_token === 'string' && req.cookies.sahulat_token.trim()) {
    return req.cookies.sahulat_token.trim();
  }
  return null;
}

const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError(401, 'Your session has expired. Please sign in again.', 'TOKEN_EXPIRED');
    }
    throw new AppError(401, 'Invalid authentication token.', 'UNAUTHORIZED');
  }

  const tokenHash = hashSensitiveValue(token);
  const blacklisted = await TokenBlacklist.exists({ tokenHash });
  if (blacklisted) {
    throw new AppError(401, 'Session has been logged out. Please sign in again.', 'TOKEN_REVOKED');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError(401, 'Account associated with this session no longer exists.', 'UNAUTHORIZED');
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      'Your account has been suspended. Please contact Sahulat support.',
      'ACCOUNT_SUSPENDED'
    );
  }

  if (typeof decoded.tokenVersion === 'number' && decoded.tokenVersion !== user.tokenVersion) {
    throw new AppError(
      401,
      'Session invalidated due to security update. Please sign in again.',
      'SESSION_REVOKED'
    );
  }

  req.user = user;
  req.auth = {
    token,
    tokenHash,
    exp: decoded.exp,
  };

  next();
});

const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  return authenticate(req, res, next);
});

module.exports = {
  authenticate,
  optionalAuthenticate,
  extractToken,
};
