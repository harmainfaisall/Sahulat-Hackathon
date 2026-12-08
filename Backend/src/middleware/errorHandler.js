const AppError = require('../utils/AppError');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  next(
    new AppError(
      404,
      `Endpoint not found: ${req.method} ${req.originalUrl}`,
      'NOT_FOUND'
    )
  );
}

function formatMongooseValidationError(err) {
  const fieldErrors = {};
  for (const [field, detail] of Object.entries(err.errors || {})) {
    fieldErrors[field] = detail.message || 'Invalid value';
  }
  const firstMessage =
    Object.values(fieldErrors)[0] || 'Request data failed schema validation.';
  return new AppError(400, firstMessage, 'VALIDATION_ERROR', fieldErrors);
}

function formatDuplicateKeyError(err) {
  const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
  const field = duplicateFields[0] || 'record';
  const fieldLabels = {
    email: 'An account with this email address already exists.',
    phone: 'An account with this phone number already exists.',
    referenceCode: 'A booking with this reference code already exists.',
    idempotencyKey: 'Duplicate idempotent request detected.',
    bookingId: 'A review already exists for this booking.',
    slug: 'A category with this name already exists.',
    cnicHash: 'A provider account with this CNIC is already registered.',
  };

  const message =
    fieldLabels[field] || `Duplicate value provided for ${field}.`;

  return new AppError(409, message, 'DUPLICATE_KEY', {
    [field]: message,
  });
}

function errorHandler(err, req, res, _next) {
  let normalized = err;

  if (err && err.name === 'ValidationError') {
    normalized = formatMongooseValidationError(err);
  } else if (err && err.name === 'CastError') {
    normalized = new AppError(
      400,
      `Invalid identifier provided for ${err.path || 'resource'}.`,
      'INVALID_ID'
    );
  } else if (err && err.code === 11000) {
    normalized = formatDuplicateKeyError(err);
  } else if (err && err.name === 'JsonWebTokenError') {
    normalized = new AppError(401, 'Invalid authentication token.', 'UNAUTHORIZED');
  } else if (err && err.name === 'TokenExpiredError') {
    normalized = new AppError(
      401,
      'Your session has expired. Please sign in again.',
      'TOKEN_EXPIRED'
    );
  } else if (err && err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB limit.'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'Too many files uploaded at once.'
          : err.message || 'File upload failed.';
    normalized = new AppError(400, msg, 'FILE_UPLOAD_ERROR');
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    normalized = new AppError(400, 'Malformed JSON request body.', 'INVALID_JSON');
  } else if (err && err.message && err.message.startsWith('CORS:')) {
    normalized = new AppError(403, err.message, 'CORS_FORBIDDEN');
  }

  const statusCode = normalized.statusCode || 500;
  const code = normalized.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');
  const isServerFault = statusCode >= 500;

  if (isServerFault && !env.isProduction) {
    console.error(`[Error] ${req.method} ${req.originalUrl}:`, err);
  } else if (isServerFault) {
    console.error(`[Error] ${req.method} ${req.originalUrl}: ${err?.message || 'Unexpected error'}`);
  }

  const payload = {
    message:
      isServerFault && env.isProduction
        ? 'An internal server error occurred. Please try again shortly.'
        : normalized.message || 'An unexpected server error occurred.',
    code,
  };

  if (normalized.errors && Object.keys(normalized.errors).length > 0) {
    payload.errors = normalized.errors;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
