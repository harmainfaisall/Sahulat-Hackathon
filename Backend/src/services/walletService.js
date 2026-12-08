const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const { runInTransaction } = require('../utils/dbSession');
const { generateTransactionReference } = require('../utils/formatters');
const { parsePagination, buildPaginatedResponse } = require('../utils/pagination');
const { serializeWallet, serializeTransaction, serializeBooking } = require('../utils/serializers');
const { notifyUser } = require('./notificationService');

async function ensureWallet(userId, session = null) {
  const options = {
    upsert: true,
    returnDocument: 'after',
    setDefaultsOnInsert: true,
    ...(session ? { session } : {}),
  };

  return Wallet.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        balance: 0,
        pendingBalance: 0,
        totalSpent: 0,
        totalTopUps: 0,
        totalEarned: 0,
        currency: 'PKR',
      },
    },
    options
  );
}

async function getWalletSummary(userId) {
  const wallet = await ensureWallet(userId);
  return serializeWallet(wallet);
}

async function getWalletTransactions(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { userId };

  if (query.type && query.type !== 'all') {
    filter.type = String(query.type).trim();
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ reference: regex }, { description: regex }, { bookingReference: regex }];
  }

  const [docs, total] = await Promise.all([
    WalletTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    WalletTransaction.countDocuments(filter),
  ]);

  return buildPaginatedResponse(docs.map(serializeTransaction), total, page, limit);
}

async function topUpWallet(userId, { amount, channel }, idempotencyKey) {
  if (!idempotencyKey || !String(idempotencyKey).trim()) {
    throw new AppError(
      400,
      'Idempotency-Key header is required to prevent duplicate wallet top-ups.',
      'IDEMPOTENCY_KEY_REQUIRED'
    );
  }

  const key = String(idempotencyKey).trim();
  const existingTxn = await WalletTransaction.findOne({ userId, idempotencyKey: key }).lean();
  if (existingTxn) {
    const wallet = await ensureWallet(userId);
    return {
      wallet: serializeWallet(wallet),
      transaction: serializeTransaction(existingTxn),
      replayed: true,
    };
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 500 || numericAmount > 250000) {
    throw new AppError(
      400,
      'Top-up amount must be between PKR 500 and PKR 250,000.',
      'VALIDATION_ERROR',
      { amount: 'Top-up amount must be between PKR 500 and PKR 250,000.' }
    );
  }

  const result = await runInTransaction(async (session) => {
    await ensureWallet(userId, session);

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId },
      { $inc: { balance: numericAmount, totalTopUps: numericAmount } },
      { returnDocument: 'after', session }
    );

    const [txn] = await WalletTransaction.create(
      [
        {
          userId,
          walletId: updatedWallet._id,
          reference: generateTransactionReference(),
          idempotencyKey: key,
          type: 'credit',
          amount: numericAmount,
          platformFeeAmount: 0,
          commissionAmount: 0,
          netAmount: numericAmount,
          currency: 'PKR',
          description: `Wallet top-up via ${channel} (Simulated Hackathon Top-up)`,
          status: 'completed',
          paymentChannel: channel,
          simulatedGateway: true,
        },
      ],
      { session }
    );

    return {
      wallet: serializeWallet(updatedWallet),
      transaction: serializeTransaction(txn),
      replayed: false,
    };
  });

  if (!result.replayed) {
    await notifyUser({
      userId,
      category: 'payment',
      title: 'Wallet Funded',
      message: `PKR ${numericAmount.toLocaleString()} added to your Sahulat Wallet via ${channel}.`,
      actionPath: '/customer/wallet',
    });
  }

  return result;
}

