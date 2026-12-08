const mongoose = require('mongoose');

const serviceCategorySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 80,
    },
    tagline: {
      type: String,
      default: 'Managed household specialty',
      trim: true,
      maxlength: 200,
    },
    iconName: {
      type: String,
      default: 'ShieldCheck',
      trim: true,
    },
    activeProvidersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    startingPrice: {
      type: Number,
      required: true,
      min: 300,
    },
    accentColor: {
      type: String,
      enum: ['emerald', 'royal', 'gold'],
      default: 'emerald',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);
