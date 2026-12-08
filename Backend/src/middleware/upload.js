const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const VERIFICATION_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/verifications');

fs.mkdirSync(VERIFICATION_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'application/pdf': '.pdf',
};

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, VERIFICATION_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    const userPrefix = req.user?._id ? String(req.user._id).slice(-8) : 'anon';
    const uniqueName = `ver_${userPrefix}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, uniqueName);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeOk = Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TO_EXT, file.mimetype);
  const extOk = ALLOWED_EXTENSIONS.has(ext);

  if (!mimeOk || !extOk) {
    return cb(
      new AppError(
        400,
        'Only JPG, PNG, and PDF files are permitted for verification documents.',
        'INVALID_FILE_TYPE'
      )
    );
  }

  return cb(null, true);
}

const uploadVerificationDocs = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5,
  },
});

module.exports = {
  uploadVerificationDocs,
  VERIFICATION_UPLOAD_DIR,
};
