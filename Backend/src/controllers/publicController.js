const env = require('../config/env');
const { getDbHealth } = require('../config/db');
const ContactInquiry = require('../models/ContactInquiry');
const asyncHandler = require('../utils/asyncHandler');
const { notifyAdmins } = require('../services/notificationService');

const getHealth = asyncHandler(async (req, res) => {
  const db = getDbHealth();
  const isHealthy = db.connected;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'sahulat-platform-api',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: {
      connected: db.connected,
      state: db.state,
    },
  });
});

const submitContactInquiry = asyncHandler(async (req, res) => {
  const { name, email, city, topic, message } = req.body;

  const inquiry = await ContactInquiry.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    city: String(city).trim(),
    topic: String(topic).trim(),
    message: String(message).trim(),
  });

  await notifyAdmins({
    category: 'system',
    title: `New Concierge Inquiry (${topic})`,
    message: `${name.trim()} from ${city.trim()} sent a message: "${message.trim().slice(0, 80)}..."`,
    actionPath: '/admin/notifications',
  });

  res.status(201).json({
    message: 'Your inquiry has been received by the Sahulat Concierge team.',
    inquiryId: String(inquiry._id),
  });
});

module.exports = {
  getHealth,
  submitContactInquiry,
};
