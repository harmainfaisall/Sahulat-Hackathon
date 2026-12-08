const mongoose = require('mongoose');

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
      trim: true,
    },
    customerPlatformFeePercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 25,
    },
    providerCommissionPercent: {
      type: Number,
      default: 8,
      min: 0,
      max: 30,
    },
    freeCancelCutoffHours: {
      type: Number,
      default: 2,
      min: 0,
      max: 48,
    },
    supportEmail: {
      type: String,
      default: 'concierge@sahulat.pk',
      trim: true,
    },
    supportHotline: {
      type: String,
      default: '+92 (42) 111-724-852',
      trim: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

platformSettingSchema.statics.getSettings = async function getSettings() {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) {
    settings = await this.create({
      key: 'global',
      customerPlatformFeePercent: 5,
      providerCommissionPercent: 8,
      freeCancelCutoffHours: 2,
      supportEmail: 'concierge@sahulat.pk',
      supportHotline: '+92 (42) 111-724-852',
    });
  }
  return settings;
};

module.exports = mongoose.model('PlatformSetting', platformSettingSchema);
