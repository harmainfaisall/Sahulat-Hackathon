const mongoose = require('mongoose');
const ProviderProfile = require('../models/ProviderProfile');
const User = require('../models/User');
const VerificationRequest = require('../models/VerificationRequest');
const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginatedResponse } = require('../utils/pagination');
const { serializeProvider, serializeVerificationRequest } = require('../utils/serializers');
const bookingService = require('../services/bookingService');
const walletService = require('../services/walletService');
const { notifyAdmins } = require('../services/notificationService');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getProviders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const {
    search,
    category,
    city,
    minRating,
    maxPrice,
    verifiedOnly,
    sort = 'rating_desc',
  } = req.query;

  const activeUserIds = await User.distinct('_id', { role: 'provider', isActive: true });
  const filter = { userId: { $in: activeUserIds } };

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { fullName: regex },
      { headline: regex },
      { primaryCategory: regex },
      { city: regex },
      { serviceAreas: regex },
    ];
  }

  if (category && String(category).trim()) {
    const cat = String(category).trim();
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [{ primaryCategory: cat }, { categories: cat }],
    });
  }

  if (city && String(city).trim()) {
    filter.city = String(city).trim();
  }

  if (minRating !== undefined && !Number.isNaN(Number(minRating)) && Number(minRating) > 0) {
    filter.rating = { $gte: Number(minRating) };
  }

  if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
    filter.startingPrice = { $lte: Number(maxPrice) };
  }

  if (verifiedOnly === 'true') {
    filter.verificationStatus = 'verified';
  }

  const sortMap = {
    rating_desc: { rating: -1, completedJobs: -1 },
    price_asc: { startingPrice: 1 },
    experience_desc: { experienceYears: -1, rating: -1 },
    jobs_desc: { completedJobs: -1, rating: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.rating_desc;

  const [docs, total] = await Promise.all([
    ProviderProfile.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    ProviderProfile.countDocuments(filter),
  ]);

  res.status(200).json(
    buildPaginatedResponse(docs.map(serializeProvider), total, page, limit)
  );
});

const getProviderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id)
    ? { $or: [{ _id: id }, { userId: id }] }
    : { slug: String(id).toLowerCase() };

  const provider = await ProviderProfile.findOne(query).lean();
  if (!provider) {
    throw new AppError(404, 'Service provider profile not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    provider: serializeProvider(provider),
  });
});

const getMyProviderProfile = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id }).lean();
  if (!provider) {
    throw new AppError(404, 'Provider profile not found for this account.', 'NOT_FOUND');
  }

  const verificationRequest = await VerificationRequest.findOne({ providerId: provider._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    provider: serializeProvider(provider),
    verificationRequest: verificationRequest
      ? serializeVerificationRequest(verificationRequest)
      : null,
  });
});

const updateMyProviderProfile = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id });
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const {
    fullName,
    headline,
    bio,
    city,
    experienceYears,
    primaryCategory,
    categories,
    responseTimeLabel,
  } = req.body;

  if (typeof fullName === 'string' && fullName.trim()) {
    provider.fullName = fullName.trim();
  }
  if (typeof headline === 'string') {
    provider.headline = headline.trim() || provider.headline;
  }
  if (typeof bio === 'string') {
    provider.bio = bio.trim() || provider.bio;
  }
  if (typeof city === 'string' && city.trim()) {
    provider.city = city.trim();
  }
  if (experienceYears !== undefined && !Number.isNaN(Number(experienceYears))) {
    provider.experienceYears = Number(experienceYears);
  }
  if (typeof primaryCategory === 'string' && primaryCategory.trim()) {
    provider.primaryCategory = primaryCategory.trim();
    if (!provider.categories.includes(provider.primaryCategory)) {
      provider.categories.push(provider.primaryCategory);
    }
  }
  if (Array.isArray(categories) && categories.length > 0) {
    provider.categories = [...new Set(categories.map((c) => String(c).trim()).filter(Boolean))];
  }
  if (typeof responseTimeLabel === 'string' && responseTimeLabel.trim()) {
    provider.responseTimeLabel = responseTimeLabel.trim();
  }

  await provider.save();

  await User.updateOne(
    { _id: req.user._id },
    {
      $set: {
        fullName: provider.fullName,
        city: provider.city,
      },
    }
  );

  res.status(200).json({
    provider: serializeProvider(provider),
  });
});

const updateMyOfferings = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id });
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const rawOfferings = req.body.offerings;
  const sanitized = [];

  for (const item of rawOfferings) {
    let serviceTitle = String(item.serviceTitle || '').trim();
    let categoryName = String(item.categoryName || '').trim();
    const serviceId = String(item.serviceId || '').trim();

    if (mongoose.isValidObjectId(serviceId)) {
      const catalogService = await Service.findById(serviceId).lean();
      if (catalogService) {
        serviceTitle = serviceTitle || catalogService.title;
        categoryName = categoryName || catalogService.categoryName;
      }
    }

    sanitized.push({
      serviceId: serviceId || `srv_custom_${Date.now()}`,
      serviceTitle,
      categoryName,
      price: Number(item.price),
      duration: String(item.duration || '60 mins').trim(),
      isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
    });
  }

  provider.offerings = sanitized;

  const activeOfferings = sanitized.filter((o) => o.isActive);
  if (activeOfferings.length > 0) {
    provider.startingPrice = Math.min(...activeOfferings.map((o) => o.price));
  } else if (sanitized.length > 0) {
    provider.startingPrice = Math.min(...sanitized.map((o) => o.price));
  }

  const offeringCategories = sanitized.map((o) => o.categoryName).filter(Boolean);
  provider.categories = [...new Set([provider.primaryCategory, ...offeringCategories])];

  await provider.save();

  res.status(200).json({
    offerings: serializeProvider(provider).offerings,
  });
});

