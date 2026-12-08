const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const fieldErrors = {};
  for (const err of result.array({ onlyFirstError: true })) {
    const key = err.path || err.param || 'field';
    if (!fieldErrors[key]) {
      fieldErrors[key] = err.msg;
    }
  }

  const firstMessage =
    Object.values(fieldErrors)[0] || 'Request validation failed.';

  return next(new AppError(400, firstMessage, 'VALIDATION_ERROR', fieldErrors));
}

module.exports = validateRequest;
