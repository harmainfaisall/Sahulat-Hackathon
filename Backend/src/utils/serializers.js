function toIso(dateVal) {
  if (!dateVal) return new Date().toISOString();
  return dateVal instanceof Date ? dateVal.toISOString() : String(dateVal);
}

function serializeUser(userDoc) {
  if (!userDoc) return null;
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : userDoc;

  const serialized = {
    id: String(obj._id || obj.id),
    fullName: obj.fullName,
    email: obj.email,
    phone: obj.phone,
    role: obj.role,
    city: obj.city,
    isActive: Boolean(obj.isActive),
    isVerified: Boolean(obj.isVerified),
    createdAt: toIso(obj.createdAt),
  };

  if (obj.area) serialized.area = obj.area;
  if (obj.avatarUrl) serialized.avatarUrl = obj.avatarUrl;
  if (obj.verificationStatus) serialized.verificationStatus = obj.verificationStatus;

  return serialized;
}

function serializeCategory(catDoc) {
  if (!catDoc) return null;
  const obj = typeof catDoc.toObject === 'function' ? catDoc.toObject() : catDoc;
  return {
    id: String(obj._id || obj.id),
    slug: obj.slug,
    name: obj.name,
    tagline: obj.tagline,
    iconName: obj.iconName,
    activeProvidersCount: obj.activeProvidersCount ?? 0,
    startingPrice: obj.startingPrice,
    accentColor: obj.accentColor || 'emerald',
  };
}

function serializeService(serviceDoc) {
  if (!serviceDoc) return null;
  const obj = typeof serviceDoc.toObject === 'function' ? serviceDoc.toObject() : serviceDoc;
  return {
    id: String(obj._id || obj.id),
    categoryId: String(obj.categoryId?._id || obj.categoryId),
    categoryName: obj.categoryName,
    title: obj.title,
    shortDescription: obj.shortDescription,
    description: obj.description,
    basePrice: obj.basePrice,
    priceUnit: obj.priceUnit,
    estimatedDuration: obj.estimatedDuration,
    popularCities: obj.popularCities || [],
    includes: obj.includes || [],
    rating: obj.rating ?? 5,
    reviewsCount: obj.reviewsCount ?? 0,
    bookingsCount: obj.bookingsCount ?? 0,
    isFeatured: Boolean(obj.isFeatured),
    isActive: Boolean(obj.isActive),
  };
}

function serializeProvider(providerDoc) {
  if (!providerDoc) return null;
  const obj = typeof providerDoc.toObject === 'function' ? providerDoc.toObject() : providerDoc;
  return {
    id: String(obj._id || obj.id),
    userId: String(obj.userId?._id || obj.userId),
    fullName: obj.fullName,
    headline: obj.headline,
    bio: obj.bio,
    primaryCategory: obj.primaryCategory,
    categories: obj.categories || [],
    city: obj.city,
    serviceAreas: obj.serviceAreas || [],
    experienceYears: obj.experienceYears ?? 0,
    rating: obj.rating ?? 0,
    reviewsCount: obj.reviewsCount ?? 0,
    completedJobs: obj.completedJobs ?? 0,
    startingPrice: obj.startingPrice ?? 0,
    verificationStatus: obj.verificationStatus || 'pending',
    cnicMasked: obj.cnicMasked,
    responseTimeLabel: obj.responseTimeLabel || 'Responds in ~15 mins',
    avatarUrl: obj.avatarUrl,
    badges: obj.badges || [],
    offerings: (obj.offerings || []).map((o) => ({
      serviceId: String(o.serviceId),
      serviceTitle: o.serviceTitle,
      categoryName: o.categoryName,
      price: o.price,
      duration: o.duration,
      isActive: Boolean(o.isActive),
    })),
    weeklyAvailability: (obj.weeklyAvailability || []).map((d) => ({
      day: d.day,
      enabled: Boolean(d.enabled),
      startTime: d.startTime,
      endTime: d.endTime,
    })),
    joinedAt: toIso(obj.joinedAt || obj.createdAt),
  };
}

function serializeBooking(bookingDoc, { publicView = false } = {}) {
  if (!bookingDoc) return null;
  const obj = typeof bookingDoc.toObject === 'function' ? bookingDoc.toObject() : bookingDoc;

  const timeline = (obj.timeline || []).map((evt) => ({
    status: evt.status,
    label: evt.label,
    timestamp: toIso(evt.timestamp),
    ...(evt.note && !publicView ? { note: evt.note } : {}),
  }));

  return {
    id: String(obj._id || obj.id),
    referenceCode: obj.referenceCode,
    serviceId: String(obj.serviceId?._id || obj.serviceId),
    serviceTitle: obj.serviceTitle,
    categoryName: obj.categoryName,
    customerId: publicView ? 'redacted' : String(obj.customerId?._id || obj.customerId),
    customerName: publicView ? 'Verified Customer' : obj.customerName,
    customerPhone: publicView ? '' : obj.customerPhone,
    providerId: String(obj.providerId?._id || obj.providerId),
    providerName: obj.providerName,
    ...(publicView ? {} : { providerPhone: obj.providerPhone }),
    providerVerified: Boolean(obj.providerVerified),
    city: obj.city,
    area: obj.area,
    addressLine: publicView ? `${obj.area}, ${obj.city}` : obj.addressLine,
    ...(!publicView && obj.landmark ? { landmark: obj.landmark } : {}),
    scheduledDate: obj.scheduledDate,
    timeSlot: obj.timeSlot,
    ...(!publicView && obj.notes ? { notes: obj.notes } : {}),
    amount: obj.amount,
    platformFee: obj.platformFee,
    totalAmount: obj.totalAmount,
    providerCommissionAmount: obj.providerCommissionAmount ?? 0,
    providerNetAmount: obj.providerNetAmount ?? obj.amount,
    paymentMethod: obj.paymentMethod,
    paymentStatus: obj.paymentStatus,
    status: obj.status,
    timeline,
    createdAt: toIso(obj.createdAt),
    updatedAt: toIso(obj.updatedAt),
    hasReview: Boolean(obj.hasReview),
  };
}

