const express = require('express');
const { body } = require('express-validator');
const publicController = require('../controllers/publicController');
const validateRequest = require('../middleware/validate');
const { createRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many contact submissions. Please try again later.',
});

router.get('/health', publicController.getHealth);

router.post(
  '/contact',
  contactLimiter,
  [
    body('name').trim().notEmpty().withMessage('Please enter your name.'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address.').normalizeEmail(),
    body('city').trim().notEmpty().withMessage('City is required.'),
    body('topic').trim().notEmpty().withMessage('Topic is required.'),
    body('message')
      .trim()
      .isLength({ min: 12, max: 2000 })
      .withMessage('Please add at least 12 characters.'),
    validateRequest,
  ],
  publicController.submitContactInquiry
);

module.exports = router;
