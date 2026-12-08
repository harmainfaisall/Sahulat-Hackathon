const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Wallet = require('../models/Wallet');
const VerificationRequest = require('../models/VerificationRequest');
const AppError = require('../utils/AppError');
const { runInTransaction } = require('../utils/dbSession');
const {
  normalizePakistaniPhone,
  isValidCNIC,
  maskCNIC,
  hashSensitiveValue,
  slugify,
} = require('../utils/formatters');

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
      jti: crypto.randomUUID(),
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function registerUserAccount(payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const normalizedPhone = normalizePakistaniPhone(payload.phone);
  const role = payload.role;

  if (role === 'admin') {
    throw new AppError(
      403,
      'Administrator accounts cannot be created through public registration.',
      'FORBIDDEN'
    );
  }

  if (!['customer', 'provider'].includes(role)) {
    throw new AppError(400, 'Role must be either customer or provider.', 'VALIDATION_ERROR', {
      role: 'Role must be either customer or provider.',
    });
  }

  if (!normalizedPhone) {
    throw new AppError(
      400,
      'Enter a valid Pakistani mobile number e.g. 0300-1234567 or +92 300 1234567.',
      'VALIDATION_ERROR',
      { phone: 'Enter a valid Pakistani mobile number.' }
    );
  }

  let cnicMasked;
  let cnicHash;
  if (role === 'provider') {
    if (!isValidCNIC(payload.cnic)) {
      throw new AppError(
        400,
        'Valid 13-digit CNIC (XXXXX-XXXXXXX-X) is required for provider registration.',
        'VALIDATION_ERROR',
        { cnic: 'Use 13-digit CNIC format: XXXXX-XXXXXXX-X.' }
      );
    }
    cnicMasked = maskCNIC(payload.cnic);
    cnicHash = hashSensitiveValue(payload.cnic);
  }

  const existingUser = await User.findOne({
    $or: [{ email }, { phone: normalizedPhone }],
  }).lean();

  if (existingUser) {
    if (existingUser.email === email) {
      throw new AppError(409, 'An account with this email address already exists.', 'DUPLICATE_EMAIL', {
        email: 'An account with this email address already exists.',
      });
    }
    throw new AppError(409, 'An account with this mobile number already exists.', 'DUPLICATE_PHONE', {
      phone: 'An account with this mobile number already exists.',
    });
  }

  if (role === 'provider' && cnicHash) {
    const existingCnic = await ProviderProfile.findOne({ cnicHash }).lean();
    if (existingCnic) {
      throw new AppError(409, 'A provider account with this CNIC already exists.', 'DUPLICATE_CNIC', {
        cnic: 'A provider account with this CNIC already exists.',
      });
    }
  }

  const passwordHash = await User.hashPassword(payload.password);

  const created = await runInTransaction(async (session) => {
    const [user] = await User.create(
      [
        {
          fullName: payload.fullName.trim(),
          email,
          phone: normalizedPhone,
          passwordHash,
          role,
          city: payload.city.trim(),
          area: payload.area ? payload.area.trim() : undefined,
          isActive: true,
          isVerified: role === 'customer',
          verificationStatus: role === 'provider' ? 'pending' : undefined,
        },
      ],
      { session }
    );

    await Wallet.create(
      [
        {
          userId: user._id,
          balance: 0,
          pendingBalance: 0,
          totalSpent: 0,
          totalTopUps: 0,
          totalEarned: 0,
          currency: 'PKR',
        },
      ],
      { session }
    );

    if (role === 'provider') {
      const primaryCategory = String(payload.primaryCategory || 'Home Cleaning').trim();
      const experienceYears = Number(payload.experienceYears ?? 0);
      const areaList = payload.area && payload.area.trim() ? [payload.area.trim()] : [];
      const uniqueSuffix = String(user._id).slice(-5);

      const [providerProfile] = await ProviderProfile.create(
        [
          {
            userId: user._id,
            slug: `prov-${slugify(payload.fullName)}-${uniqueSuffix}`,
            fullName: payload.fullName.trim(),
            headline: `${primaryCategory} Specialist`,
            bio: `Sahulat registered ${primaryCategory.toLowerCase()} specialist based in ${payload.city.trim()}.`,
            primaryCategory,
            categories: [primaryCategory],
            city: payload.city.trim(),
            serviceAreas: areaList,
            experienceYears,
            rating: 5.0,
            reviewsCount: 0,
            completedJobs: 0,
            startingPrice: 1500,
            verificationStatus: 'pending',
            cnicMasked,
            cnicHash,
            badges: ['Verification Pending'],
          },
        ],
        { session }
      );

      await VerificationRequest.create(
        [
          {
            providerId: providerProfile._id,
            userId: user._id,
            providerName: payload.fullName.trim(),
            email,
            phone: normalizedPhone,
            city: payload.city.trim(),
            primaryCategory,
            experienceYears,
            cnicMasked,
            documents: [{ label: 'CNIC Number Submitted' }],
            status: 'pending',
            submittedAt: new Date(),
          },
        ],
        { session }
      );
    }

    return user;
  });

  const token = signAccessToken(created);
  return { user: created, token };
}

module.exports = {
  signAccessToken,
  registerUserAccount,
};