const updateMyAvailability = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id });
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const { weeklyAvailability, serviceAreas } = req.body;

  if (Array.isArray(weeklyAvailability)) {
    provider.weeklyAvailability = weeklyAvailability.map((dayItem) => ({
      day: dayItem.day,
      enabled: Boolean(dayItem.enabled),
      startTime: String(dayItem.startTime || '09:00'),
      endTime: String(dayItem.endTime || '19:00'),
    }));
  }

  if (Array.isArray(serviceAreas)) {
    provider.serviceAreas = [
      ...new Set(serviceAreas.map((a) => String(a).trim()).filter(Boolean)),
    ];
  }

  await provider.save();

  const serialized = serializeProvider(provider);
  res.status(200).json({
    weeklyAvailability: serialized.weeklyAvailability,
    serviceAreas: serialized.serviceAreas,
  });
});

const getProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await bookingService.getProviderReviews(req.params.id);
  res.status(200).json({ reviews });
});

const getMyEarnings = asyncHandler(async (req, res) => {
  const earnings = await walletService.getProviderEarnings(req.user._id);
  res.status(200).json({ earnings });
});

const uploadVerificationDocuments = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id });
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }

  const files = req.files || [];
  if (files.length === 0) {
    throw new AppError(
      400,
      'Please attach at least one CNIC or certificate document (JPG, PNG, or PDF).',
      'VALIDATION_ERROR'
    );
  }

  let parsedLabels = [];
  if (typeof req.body.labels === 'string' && req.body.labels.trim()) {
    try {
      const parsed = JSON.parse(req.body.labels);
      if (Array.isArray(parsed)) parsedLabels = parsed;
    } catch {
      parsedLabels = req.body.labels.split(',').map((s) => s.trim());
    }
  }

  const uploadedDocs = files.map((file, idx) => ({
    label: parsedLabels[idx] || file.originalname || `Document ${idx + 1}`,
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    storagePath: file.path,
    uploadedAt: new Date(),
  }));

  let verReq = await VerificationRequest.findOne({
    providerId: provider._id,
    status: { $in: ['pending', 'rejected'] },
  }).sort({ createdAt: -1 });

  if (!verReq) {
    verReq = await VerificationRequest.create({
      providerId: provider._id,
      userId: req.user._id,
      providerName: provider.fullName,
      email: req.user.email,
      phone: req.user.phone,
      city: provider.city,
      primaryCategory: provider.primaryCategory,
      experienceYears: provider.experienceYears,
      cnicMasked: provider.cnicMasked || '*****-*******-*',
      documents: uploadedDocs,
      status: 'pending',
      submittedAt: new Date(),
    });
  } else {
    const existingNonPlaceholder = (verReq.documents || []).filter((d) => Boolean(d.filename));
    verReq.documents = [...existingNonPlaceholder, ...uploadedDocs];
    verReq.status = 'pending';
    verReq.submittedAt = new Date();
    verReq.notes = req.body.notes ? String(req.body.notes).trim() : verReq.notes;
    await verReq.save();
  }

  provider.verificationStatus = 'pending';
  if (!provider.badges.includes('Verification Pending')) {
    provider.badges = [...provider.badges.filter((b) => b !== 'CNIC Verified'), 'Verification Pending'];
  }
  await provider.save();

  await User.updateOne(
    { _id: req.user._id },
    { $set: { verificationStatus: 'pending', isVerified: false } }
  );

  await notifyAdmins({
    category: 'verification',
    title: 'Verification Documents Uploaded',
    message: `${provider.fullName} uploaded ${uploadedDocs.length} verification file(s) for review.`,
    actionPath: '/admin/verification',
  });

  res.status(201).json({
    request: serializeVerificationRequest(verReq),
  });
});

const getMyVerificationStatus = asyncHandler(async (req, res) => {
  const provider = await ProviderProfile.findOne({ userId: req.user._id }).lean();
  if (!provider) {
    throw new AppError(404, 'Provider profile not found.', 'NOT_FOUND');
  }
  const verReq = await VerificationRequest.findOne({ providerId: provider._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    request: verReq ? serializeVerificationRequest(verReq) : null,
    verificationStatus: provider.verificationStatus,
  });
});

module.exports = {
  getProviders,
  getProviderById,
  getProviderReviews,
  getMyProviderProfile,
  getMyEarnings,
  uploadVerificationDocuments,
  getMyVerificationStatus,
  updateMyProviderProfile,
  updateMyOfferings,
  updateMyAvailability,
};