async function payBookingWithWallet(userId, { bookingId, amount }, idempotencyKey) {
  if (!idempotencyKey || !String(idempotencyKey).trim()) {
    throw new AppError(
      400,
      'Idempotency-Key header is required to prevent duplicate booking charges.',
      'IDEMPOTENCY_KEY_REQUIRED'
    );
  }

  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking ID.', 'INVALID_ID');
  }

  const key = String(idempotencyKey).trim();
  const existingTxn = await WalletTransaction.findOne({ userId, idempotencyKey: key }).lean();
  if (existingTxn) {
    const [booking, wallet] = await Promise.all([
      Booking.findById(existingTxn.bookingId || bookingId).lean(),
      ensureWallet(userId),
    ]);
    return {
      booking: serializeBooking(booking),
      transaction: serializeTransaction(existingTxn),
      newBalance: wallet.balance,
      replayed: true,
    };
  }

  const result = await runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
    }

    if (String(booking.customerId) !== String(userId)) {
      throw new AppError(403, 'You can only pay for your own bookings.', 'FORBIDDEN');
    }

    if (booking.paymentMethod !== 'wallet') {
      throw new AppError(
        400,
        'This booking is set to Cash on Completion.',
        'INVALID_PAYMENT_METHOD'
      );
    }

    if (booking.paymentStatus === 'paid') {
      throw new AppError(409, 'This booking has already been paid.', 'ALREADY_PAID');
    }

    if (!['Pending', 'Accepted', 'In Progress'].includes(booking.status)) {
      throw new AppError(
        400,
        `Cannot pay for a booking with status "${booking.status}".`,
        'INVALID_BOOKING_STATUS'
      );
    }

    // Server-authoritative total enforcement
    const authoritativeTotal = booking.totalAmount;
    if (amount !== undefined && Number(amount) !== authoritativeTotal) {
      throw new AppError(
        400,
        `Submitted payment amount does not match booking total (PKR ${authoritativeTotal}).`,
        'AMOUNT_MISMATCH'
      );
    }

    await ensureWallet(userId, session);

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId, balance: { $gte: authoritativeTotal } },
      {
        $inc: {
          balance: -authoritativeTotal,
          pendingBalance: authoritativeTotal,
          totalSpent: authoritativeTotal,
        },
      },
      { returnDocument: 'after', session }
    );

    if (!updatedWallet) {
      throw new AppError(
        400,
        `Insufficient wallet balance. Required: PKR ${authoritativeTotal.toLocaleString()}. Please top up your Sahulat Wallet.`,
        'INSUFFICIENT_BALANCE'
      );
    }

    booking.paymentStatus = 'paid';
    await booking.save({ session });

    const [txn] = await WalletTransaction.create(
      [
        {
          userId,
          walletId: updatedWallet._id,
          reference: generateTransactionReference(),
          idempotencyKey: key,
          type: 'booking_payment',
          amount: authoritativeTotal,
          platformFeeAmount: booking.platformFee,
          commissionAmount: booking.providerCommissionAmount,
          netAmount: booking.providerNetAmount,
          currency: 'PKR',
          description: `Wallet payment for ${booking.serviceTitle} (${booking.referenceCode})`,
          bookingId: booking._id,
          bookingReference: booking.referenceCode,
          status: 'completed',
          paymentChannel: 'Sahulat Wallet',
        },
      ],
      { session }
    );

    return {
      booking,
      serializedBooking: serializeBooking(booking),
      transaction: serializeTransaction(txn),
      newBalance: updatedWallet.balance,
      replayed: false,
    };
  });

  if (!result.replayed) {
    await Promise.all([
      notifyUser({
        userId: result.booking.customerId,
        category: 'payment',
        title: 'Wallet Payment Confirmed',
        message: `PKR ${result.booking.totalAmount.toLocaleString()} paid safely from Sahulat Wallet for ${result.booking.referenceCode}.`,
        bookingId: result.booking._id,
        actionPath: `/customer/bookings/${result.booking._id}`,
      }),
      notifyUser({
        userId: result.booking.providerUserId,
        category: 'payment',
        title: 'Customer Escrow Funded',
        message: `Escrow payment confirmed for ${result.booking.referenceCode}.`,
        bookingId: result.booking._id,
        actionPath: '/provider/active',
      }),
    ]);
  }

  return {
    booking: result.serializedBooking,
    transaction: result.transaction,
    newBalance: result.newBalance,
  };
}

async function releaseEscrowOnBookingCompletion(booking, session) {
  if (booking.payoutSettled) return null;

  if (booking.paymentMethod === 'wallet' && booking.paymentStatus === 'paid') {
    const customerWallet = await ensureWallet(booking.customerId, session);
    const escrowRelease = Math.min(customerWallet.pendingBalance || 0, booking.totalAmount);
    if (escrowRelease > 0) {
      await Wallet.updateOne(
        { _id: customerWallet._id },
        { $inc: { pendingBalance: -escrowRelease } },
        { session }
      );
    }

    const providerWallet = await ensureWallet(booking.providerUserId, session);
    const updatedProviderWallet = await Wallet.findOneAndUpdate(
      { _id: providerWallet._id },
      {
        $inc: {
          balance: booking.providerNetAmount,
          totalEarned: booking.providerNetAmount,
        },
      },
      { returnDocument: 'after', session }
    );

    const [payoutTxn] = await WalletTransaction.create(
      [
        {
          userId: booking.providerUserId,
          walletId: updatedProviderWallet._id,
          reference: generateTransactionReference(),
          type: 'payout',
          amount: booking.amount,
          platformFeeAmount: booking.platformFee,
          commissionAmount: booking.providerCommissionAmount,
          netAmount: booking.providerNetAmount,
          currency: 'PKR',
          description: `Net payout (${100 - booking.providerCommissionPercent}%) for ${booking.referenceCode}`,
          bookingId: booking._id,
          bookingReference: booking.referenceCode,
          status: 'completed',
          paymentChannel: 'Sahulat Wallet',
        },
      ],
      { session }
    );

    booking.payoutSettled = true;
    return payoutTxn;
  }

  if (booking.paymentMethod === 'cash_on_completion') {
    booking.paymentStatus = 'paid';
    booking.payoutSettled = true;
  }

  return null;
}

