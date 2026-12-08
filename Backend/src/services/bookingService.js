const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const PlatformSetting = require('../models/PlatformSetting');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const { runInTransaction } = require('../utils/dbSession');
const {
  generateBookingReference,
  normalizePakistaniPhone,
} = require('../utils/formatters');
const { parsePagination, buildPaginatedResponse } = require('../utils/pagination');
const { serializeBooking, serializeReview } = require('../utils/serializers');
const {
  releaseEscrowOnBookingCompletion,
  refundWalletOnBookingTermination,
} = require('./walletService');
const {
  notifyUser,
  emitBookingSocketEvent,
} = require('./notificationService');

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ALLOWED_PROVIDER_TRANSITIONS = {
  Pending: ['Accepted', 'Rejected'],
  Accepted: ['In Progress'],
  'In Progress': ['Completed'],
};

async function createUniqueReferenceCode() {
  for (let i = 0; i < 6; i++) {
    const candidate = generateBookingReference();
    const exists = await Booking.exists({ referenceCode: candidate });
    if (!exists) return candidate;
  }
  return `SHL-${new Date().getUTCFullYear()}-${Date.now().toString().slice(-6)}`;
}

async function createBooking(customerUser, draft) {
  const {
    serviceId,
    providerId,
    scheduledDate,
    timeSlot,
    city,
    area,
    addressLine,
    landmark,
    contactPhone,
    notes,
    paymentMethod,
  } = draft;

  const serviceQuery = mongoose.isValidObjectId(serviceId)
    ? { _id: serviceId, isActive: true }
    : { slug: String(serviceId).toLowerCase(), isActive: true };

  const providerQuery = mongoose.isValidObjectId(providerId)
    ? { $or: [{ _id: providerId }, { userId: providerId }] }
    : { slug: String(providerId).toLowerCase() };

  const [service, provider, settings] = await Promise.all([
    Service.findOne(serviceQuery).lean(),
    ProviderProfile.findOne(providerQuery).lean(),
    PlatformSetting.getSettings(),
  ]);

  if (!service) {
    throw new AppError(404, 'Selected service package not found or unavailable.', 'NOT_FOUND');
  }
  if (!provider) {
    throw new AppError(404, 'Selected service provider not found.', 'NOT_FOUND');
  }

  if (String(provider.userId) === String(customerUser._id)) {
    throw new AppError(400, 'You cannot create a booking for your own provider profile.', 'INVALID_OPERATION');
  }

  // Validate scheduledDate is today or in the future (YYYY-MM-DD)
  const todayStr = new Date().toISOString().slice(0, 10);
  if (scheduledDate < todayStr) {
    throw new AppError(400, 'Scheduled date cannot be in the past.', 'VALIDATION_ERROR', {
      scheduledDate: 'Please select today or an upcoming date.',
    });
  }

  // Check provider weekly availability for the requested day
  const dateObj = new Date(`${scheduledDate}T12:00:00Z`);
  if (Number.isNaN(dateObj.getTime())) {
    throw new AppError(400, 'Invalid scheduled date.', 'VALIDATION_ERROR', {
      scheduledDate: 'Invalid scheduled date.',
    });
  }
  const dayLabel = DAY_LABELS[dateObj.getUTCDay()];
  const daySchedule = (provider.weeklyAvailability || []).find((d) => d.day === dayLabel);
  if (daySchedule && !daySchedule.enabled) {
    throw new AppError(
      400,
      `${provider.fullName} is off duty on ${dayLabel}. Please pick another date.`,
      'PROVIDER_UNAVAILABLE',
      { scheduledDate: `${provider.fullName} is off duty on ${dayLabel}.` }
    );
  }

  // Prevent double booking of the provider for the same date & time slot
  const slotConflict = await Booking.exists({
    providerId: provider._id,
    scheduledDate,
    timeSlot: String(timeSlot).trim(),
    status: { $in: ['Pending', 'Accepted', 'In Progress'] },
  });
  if (slotConflict) {
    throw new AppError(
      409,
      'This time slot is already reserved for the selected provider. Please choose another window.',
      'SLOT_ALREADY_BOOKED',
      { timeSlot: 'Selected slot is no longer available.' }
    );
  }

  // Authoritative server pricing (never trust frontend amounts)
  const matchingOffering = (provider.offerings || []).find(
    (o) => String(o.serviceId) === String(service._id) && o.isActive !== false
  );
  const amount = matchingOffering ? Number(matchingOffering.price) : Number(service.basePrice);
  const customerFeePct = settings.customerPlatformFeePercent ?? 5;
  const providerCommPct = settings.providerCommissionPercent ?? 8;

  const platformFee = Math.round((amount * customerFeePct) / 100);
  const totalAmount = amount + platformFee;
  const providerCommissionAmount = Math.round((amount * providerCommPct) / 100);
  const providerNetAmount = amount - providerCommissionAmount;

  const normalizedPhone = normalizePakistaniPhone(contactPhone || customerUser.phone) || customerUser.phone;
  const referenceCode = await createUniqueReferenceCode();

  const booking = await Booking.create({
    referenceCode,
    serviceId: service._id,
    serviceTitle: service.title,
    categoryName: service.categoryName,
    customerId: customerUser._id,
    customerName: customerUser.fullName,
    customerPhone: normalizedPhone,
    providerId: provider._id,
    providerUserId: provider.userId,
    providerName: provider.fullName,
    providerPhone: undefined,
    providerVerified: provider.verificationStatus === 'verified',
    city: String(city).trim(),
    area: String(area).trim(),
    addressLine: String(addressLine).trim(),
    landmark: landmark ? String(landmark).trim() : undefined,
    scheduledDate,
    timeSlot: String(timeSlot).trim(),
    notes: notes ? String(notes).trim() : undefined,
    amount,
    customerPlatformFeePercent: customerFeePct,
    platformFee,
    totalAmount,
    providerCommissionPercent: providerCommPct,
    providerCommissionAmount,
    providerNetAmount,
    paymentMethod,
    paymentStatus: 'pending',
    status: 'Pending',
    timeline: [
      {
        status: 'Pending',
        label: 'Booking requested by customer',
        timestamp: new Date(),
        actorId: customerUser._id,
      },
    ],
  });

  emitBookingSocketEvent({
    userIds: [customerUser._id, provider.userId],
    eventName: 'booking:new',
    booking,
    message: `New booking ${booking.referenceCode} for ${booking.serviceTitle}.`,
  });

  await Promise.all([
    notifyUser({
      userId: provider.userId,
      category: 'booking',
      title: 'New Booking Request',
      message: `${customerUser.fullName} requested ${booking.serviceTitle} in ${booking.area}, ${booking.city} (${booking.scheduledDate}).`,
      bookingId: booking._id,
      actionPath: '/provider/requests',
    }),
    notifyUser({
      userId: customerUser._id,
      category: 'booking',
      title: 'Booking Submitted',
      message: `Booking ${booking.referenceCode} has been dispatched to ${provider.fullName}.`,
      bookingId: booking._id,
      actionPath: `/customer/bookings/${booking._id}`,
    }),
  ]);

  return serializeBooking(booking);
}

