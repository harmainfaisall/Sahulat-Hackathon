const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const VerificationRequest = require('../models/VerificationRequest');
const ServiceCategory = require('../models/ServiceCategory');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const PlatformSetting = require('../models/PlatformSetting');
const ContactInquiry = require('../models/ContactInquiry');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginatedResponse } = require('../utils/pagination');
const { slugify } = require('../utils/formatters');
const {
  serializeProvider,
  serializeVerificationRequest,
  serializeBooking,
  serializeTransaction,
  serializeCategory,
  serializeService,
} = require('../utils/serializers');
const { notifyUser } = require('../services/notificationService');
const { VERIFICATION_UPLOAD_DIR } = require('../middleware/upload');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function computeOverviewStats() {
  const [
    totalCustomers,
    totalProviders,
    verifiedProviders,
    pendingVerifications,
    totalBookings,
    completedBookings,
    cancelledBookings,
    revenueAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    ProviderProfile.countDocuments(),
    ProviderProfile.countDocuments({ verificationStatus: 'verified' }),
    VerificationRequest.countDocuments({ status: 'pending' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'Completed' }),
    Booking.countDocuments({ status: 'Cancelled' }),
    Booking.aggregate([
      { $match: { status: 'Completed' } },
      {
        $group: {
          _id: null,
          platformFees: { $sum: '$platformFee' },
          commissions: { $sum: '$providerCommissionAmount' },
          grossBookingValue: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const rev = revenueAgg[0] || { platformFees: 0, commissions: 0, grossBookingValue: 0 };
  const platformRevenue = (rev.platformFees || 0) + (rev.commissions || 0);

  return {
    totalCustomers,
    totalProviders,
    verifiedProviders,
    pendingVerifications,
    totalBookings,
    completedBookings,
    cancelledBookings,
    platformRevenue,
  };
}

const getOverview = asyncHandler(async (req, res) => {
  const [stats, cityAgg, recentBookings] = await Promise.all([
    computeOverviewStats(),
    Booking.aggregate([
      { $group: { _id: '$city', bookings: { $sum: 1 } } },
      { $sort: { bookings: -1 } },
      { $limit: 6 },
    ]),
    Booking.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const totalCityBookings = cityAgg.reduce((sum, c) => sum + c.bookings, 0) || 1;
  const cityVolume = cityAgg.map((row) => ({
    city: row._id || 'Unknown',
    bookings: row.bookings,
    pct: Math.round((row.bookings / totalCityBookings) * 100),
  }));

  res.status(200).json({
    stats,
    cityVolume,
    recentBookings: recentBookings.map((b) => serializeBooking(b)),
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const [stats, categoryAgg, monthlyAgg, completedSummary, repeatCustomersAgg] = await Promise.all([
    computeOverviewStats(),
    Booking.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$categoryName',
          revenue: { $sum: '$totalAmount' },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Booking.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          value: { $sum: '$totalAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),
    Booking.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, avgValue: { $avg: '$totalAmount' }, count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $group: { _id: '$customerId', count: { $sum: 1 } } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          repeatUsers: { $sum: { $cond: [{ $gt: ['$count', 1] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const totalCategoryRev = categoryAgg.reduce((sum, c) => sum + c.revenue, 0) || 1;
  const categoryShare = categoryAgg.map((cat) => ({
    name: cat._id || 'Other',
    revenue: cat.revenue,
    bookings: cat.bookings,
    pct: Math.round((cat.revenue / totalCategoryRev) * 100),
  }));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyGmv = monthlyAgg.map((m) => ({
    month: monthNames[(m._id.month || 1) - 1] || 'Now',
    value: m.value,
  }));

  const avgBookingValue = Math.round(completedSummary[0]?.avgValue || 0);
  const completionRate =
    stats.totalBookings > 0
      ? Number(((stats.completedBookings / stats.totalBookings) * 100).toFixed(1))
      : 0;
  const repeatHouseholdRate =
    repeatCustomersAgg[0]?.totalUsers > 0
      ? Number(
          ((repeatCustomersAgg[0].repeatUsers / repeatCustomersAgg[0].totalUsers) * 100).toFixed(1)
        )
      : 0;

  res.status(200).json({
    stats,
    categoryShare,
    monthlyGmv,
    metrics: {
      avgBookingValue,
      completionRate,
      repeatHouseholdRate,
    },
  });
});

const getCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const { search, city, status } = req.query;

  const filter = { role: 'customer' };
  if (city && city !== 'all') {
    filter.city = String(city).trim();
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const bookingStats = await Booking.aggregate([
    { $match: { customerId: { $in: userIds } } },
    {
      $group: {
        _id: '$customerId',
        totalBookings: { $sum: 1 },
        totalSpent: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(bookingStats.map((s) => [String(s._id), s]));

  const items = users.map((u) => {
    const st = statsMap.get(String(u._id));
    return {
      id: String(u._id),
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      city: u.city,
      totalBookings: st?.totalBookings || 0,
      totalSpent: st?.totalSpent || 0,
      status: u.isActive ? 'active' : 'suspended',
      joinedAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
    };
  });

  res.status(200).json(buildPaginatedResponse(items, total, page, limit));
});

const updateCustomerStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid customer ID.', 'INVALID_ID');
  }

  const user = await User.findOne({ _id: id, role: 'customer' });
  if (!user) {
    throw new AppError(404, 'Customer account not found.', 'NOT_FOUND');
  }

  const nextActive = status === 'active';
  user.isActive = nextActive;
  if (!nextActive) {
    // Immediately invalidate active JWT sessions for suspended users
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }
  await user.save();

  const bookingStats = await Booking.aggregate([
    { $match: { customerId: user._id } },
    {
      $group: {
        _id: '$customerId',
        totalBookings: { $sum: 1 },
        totalSpent: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] },
        },
      },
    },
  ]);

  res.status(200).json({
    customer: {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      city: user.city,
      totalBookings: bookingStats[0]?.totalBookings || 0,
      totalSpent: bookingStats[0]?.totalSpent || 0,
      status: user.isActive ? 'active' : 'suspended',
      joinedAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
    },
  });
});

const getProviders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const { search, status, category } = req.query;

  const filter = {};
  if (status && status !== 'all') filter.verificationStatus = String(status).trim();
  if (category && category !== 'all') filter.primaryCategory = String(category).trim();
  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ fullName: regex }, { city: regex }, { primaryCategory: regex }];
  }

  const [docs, total] = await Promise.all([
    ProviderProfile.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ProviderProfile.countDocuments(filter),
  ]);

  res.status(200).json(buildPaginatedResponse(docs.map(serializeProvider), total, page, limit));
});

const updateProviderVerification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, notes } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid provider ID.', 'INVALID_ID');
  }

  const provider = await ProviderProfile.findById(id);
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  provider.verificationStatus = decision;
  if (decision === 'verified') {
    provider.badges = [...new Set([...provider.badges.filter((b) => b !== 'Verification Pending'), 'CNIC Verified'])];
  } else {
    provider.badges = provider.badges.filter((b) => b !== 'CNIC Verified');
  }
  await provider.save();

  await User.updateOne(
    { _id: provider.userId },
    {
      $set: {
        isVerified: decision === 'verified',
        verificationStatus: decision,
      },
    }
  );

  await VerificationRequest.updateMany(
    { providerId: provider._id, status: 'pending' },
    {
      $set: {
        status: decision === 'unverified' ? 'rejected' : decision,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
        ...(notes ? { notes: String(notes).trim() } : {}),
      },
    }
  );

  await notifyUser({
    userId: provider.userId,
    category: 'verification',
    title: decision === 'verified' ? 'Provider Account Verified' : 'Verification Standing Updated',
    message:
      decision === 'verified'
        ? 'Your CNIC and credentials have been approved. Your Verified badge is now live.'
        : `Your verification status was set to ${decision}.${notes ? ` Note: ${notes}` : ''}`,
    actionPath: '/provider/settings',
  });

  res.status(200).json({ provider: serializeProvider(provider) });
});

const getVerificationQueue = asyncHandler(async (req, res) => {
  const statusFilter = req.query.status && req.query.status !== 'all'
    ? String(req.query.status).trim()
    : 'pending';

  const query = req.query.status === 'all' ? {} : { status: statusFilter };
  const docs = await VerificationRequest.find(query).sort({ submittedAt: -1 }).lean();

  res.status(200).json({
    requests: docs.map(serializeVerificationRequest),
  });
});

const reviewVerificationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, notes } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid verification request ID.', 'INVALID_ID');
  }

  const verReq = await VerificationRequest.findById(id);
  if (!verReq) {
    throw new AppError(404, 'Verification request not found.', 'NOT_FOUND');
  }

  verReq.status = decision;
  verReq.reviewedBy = req.user._id;
  verReq.reviewedAt = new Date();
  if (notes) verReq.notes = String(notes).trim();
  await verReq.save();

  const provider = await ProviderProfile.findById(verReq.providerId);
  if (provider) {
    provider.verificationStatus = decision;
    if (decision === 'verified') {
      provider.badges = [
        ...new Set([...provider.badges.filter((b) => b !== 'Verification Pending'), 'CNIC Verified']),
      ];
    } else {
      provider.badges = provider.badges.filter((b) => b !== 'CNIC Verified');
    }
    await provider.save();
  }

  await User.updateOne(
    { _id: verReq.userId },
    {
      $set: {
        isVerified: decision === 'verified',
        verificationStatus: decision,
      },
    }
  );

  await notifyUser({
    userId: verReq.userId,
    category: 'verification',
    title:
      decision === 'verified'
        ? 'Verification Approved!'
        : 'Verification Update Required',
    message:
      decision === 'verified'
        ? 'Congratulations! Your Sahulat CNIC & trade verification is approved.'
        : `Your verification submission was declined: ${notes || 'Please re-upload clear documents.'}`,
    actionPath: '/provider/settings',
  });

  res.status(200).json({
    request: serializeVerificationRequest(verReq),
  });
});

