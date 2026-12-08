const crypto = require('crypto');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { serializeNotification } = require('../utils/serializers');
const { emitToUser } = require('./socketService');

async function notifyUser({ userId, category = 'system', title, message, bookingId, actionPath }) {
  if (!userId) return null;

  const doc = await Notification.create({
    userId,
    category,
    title,
    message,
    isRead: false,
    ...(bookingId ? { bookingId: String(bookingId) } : {}),
    ...(actionPath ? { actionPath } : {}),
  });

  const serialized = serializeNotification(doc);
  emitToUser(userId, 'notification:new', {
    eventId: `notif_${crypto.randomUUID()}`,
    notification: serialized,
  });

  return serialized;
}

async function notifyAdmins({ category = 'system', title, message, bookingId, actionPath }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  await Promise.all(
    admins.map((admin) =>
      notifyUser({
        userId: admin._id,
        category,
        title,
        message,
        bookingId,
        actionPath,
      })
    )
  );
}

function emitBookingSocketEvent({ userIds = [], eventName, booking, message }) {
  const payload = {
    eventId: `bk_${crypto.randomUUID()}`,
    bookingId: String(booking._id || booking.id),
    referenceCode: booking.referenceCode,
    status: booking.status,
    message,
    timestamp: new Date().toISOString(),
  };

  const uniqueUserIds = [...new Set(userIds.filter(Boolean).map((id) => String(id)))];
  for (const uid of uniqueUserIds) {
    emitToUser(uid, eventName, payload);
  }
}

module.exports = {
  notifyUser,
  notifyAdmins,
  emitBookingSocketEvent,
};
