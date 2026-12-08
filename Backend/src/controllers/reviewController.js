const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/bookingService');
const { serializeReview } = require('../utils/serializers');

const getPublicFeaturedReviews = asyncHandler(async (req, res) => {
  const limit = Math.min(10, Math.max(1, Number(req.query.limit) || 4));
  const docs = await Review.find().sort({ rating: -1, createdAt: -1 }).limit(limit).lean();
  res.status(200).json({ reviews: docs.map(serializeReview) });
});

const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await bookingService.getMyReviews(req.user);
  res.status(200).json({ reviews });
});

const replyToReview = asyncHandler(async (req, res) => {
  const review = await bookingService.replyToReview(
    req.user,
    req.params.id,
    req.body.reply
  );
  res.status(200).json({ review });
});

module.exports = {
  getPublicFeaturedReviews,
  getMyReviews,
  replyToReview,
};
