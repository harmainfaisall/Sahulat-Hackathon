const mongoose = require('mongoose');
const ServiceCategory = require('../models/ServiceCategory');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginatedResponse } = require('../utils/pagination');
const { serializeCategory, serializeService, serializeProvider } = require('../utils/serializers');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getCategories = asyncHandler(async (req, res) => {
  const [categories, providerCounts] = await Promise.all([
    ServiceCategory.find().sort({ name: 1 }).lean(),
    ProviderProfile.aggregate([
      { $match: { verificationStatus: 'verified' } },
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(providerCounts.map((row) => [row._id, row.count]));

  const serialized = categories.map((cat) =>
    serializeCategory({
      ...cat,
      activeProvidersCount: countMap.get(cat.name) ?? cat.activeProvidersCount ?? 0,
    })
  );

  res.status(200).json({ categories: serialized });
});

const getServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const {
    search,
    category,
    city,
    minPrice,
    maxPrice,
    minRating,
    verifiedOnly,
    sort = 'popular',
    includeInactive,
  } = req.query;

  const filter = {};
  if (!(includeInactive === 'true' && req.user?.role === 'admin')) {
    filter.isActive = true;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { title: regex },
      { categoryName: regex },
      { shortDescription: regex },
      { description: regex },
    ];
  }

  if (category && String(category).trim()) {
    filter.categoryName = String(category).trim();
  }

  if (city && String(city).trim()) {
    filter.popularCities = String(city).trim();
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.basePrice = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.basePrice.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.basePrice.$lte = Number(maxPrice);
    }
    if (Object.keys(filter.basePrice).length === 0) delete filter.basePrice;
  }

  if (minRating !== undefined && !Number.isNaN(Number(minRating)) && Number(minRating) > 0) {
    filter.rating = { $gte: Number(minRating) };
  }

  if (verifiedOnly === 'true') {
    const verifiedCategories = await ProviderProfile.distinct('categories', {
      verificationStatus: 'verified',
    });
    filter.categoryName = filter.categoryName
      ? { $in: [filter.categoryName].filter((c) => verifiedCategories.includes(c)) }
      : { $in: verifiedCategories };
  }

  const sortMap = {
    popular: { bookingsCount: -1, rating: -1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    rating_desc: { rating: -1, reviewsCount: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.popular;

  const [docs, total] = await Promise.all([
    Service.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Service.countDocuments(filter),
  ]);

  res.status(200).json(
    buildPaginatedResponse(docs.map(serializeService), total, page, limit)
  );
});

const getServiceById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: String(id).toLowerCase() };

  const service = await Service.findOne(query).lean();
  if (!service) {
    throw new AppError(404, 'Service not found.', 'NOT_FOUND');
  }

  const [relatedDocs, matchingProviderDocs] = await Promise.all([
    Service.find({ _id: { $ne: service._id }, isActive: true })
      .sort({ isFeatured: -1, bookingsCount: -1 })
      .limit(3)
      .lean(),
    ProviderProfile.find({
      $or: [
        { 'offerings.serviceId': String(service._id) },
        { categories: service.categoryName },
      ],
    })
      .sort({ verificationStatus: -1, rating: -1 })
      .limit(12)
      .lean(),
  ]);

  res.status(200).json({
    service: serializeService(service),
    related: relatedDocs.map(serializeService),
    providers: matchingProviderDocs.map(serializeProvider),
  });
});

module.exports = {
  getCategories,
  getServices,
  getServiceById,
};