const getVerificationDocument = asyncHandler(async (req, res) => {
  const { id, filename } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid verification request ID.', 'INVALID_ID');
  }

  const verReq = await VerificationRequest.findById(id).select('+documents.storagePath').lean();
  if (!verReq) {
    throw new AppError(404, 'Verification request not found.', 'NOT_FOUND');
  }

  const safeFilename = path.basename(String(filename));
  const docEntry = (verReq.documents || []).find((d) => d.filename === safeFilename);
  if (!docEntry) {
    throw new AppError(404, 'Requested verification document does not exist.', 'NOT_FOUND');
  }

  const resolvedPath = path.resolve(VERIFICATION_UPLOAD_DIR, safeFilename);
  if (!resolvedPath.startsWith(VERIFICATION_UPLOAD_DIR + path.sep)) {
    throw new AppError(403, 'Invalid document path.', 'FORBIDDEN');
  }

  if (!fs.existsSync(resolvedPath)) {
    throw new AppError(404, 'Document file is missing from storage.', 'NOT_FOUND');
  }

  if (docEntry.mimeType) {
    res.setHeader('Content-Type', docEntry.mimeType);
  }
  res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
  return res.sendFile(resolvedPath);
});

const getAllBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const { search, status } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = String(status).trim();
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { referenceCode: regex },
      { customerName: regex },
      { providerName: regex },
      { serviceTitle: regex },
      { city: regex },
    ];
  }

  const [docs, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json(buildPaginatedResponse(docs.map((b) => serializeBooking(b)), total, page, limit));
});

