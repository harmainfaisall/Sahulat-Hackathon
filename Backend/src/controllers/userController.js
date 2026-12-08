const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const VerificationRequest = require('../models/VerificationRequest');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { serializeUser } = require('../utils/serializers');
const { normalizePakistaniPhone } = require('../utils/formatters');

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: serializeUser(req.user),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError(404, 'User account not found.', 'NOT_FOUND');
  }

  const { fullName, phone, city, area, avatarUrl } = req.body;

  if (typeof fullName === 'string' && fullName.trim()) {
    user.fullName = fullName.trim();
  }

  if (typeof phone === 'string' && phone.trim()) {
    const normalizedPhone = normalizePakistaniPhone(phone);
    if (!normalizedPhone) {
      throw new AppError(400, 'Enter a valid Pakistani mobile number.', 'VALIDATION_ERROR', {
        phone: 'Enter a valid Pakistani mobile number.',
      });
    }
    if (normalizedPhone !== user.phone) {
      const existing = await User.findOne({ phone: normalizedPhone, _id: { $ne: user._id } }).lean();
      if (existing) {
        throw new AppError(409, 'This phone number is already registered.', 'DUPLICATE_PHONE', {
          phone: 'This phone number is already registered.',
        });
      }
      user.phone = normalizedPhone;
    }
  }

  if (typeof city === 'string' && city.trim()) {
    user.city = city.trim();
  }

  if (typeof area === 'string') {
    user.area = area.trim() || undefined;
  }

  if (typeof avatarUrl === 'string') {
    user.avatarUrl = avatarUrl.trim() || undefined;
  }

  await user.save();

  if (user.role === 'provider') {
    await ProviderProfile.updateOne(
      { userId: user._id },
      {
        $set: {
          fullName: user.fullName,
          city: user.city,
          ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
        },
      }
    );

    await VerificationRequest.updateMany(
      { userId: user._id, status: 'pending' },
      {
        $set: {
          providerName: user.fullName,
          phone: user.phone,
          city: user.city,
        },
      }
    );
  }

  res.status(200).json({
    user: serializeUser(user),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'User account not found.', 'NOT_FOUND');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError(400, 'Current password is incorrect.', 'INVALID_PASSWORD', {
      currentPassword: 'Current password is incorrect.',
    });
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.status(200).json({
    message: 'Password updated successfully.',
  });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
