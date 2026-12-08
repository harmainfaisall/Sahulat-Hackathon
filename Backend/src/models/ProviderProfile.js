const mongoose = require('mongoose');

const DEFAULT_WEEKLY_AVAILABILITY = [
  { day: 'Mon', enabled: true, startTime: '09:00', endTime: '19:00' },
  { day: 'Tue', enabled: true, startTime: '09:00', endTime: '19:00' },
  { day: 'Wed', enabled: true, startTime: '09:00', endTime: '19:00' },
  { day: 'Thu', enabled: true, startTime: '09:00', endTime: '19:00' },
  { day: 'Fri', enabled: true, startTime: '14:30', endTime: '20:30' },
  { day: 'Sat', enabled: true, startTime: '09:00', endTime: '19:00' },
  { day: 'Sun', enabled: false, startTime: '10:00', endTime: '17:00' },
];

const offeringSchema = new mongoose.Schema(
  {
    serviceId: {
      type: String,
      required: true,
      trim: true,
    },
    serviceTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    price: {
      type: Number,
      required: true,
      min: [300, 'Service offering price must be at least PKR 300.'],
    },
    duration: {
      type: String,
      default: '60 mins',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const availabilityDaySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      required: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    startTime: {
      type: String,
      default: '09:00',
      match: [/^\d{2}:\d{2}$/, 'Use HH:mm time format.'],
    },
    endTime: {
      type: String,
      default: '19:00',
      match: [/^\d{2}:\d{2}$/, 'Use HH:mm time format.'],
    },
  },
  { _id: false }
);

const providerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    headline: {
      type: String,
      default: 'Verified Neighborhood Specialist',
      trim: true,
      maxlength: 140,
    },
    bio: {
      type: String,
      default: 'Sahulat registered specialist serving residential and commercial clients.',
      trim: true,
      maxlength: 1200,
    },
    primaryCategory: {
      type: String,
      required: true,
      trim: true,
    },
    categories: {
      type: [String],
      default: [],
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    serviceAreas: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedJobs: {
      type: Number,
      default: 0,
      min: 0,
    },
    startingPrice: {
      type: Number,
      default: 1500,
      min: 0,
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    cnicMasked: {
      type: String,
      trim: true,
    },
    cnicHash: {
      type: String,
      select: false,
      unique: true,
      sparse: true,
    },
    responseTimeLabel: {
      type: String,
      default: 'Responds in ~15 mins',
      trim: true,
    },
    avatarUrl: {
      type: String,
      trim: true,
    },
    badges: {
      type: [String],
      default: ['Verification Pending'],
    },
    offerings: {
      type: [offeringSchema],
      default: [],
    },
    weeklyAvailability: {
      type: [availabilityDaySchema],
      default: () => DEFAULT_WEEKLY_AVAILABILITY.map((d) => ({ ...d })),
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

providerProfileSchema.index({ city: 1, primaryCategory: 1, verificationStatus: 1 });
providerProfileSchema.index({ rating: -1, completedJobs: -1 });

module.exports = mongoose.model('ProviderProfile', providerProfileSchema);
module.exports.DEFAULT_WEEKLY_AVAILABILITY = DEFAULT_WEEKLY_AVAILABILITY;