const getAllTransactions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const { search, type } = req.query;

  const filter = {};
  if (type && type !== 'all') {
    filter.type = String(type).trim();
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { reference: regex },
      { description: regex },
      { paymentChannel: regex },
      { bookingReference: regex },
    ];
  }

  const [docs, total, volumeAgg, walletFloatAgg] = await Promise.all([
    WalletTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    WalletTransaction.countDocuments(filter),
    WalletTransaction.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, grossVolume: { $sum: '$amount' } } },
    ]),
    Wallet.aggregate([
      { $group: { _id: null, activeWalletFloat: { $sum: '$balance' } } },
    ]),
  ]);

  res.status(200).json({
    ...buildPaginatedResponse(docs.map(serializeTransaction), total, page, limit),
    summary: {
      grossVolume: volumeAgg[0]?.grossVolume || 0,
      activeWalletFloat: walletFloatAgg[0]?.activeWalletFloat || 0,
    },
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, tagline, startingPrice, accentColor, iconName } = req.body;
  const slug = slugify(name);

  const category = await ServiceCategory.create({
    slug,
    name: String(name).trim(),
    tagline: tagline ? String(tagline).trim() : 'Managed household specialty',
    startingPrice: Number(startingPrice),
    accentColor: accentColor || 'emerald',
    iconName: iconName || 'ShieldCheck',
    activeProvidersCount: 0,
  });

  res.status(201).json({ category: serializeCategory(category) });
});

