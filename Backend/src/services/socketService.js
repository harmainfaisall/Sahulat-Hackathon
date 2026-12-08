const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { hashSensitiveValue } = require('../utils/formatters');
const { serializeUser } = require('../utils/serializers');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const rawToken =
        typeof authToken === 'string' && authToken.trim()
          ? authToken.trim()
          : typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
            ? headerAuth.slice(7).trim()
            : '';

      if (!rawToken) {
        return next(new Error('Authentication required for real-time updates.'));
      }

      const decoded = jwt.verify(rawToken, env.jwtSecret);
      const tokenHash = hashSensitiveValue(rawToken);
      const isBlacklisted = await TokenBlacklist.exists({ tokenHash });
      if (isBlacklisted) {
        return next(new Error('Session has been logged out.'));
      }

      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive) {
        return next(new Error('User account is inactive or unavailable.'));
      }

      if (typeof decoded.tokenVersion === 'number' && decoded.tokenVersion !== user.tokenVersion) {
        return next(new Error('Session has been invalidated.'));
      }

      socket.data.user = serializeUser(user);
      return next();
    } catch (_err) {
      return next(new Error('Invalid or expired socket authentication token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const user = socket.data.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);

    if (!env.isProduction) {
      console.log(`[Socket.IO] Connected user=${user.id} role=${user.role}`);
    }

    socket.on('disconnect', () => {
      if (!env.isProduction) {
        console.log(`[Socket.IO] Disconnected user=${user.id}`);
      }
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
}

function emitToRole(role, eventName, payload) {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(eventName, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRole,
};