async function getCustomerBookings(customerId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { customerId };
  if (query.status && query.status !== 'All' && query.status !== 'all') {
    filter.status = String(query.status).trim();
  }

  const [docs, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(filter),
  ]);

  return buildPaginatedResponse(docs.map((d) => serializeBooking(d)), total, page, limit);
}

async function getProviderBookings(providerUserId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { providerUserId };
  if (query.status && query.status !== 'All' && query.status !== 'all') {
    filter.status = String(query.status).trim();
  }

  const [docs, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(filter),
  ]);

  return buildPaginatedResponse(docs.map((d) => serializeBooking(d)), total, page, limit);
}

async function getBookingById(user, bookingId) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking identifier.', 'INVALID_ID');
  }

  const booking = await Booking.findById(bookingId).lean();
  if (!booking) {
    throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
  }

  const isAuthorized =
    user.role === 'admin' ||
    String(booking.customerId) === String(user._id) ||
    String(booking.providerUserId) === String(user._id);

  if (!isAuthorized) {
    throw new AppError(403, 'You are not authorized to view this booking.', 'FORBIDDEN');
  }

  return serializeBooking(booking);
}

async function trackBookingByReference(referenceCode) {
  const code = String(referenceCode || '').trim().toUpperCase();
  if (!code) {
    throw new AppError(400, 'Booking reference code is required.', 'VALIDATION_ERROR');
  }

  const booking = await Booking.findOne({ referenceCode: code }).lean();
  if (!booking) {
    throw new AppError(404, `No booking matched reference "${code}".`, 'NOT_FOUND');
  }

  return serializeBooking(booking, { publicView: true });
}