const createService = asyncHandler(async (req, res) => {
  const {
    categoryId,
    title,
    shortDescription,
    description,
    basePrice,
    priceUnit,
    estimatedDuration,
    popularCities,
    includes,
    isFeatured,
  } = req.body;

  const category = await ServiceCategory.findById(categoryId).lean();
  if (!category) {
    throw new AppError(404, 'Target category not found.', 'NOT_FOUND');
  }

  const service = await Service.create({
    slug: `${slugify(title)}-${Date.now().toString().slice(-4)}`,
    categoryId: category._id,
    categoryName: category.name,
    title: String(title).trim(),
    shortDescription: String(shortDescription).trim(),
    description: String(description || shortDescription).trim(),
    basePrice: Number(basePrice),
    priceUnit: priceUnit || 'per visit',
    estimatedDuration: estimatedDuration || '60 mins',
    popularCities: Array.isArray(popularCities) && popularCities.length ? popularCities : ['Lahore', 'Karachi', 'Islamabad'],
    includes: Array.isArray(includes) ? includes : [],
    isFeatured: Boolean(isFeatured),
    isActive: true,
  });

  res.status(201).json({ service: serializeService(service) });
});

const updateService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid service ID.', 'INVALID_ID');
  }

  const service = await Service.findById(id);
  if (!service) {
    throw new AppError(404, 'Service not found.', 'NOT_FOUND');
  }

  if (typeof req.body.isActive === 'boolean') service.isActive = req.body.isActive;
  if (typeof req.body.isFeatured === 'boolean') service.isFeatured = req.body.isFeatured;
  if (typeof req.body.title === 'string' && req.body.title.trim()) service.title = req.body.title.trim();
  if (req.body.basePrice !== undefined && !Number.isNaN(Number(req.body.basePrice))) {
    service.basePrice = Number(req.body.basePrice);
  }

  await service.save();
  res.status(200).json({ service: serializeService(service) });
});

const getSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.getSettings();
  res.status(200).json({
    settings: {
      customerPlatformFeePercent: settings.customerPlatformFeePercent,
      providerCommissionPercent: settings.providerCommissionPercent,
      freeCancelCutoffHours: settings.freeCancelCutoffHours,
      supportEmail: settings.supportEmail,
      supportHotline: settings.supportHotline,
    },
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.getSettings();
  const {
    customerPlatformFeePercent,
    providerCommissionPercent,
    freeCancelCutoffHours,
    supportEmail,
    supportHotline,
  } = req.body;

  if (customerPlatformFeePercent !== undefined) {
    settings.customerPlatformFeePercent = Number(customerPlatformFeePercent);
  }
  if (providerCommissionPercent !== undefined) {
    settings.providerCommissionPercent = Number(providerCommissionPercent);
  }
  if (freeCancelCutoffHours !== undefined) {
    settings.freeCancelCutoffHours = Number(freeCancelCutoffHours);
  }
  if (typeof supportEmail === 'string' && supportEmail.trim()) {
    settings.supportEmail = supportEmail.trim();
  }
  if (typeof supportHotline === 'string' && supportHotline.trim()) {
    settings.supportHotline = supportHotline.trim();
  }
  settings.updatedBy = req.user._id;
  await settings.save();

  res.status(200).json({
    settings: {
      customerPlatformFeePercent: settings.customerPlatformFeePercent,
      providerCommissionPercent: settings.providerCommissionPercent,
      freeCancelCutoffHours: settings.freeCancelCutoffHours,
      supportEmail: settings.supportEmail,
      supportHotline: settings.supportHotline,
    },
  });
});

const getContactInquiries = asyncHandler(async (req, res) => {
  const docs = await ContactInquiry.find().sort({ createdAt: -1 }).limit(50).lean();
  res.status(200).json({
    inquiries: docs.map((i) => ({
      id: String(i._id),
      name: i.name,
      email: i.email,
      city: i.city,
      topic: i.topic,
      message: i.message,
      status: i.status,
      createdAt: i.createdAt instanceof Date ? i.createdAt.toISOString() : i.createdAt,
    })),
  });
});

module.exports = {
  getOverview,
  getAnalytics,
  getCustomers,
  updateCustomerStatus,
  getProviders,
  updateProviderVerification,
  getVerificationQueue,
  reviewVerificationRequest,
  getVerificationDocument,
  getAllBookings,
  getAllTransactions,
  createCategory,
  createService,
  updateService,
  getSettings,
  updateSettings,
  getContactInquiries,
};