async function refundWalletOnBookingTermination(booking, reason, session) {
  if (booking.paymentMethod !== 'wallet' || booking.paymentStatus !== 'paid') {
    return null;
  }

  const customerWallet = await ensureWallet(booking.customerId, session);
  const pendingDec = Math.min(customerWallet.pendingBalance || 0, booking.totalAmount);
  const spentDec = Math.min(customerWallet.totalSpent || 0, booking.totalAmount);

  const updatedWallet = await Wallet.findOneAndUpdate(
    { _id: customerWallet._id },
    {
      $inc: {
        balance: booking.totalAmount,
        pendingBalance: -pendingDec,
        totalSpent: -spentDec,
      },
    },
    { returnDocument: 'after', session }
  );

  const [refundTxn] = await WalletTransaction.create(
    [
      {
        userId: booking.customerId,
        walletId: updatedWallet._id,
        reference: generateTransactionReference(),
        type: 'refund',
        amount: booking.totalAmount,
        platformFeeAmount: booking.platformFee,
        commissionAmount: 0,
        netAmount: booking.totalAmount,
        currency: 'PKR',
        description: `Automatic refund for ${booking.referenceCode}${reason ? ` (${reason})` : ''}`,
        bookingId: booking._id,
        bookingReference: booking.referenceCode,
        status: 'completed',
        paymentChannel: 'Sahulat Wallet',
      },
    ],
    { session }
  );

  booking.paymentStatus = 'refunded';
  return refundTxn;
}

async function getPaymentStatus(userId, userRole, bookingId) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError(400, 'Invalid booking ID.', 'INVALID_ID');
  }

  const booking = await Booking.findById(bookingId).lean();
  if (!booking) {
    throw new AppError(404, 'Booking not found.', 'NOT_FOUND');
  }

  const isOwner =
    String(booking.customerId) === String(userId) ||
    String(booking.providerUserId) === String(userId) ||
    userRole === 'admin';

  if (!isOwner) {
    throw new AppError(403, 'Not authorized to inspect this booking payment.', 'FORBIDDEN');
  }

  const txn = await WalletTransaction.findOne({
    bookingId: booking._id,
    type: { $in: ['booking_payment', 'refund'] },
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    status: booking.paymentStatus,
    ...(txn ? { transaction: serializeTransaction(txn) } : {}),
  };
}

async function getProviderEarnings(providerUserId) {
  const wallet = await ensureWallet(providerUserId);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [completedBookings, pendingBookings, payoutTxns] = await Promise.all([
    Booking.find({ providerUserId, status: 'Completed' }).sort({ updatedAt: -1 }).lean(),
    Booking.find({
      providerUserId,
      status: { $in: ['Accepted', 'In Progress'] },
    }).lean(),
    WalletTransaction.find({ userId: providerUserId, type: 'payout' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  let thirtyDayRevenue = 0;
  let lifetimeGross = 0;
  let lifetimeCommission = 0;
  let lifetimeNet = 0;

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyMap = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };

  for (const bk of completedBookings) {
    const net = bk.providerNetAmount ?? Math.round(bk.amount * 0.92);
    const comm = bk.providerCommissionAmount ?? Math.round(bk.amount * 0.08);
    lifetimeGross += bk.amount;
    lifetimeCommission += comm;
    lifetimeNet += net;

    const updated = new Date(bk.updatedAt);
    if (updated >= thirtyDaysAgo) {
      thirtyDayRevenue += net;
    }
    if (updated >= sevenDaysAgo) {
      const label = dayNames[updated.getDay()];
      weeklyMap[label] += net;
    }
  }

  const pendingClearance = pendingBookings.reduce(
    (sum, bk) => sum + (bk.providerNetAmount ?? Math.round(bk.amount * 0.92)),
    0
  );

  const weeklyEarnings = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    pkr: weeklyMap[day],
  }));

  const settlements = completedBookings.slice(0, 15).map((bk) => ({
    id: String(bk._id),
    reference: bk.referenceCode,
    period: `${bk.scheduledDate} · ${bk.serviceTitle}`,
    jobsCount: 1,
    grossAmount: bk.amount,
    platformFee: bk.providerCommissionAmount ?? Math.round(bk.amount * 0.08),
    netPayout: bk.providerNetAmount ?? Math.round(bk.amount * 0.92),
    status: bk.payoutSettled ? 'paid' : 'processing',
    paidAt: (bk.updatedAt instanceof Date ? bk.updatedAt : new Date(bk.updatedAt)).toISOString(),
  }));

  return {
    availableNetBalance: wallet.balance,
    thirtyDayRevenue,
    pendingClearance,
    lifetimeGross,
    lifetimeCommission,
    lifetimePaidOut: lifetimeNet,
    weeklyEarnings,
    settlements,
    payoutTransactions: payoutTxns.map(serializeTransaction),
  };
}

module.exports = {
  ensureWallet,
  getWalletSummary,
  getWalletTransactions,
  topUpWallet,
  payBookingWithWallet,
  releaseEscrowOnBookingCompletion,
  refundWalletOnBookingTermination,
  getPaymentStatus,
  getProviderEarnings,
};
