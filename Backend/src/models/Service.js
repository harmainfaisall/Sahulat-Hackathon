const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      required: true,
      index: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    basePrice: {
      type: Number,
      required: true,
      min: 300,
    },
    priceUnit: {
      type: String,
      default: 'per visit',
      trim: true,
    },
    estimatedDuration: {
      type: String,
      default: '60 mins',
      trim: true,
    },
    popularCities: {
      type: [String],
      default: ['Lahore', 'Karachi', 'Islamabad'],
    },
    includes: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bookingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ title: 'text', shortDescription: 'text', categoryName: 'text' });

module.exports = mongoose.model('Service', serviceSchema);
