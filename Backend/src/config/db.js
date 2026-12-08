const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function ensureSrvDnsCompatibility() {
  if (!env.mongoUri.startsWith('mongodb+srv://')) return;

  const currentServers = dns.getServers();
  const isLoopbackOnly =
    currentServers.length === 0 ||
    currentServers.every((ip) => ip === '127.0.0.1' || ip === '::1');

  // Windows Node.js c-ares can default to loopback DNS which refuses SRV lookups for Atlas
  if (isLoopbackOnly) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    console.log('[MongoDB] Configured fallback DNS resolvers (8.8.8.8, 1.1.1.1) for SRV lookup');
  }
}

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[MongoDB] Connected to database "${mongoose.connection.name}"`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database cluster');
  });
}

async function connectDB() {
  ensureSrvDnsCompatibility();
  registerConnectionListeners();

  mongoose.set('strictQuery', true);

  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  };

  // Ensure a clean application database name when URI ends with "/" and omits a DB name
  if (!env.mongoHasDbName) {
    connectOptions.dbName = env.mongoDbName;
  }

  try {
    await mongoose.connect(env.mongoUri, connectOptions);
    return mongoose.connection;
  } catch (err) {
    if (err && (err.code === 8000 || /bad auth|authentication failed/i.test(err.message))) {
      console.error(
        '[MongoDB Diagnostic] Atlas rejected authentication (code 8000). URI syntax, SRV DNS, and authSource=admin were validated cleanly; verify the Database Access username (not Atlas Account email/ID) and password for this cluster in MongoDB Atlas.'
      );
    }
    throw err;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function getDbHealth() {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    state: READY_STATE_LABELS[readyState] || 'unknown',
  };
}

module.exports = {
  connectDB,
  disconnectDB,
  getDbHealth,
};
