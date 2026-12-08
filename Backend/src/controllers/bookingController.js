const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/bookingService');

const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking(req.user, req.body);
  res.status(201).json({ booking });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.getCustomerBookings(req.user._id, req.query);
  res.status(200).json(result);
});

const getProviderBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.getProviderBookings(req.user._id, req.query);
  res.status(200).json(result);
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingById(req.user, req.params.id);
  res.status(200).json({ booking });
});

const trackByReference = asyncHandler(async (req, res) => {
  const booking = await bookingService.trackBookingByReference(req.params.referenceCode);
  res.status(200).json({ booking });
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.updateBookingStatus(
    req.user,
    req.params.id,
    req.body.status,
    req.body.note
  );
  res.status(200).json({ booking });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(
    req.user,
    req.params.id,
    req.body?.reason
  );
  res.status(200).json({ booking });
});

const submitReview = asyncHandler(async (req, res) => {
  const review = await bookingService.submitReview(req.user, req.params.id, req.body);
  res.status(201).json({ review });
});

module.exports = {
  createBooking,
  getMyBookings,
  getProviderBookings,
  getBookingById,
  trackByReference,
  updateBookingStatus,
  cancelBooking,
  submitReview,
};