function serializeWallet(walletDoc) {
  if (!walletDoc) return null;
  const obj = typeof walletDoc.toObject === 'function' ? walletDoc.toObject() : walletDoc;
  return {
    balance: obj.balance ?? 0,
    pendingBalance: obj.pendingBalance ?? 0,
    totalSpent: obj.totalSpent ?? 0,
    totalTopUps: obj.totalTopUps ?? 0,
    totalEarned: obj.totalEarned ?? 0,
    currency: obj.currency || 'PKR',
    lastUpdated: toIso(obj.updatedAt || obj.createdAt),
  };
}

function serializeTransaction(txnDoc) {
  if (!txnDoc) return null;
  const obj = typeof txnDoc.toObject === 'function' ? txnDoc.toObject() : txnDoc;
  return {
    id: String(obj._id || obj.id),
    reference: obj.reference,
    ...(obj.idempotencyKey ? { idempotencyKey: obj.idempotencyKey } : {}),
    type: obj.type,
    amount: obj.amount,
    platformFeeAmount: obj.platformFeeAmount ?? 0,
    commissionAmount: obj.commissionAmount ?? 0,
    netAmount: obj.netAmount ?? obj.amount,
    currency: obj.currency || 'PKR',
    description: obj.description,
    ...(obj.bookingReference ? { bookingReference: obj.bookingReference } : {}),
    status: obj.status,
    paymentChannel: obj.paymentChannel || 'Sahulat Wallet',
    createdAt: toIso(obj.createdAt),
  };
}

function serializeReview(reviewDoc) {
  if (!reviewDoc) return null;
  const obj = typeof reviewDoc.toObject === 'function' ? reviewDoc.toObject() : reviewDoc;
  return {
    id: String(obj._id || obj.id),
    bookingId: String(obj.bookingId?._id || obj.bookingId),
    serviceTitle: obj.serviceTitle,
    customerId: String(obj.customerId?._id || obj.customerId),
    customerName: obj.customerName,
    customerCity: obj.customerCity,
    providerId: String(obj.providerId?._id || obj.providerId),
    providerName: obj.providerName,
    rating: obj.rating,
    comment: obj.comment,
    ...(obj.providerReply ? { providerReply: obj.providerReply } : {}),
    createdAt: toIso(obj.createdAt),
  };
}

function serializeNotification(notifDoc) {
  if (!notifDoc) return null;
  const obj = typeof notifDoc.toObject === 'function' ? notifDoc.toObject() : notifDoc;
  return {
    id: String(obj._id || obj.id),
    userId: String(obj.userId?._id || obj.userId),
    category: obj.category,
    title: obj.title,
    message: obj.message,
    isRead: Boolean(obj.isRead),
    ...(obj.bookingId ? { bookingId: String(obj.bookingId) } : {}),
    ...(obj.actionPath ? { actionPath: obj.actionPath } : {}),
    createdAt: toIso(obj.createdAt),
  };
}

function serializeVerificationRequest(reqDoc) {
  if (!reqDoc) return null;
  const obj = typeof reqDoc.toObject === 'function' ? reqDoc.toObject() : reqDoc;
  return {
    id: String(obj._id || obj.id),
    providerId: String(obj.providerId?._id || obj.providerId),
    providerName: obj.providerName,
    email: obj.email,
    phone: obj.phone,
    city: obj.city,
    primaryCategory: obj.primaryCategory,
    experienceYears: obj.experienceYears,
    cnicMasked: obj.cnicMasked,
    documents: (obj.documents || []).map((doc) =>
      typeof doc === 'string' ? doc : doc.label || doc.originalName || doc.filename
    ),
    documentFiles: (obj.documents || [])
      .filter((doc) => typeof doc === 'object' && doc !== null && doc.filename)
      .map((doc) => ({
        filename: doc.filename,
        originalName: doc.originalName,
        label: doc.label || doc.originalName,
        mimeType: doc.mimeType,
        size: doc.size,
      })),
    status: obj.status,
    submittedAt: toIso(obj.submittedAt || obj.createdAt),
    ...(obj.notes ? { notes: obj.notes } : {}),
  };
}

module.exports = {
  serializeUser,
  serializeCategory,
  serializeService,
  serializeProvider,
  serializeBooking,
  serializeWallet,
  serializeTransaction,
  serializeReview,
  serializeNotification,
  serializeVerificationRequest,
};
