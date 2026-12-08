const AppError = require('../utils/AppError');

function authorize(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          `Access denied. Requires ${allowedRoles.join(' or ')} permissions.`,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}

module.exports = authorize;
