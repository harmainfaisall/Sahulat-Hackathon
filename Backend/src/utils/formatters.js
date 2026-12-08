const crypto = require('crypto');

function normalizePakistaniPhone(phone) {
  if (typeof phone !== 'string') return '';
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const match = cleaned.match(/^(?:\+92|92|0)?(3\d{9})$/);
  if (!match) return '';
  return `+92${match[1]}`;
}

function isValidPakistaniPhone(phone) {
  return normalizePakistaniPhone(phone).length > 0;
}

function isValidCNIC(cnic) {
  if (typeof cnic !== 'string') return false;
  return /^\d{5}-\d{7}-\d{1}$/.test(cnic.trim());
}

function maskCNIC(cnic) {
  const trimmed = String(cnic || '').trim();
  const match = trimmed.match(/^(\d{5})-(\d{7})-(\d{1})$/);
  if (!match) return '*****-*******-*';
  return `${match[1]}-****${match[2].slice(4)}-${match[3]}`;
}

function hashSensitiveValue(value) {
  return crypto.createHash('sha256').update(String(value).trim()).digest('hex');
}

function generateBookingReference() {
  const year = new Date().getUTCFullYear();
  const randomDigits = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `SHL-${year}-${randomDigits}${suffix}`;
}

function generateTransactionReference() {
  const num = crypto.randomInt(10000, 99999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TXN-SHL-${num}${suffix}`;
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

module.exports = {
  normalizePakistaniPhone,
  isValidPakistaniPhone,
  isValidCNIC,
  maskCNIC,
  hashSensitiveValue,
  generateBookingReference,
  generateTransactionReference,
  slugify,
};
