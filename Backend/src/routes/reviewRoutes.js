const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.get('/featured', reviewController.getPublicFeaturedReviews);
router.get('/me', authenticate, reviewController.getMyReviews);

router.patch(
  '/:id/reply',
  authenticate,
  authorize('provider'),
  [
    body('reply')
      .trim()
      .isLength({ min: 2, max: 600 })
      .withMessage('Reply message must be between 2 and 600 characters.'),
    validateRequest,
  ],
  reviewController.replyToReview
);

module.exports = router;