async function updateBookingStatus(user, bookingId, nextStatus, note) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking ID.', 'INVALID_ID');
  }

  let refundTriggered = false;
  let payoutTriggered = false;

  const updatedBooking = await runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
    }

    const isProviderOwner =
      user.role === 'provider' && String(booking.providerUserId) === String(user._id);

    if (!isProviderOwner && user.role !== 'admin') {
      throw new AppError(
        403,
        'Only the assigned service provider can update job progression.',
        'FORBIDDEN'
      );
    }

    const allowedNext = ALLOWED_PROVIDER_TRANSITIONS[booking.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        400,
        `Cannot transition booking from "${booking.status}" to "${nextStatus}".`,
        'INVALID_STATUS_TRANSITION'
      );
    }

    const labelMap = {
      Accepted: `Confirmed by ${booking.providerName}`,
      Rejected: note ? `Declined: ${note}` : `Declined by ${booking.providerName}`,
      'In Progress': 'Provider checked in & started service',
      Completed: 'Service completed & signed off',
    };

    booking.status = nextStatus;
    booking.timeline.push({
      status: nextStatus,
      label: labelMap[nextStatus] || `Status updated to ${nextStatus}`,
      timestamp: new Date(),
      ...(note ? { note: String(note).trim() } : {}),
      actorId: user._id,
    });

    if (nextStatus === 'Rejected') {
      const refundTxn = await refundWalletOnBookingTermination(
        booking,
        'Booking declined by provider',
        session
      );
      refundTriggered = Boolean(refundTxn);
    }

    if (nextStatus === 'Completed') {
      const payoutTxn = await releaseEscrowOnBookingCompletion(booking, session);
      payoutTriggered = Boolean(payoutTxn);

      await Promise.all([
        ProviderProfile.updateOne(
          { _id: booking.providerId },
          { $inc: { completedJobs: 1 } },
          { session }
        ),
        Service.updateOne(
          { _id: booking.serviceId },
          { $inc: { bookingsCount: 1 } },
          { session }
        ),
      ]);
    }

    await booking.save({ session });
    return booking;
  });

  const eventMap = {
    Accepted: 'booking:accepted',
    Rejected: 'booking:rejected',
    'In Progress': 'booking:status_changed',
    Completed: 'booking:status_changed',
  };

  emitBookingSocketEvent({
    userIds: [updatedBooking.customerId, updatedBooking.providerUserId],
    eventName: eventMap[nextStatus] || 'booking:status_changed',
    booking: updatedBooking,
    message: `Booking ${updatedBooking.referenceCode} is now ${nextStatus}.`,
  });

  const notifications = [
    notifyUser({
      userId: updatedBooking.customerId,
      category: 'booking',
      title: `Booking ${nextStatus}`,
      message: `${updatedBooking.providerName} updated ${updatedBooking.referenceCode} to ${nextStatus}.`,
      bookingId: updatedBooking._id,
      actionPath: `/customer/bookings/${updatedBooking._id}`,
    }),
  ];

  if (refundTriggered) {
    notifications.push(
      notifyUser({
        userId: updatedBooking.customerId,
        category: 'payment',
        title: 'Automatic Wallet Refund',
        message: `PKR ${updatedBooking.totalAmount.toLocaleString()} was refunded for declined booking ${updatedBooking.referenceCode}.`,
        bookingId: updatedBooking._id,
        actionPath: '/customer/wallet',
      })
    );
  }

  if (payoutTriggered) {
    notifications.push(
      notifyUser({
        userId: updatedBooking.providerUserId,
        category: 'payment',
        title: 'Earnings Credited',
        message: `PKR ${updatedBooking.providerNetAmount.toLocaleString()} net payout credited for ${updatedBooking.referenceCode}.`,
        bookingId: updatedBooking._id,
        actionPath: '/provider/earnings',
      })
    );
  }

  await Promise.all(notifications);
  return serializeBooking(updatedBooking);
}

async function cancelBooking(user, bookingId, reason) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking ID.', 'INVALID_ID');
  }

  let refundTriggered = false;

  const cancelled = await runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
    }

    const isCustomerOwner =
      user.role === 'customer' && String(booking.customerId) === String(user._id);

    if (!isCustomerOwner && user.role !== 'admin') {
      throw new AppError(403, 'Only the booking customer or an admin can cancel this booking.', 'FORBIDDEN');
    }

    if (!['Pending', 'Accepted'].includes(booking.status)) {
      throw new AppError(
        400,
        `Bookings in "${booking.status}" status cannot be cancelled.`,
        'INVALID_STATUS_TRANSITION'
      );
    }

    const cleanReason = reason ? String(reason).trim() : 'Cancelled by customer';
    booking.status = 'Cancelled';
    booking.timeline.push({
      status: 'Cancelled',
      label: cleanReason,
      timestamp: new Date(),
      note: cleanReason,
      actorId: user._id,
    });

    const refundTxn = await refundWalletOnBookingTermination(booking, cleanReason, session);
    refundTriggered = Boolean(refundTxn);

    await booking.save({ session });
    return booking;
  });

  emitBookingSocketEvent({
    userIds: [cancelled.customerId, cancelled.providerUserId],
    eventName: 'booking:status_changed',
    booking: cancelled,
    message: `Booking ${cancelled.referenceCode} was cancelled.`,
  });

  const tasks = [
    notifyUser({
      userId: cancelled.providerUserId,
      category: 'booking',
      title: 'Booking Cancelled',
      message: `Customer cancelled booking ${cancelled.referenceCode}.`,
      bookingId: cancelled._id,
      actionPath: '/provider/history',
    }),
  ];

  if (refundTriggered) {
    tasks.push(
      notifyUser({
        userId: cancelled.customerId,
        category: 'payment',
        title: 'Wallet Refund Processed',
        message: `PKR ${cancelled.totalAmount.toLocaleString()} refunded to your Sahulat Wallet for ${cancelled.referenceCode}.`,
        bookingId: cancelled._id,
        actionPath: '/customer/wallet',
      })
    );
  }

  await Promise.all(tasks);
  return serializeBooking(cancelled);
}

async function submitReview(customerUser, bookingId, { rating, comment }) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking ID.', 'INVALID_ID');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
  }

  if (String(booking.customerId) !== String(customerUser._id)) {
    throw new AppError(403, 'You can only review your own completed bookings.', 'FORBIDDEN');
  }

  if (booking.status !== 'Completed') {
    throw new AppError(400, 'Only completed bookings can be reviewed.', 'INVALID_OPERATION');
  }

  if (booking.hasReview) {
    throw new AppError(409, 'You have already submitted a review for this booking.', 'DUPLICATE_REVIEW');
  }

  const review = await Review.create({
    bookingId: booking._id,
    serviceId: booking.serviceId,
    serviceTitle: booking.serviceTitle,
    customerId: customerUser._id,
    customerName: customerUser.fullName,
    customerCity: booking.city || customerUser.city,
    providerId: booking.providerId,
    providerName: booking.providerName,
    rating: Number(rating),
    comment: String(comment).trim(),
  });

  booking.hasReview = true;
  await booking.save();

  // Recompute real provider and service rating aggregates
  const [providerAgg, serviceAgg] = await Promise.all([
    Review.aggregate([
      { $match: { providerId: booking.providerId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { serviceId: booking.serviceId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  if (providerAgg[0]) {
    await ProviderProfile.updateOne(
      { _id: booking.providerId },
      {
        $set: {
          rating: Number(providerAgg[0].avg.toFixed(2)),
          reviewsCount: providerAgg[0].count,
        },
      }
    );
  }

  if (serviceAgg[0]) {
    await Service.updateOne(
      { _id: booking.serviceId },
      {
        $set: {
          rating: Number(serviceAgg[0].avg.toFixed(2)),
          reviewsCount: serviceAgg[0].count,
        },
      }
    );
  }

  await notifyUser({
    userId: booking.providerUserId,
    category: 'review',
    title: 'New Customer Review',
    message: `${customerUser.fullName} rated ${booking.serviceTitle} ${rating}★.`,
    bookingId: booking._id,
    actionPath: '/provider/reviews',
  });

  return serializeReview(review);
}

async function getProviderReviews(providerIdOrSlug) {
  const providerQuery = mongoose.isValidObjectId(providerIdOrSlug)
    ? { $or: [{ _id: providerIdOrSlug }, { userId: providerIdOrSlug }] }
    : { slug: String(providerIdOrSlug).toLowerCase() };

  const provider = await ProviderProfile.findOne(providerQuery).lean();
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const reviews = await Review.find({ providerId: provider._id })
    .sort({ createdAt: -1 })
    .lean();

  return reviews.map(serializeReview);
}

async function getMyReviews(user) {
  if (user.role === 'provider') {
    const provider = await ProviderProfile.findOne({ userId: user._id }).lean();
    if (!provider) return [];
    const reviews = await Review.find({ providerId: provider._id }).sort({ createdAt: -1 }).lean();
    return reviews.map(serializeReview);
  }

  const reviews = await Review.find({ customerId: user._id }).sort({ createdAt: -1 }).lean();
  return reviews.map(serializeReview);
}

async function replyToReview(providerUser, reviewId, replyText) {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new AppError(400, 'Invalid review ID.', 'INVALID_ID');
  }

  const provider = await ProviderProfile.findOne({ userId: providerUser._id }).lean();
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const review = await Review.findById(reviewId);
  if (!review) {
    throw new AppError(404, 'Review not found.', 'NOT_FOUND');
  }

  if (String(review.providerId) !== String(provider._id)) {
    throw new AppError(403, 'You can only reply to reviews on your own profile.', 'FORBIDDEN');
  }

  review.providerReply = String(replyText).trim();
  review.repliedAt = new Date();
  await review.save();

  await notifyUser({
    userId: review.customerId,
    category: 'review',
    title: 'Provider Replied to Your Review',
    message: `${provider.fullName} responded to your feedback for ${review.serviceTitle}.`,
    bookingId: review.bookingId,
    actionPath: '/customer/reviews',
  });

  return serializeReview(review);
}

module.exports = {
  createBooking,
  getCustomerBookings,
  getProviderBookings,
  getBookingById,
  trackBookingByReference,
  updateBookingStatus,
  cancelBooking,
  submitReview,
  getProviderReviews,
  getMyReviews,
  replyToReview,
};
