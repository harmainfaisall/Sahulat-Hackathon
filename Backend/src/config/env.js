const path = require('path');
const dotenv = require('dotenv');

const isPreSetProduction = process.env.NODE_ENV === 'production';

// Load Backend/.env first; in local development, allow .env edits to override stale shell vars
dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
  override: !isPreSetProduction,
});

function sanitizeEnvValue(rawValue) {
  if (typeof rawValue !== 'string') return '';
  let cleaned = rawValue.trim();
  // Strip accidental surrounding matching quotes if a user pasted them into .env
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

const REQUIRED_VARS = ['MONGO_URI', 'JWT_SECRET'];

const missingVars = REQUIRED_VARS.filter((key) => {
  return sanitizeEnvValue(process.env[key]).length === 0;
});

if (missingVars.length > 0) {
  throw new Error(
    `Missing required environment variable(s): ${missingVars.join(', ')}. Configure them in Backend/.env.`
  );
}

const mongoUri = sanitizeEnvValue(process.env.MONGO_URI);
const jwtSecret = sanitizeEnvValue(process.env.JWT_SECRET);

if (!mongoUri.startsWith('mongodb+srv://') && !mongoUri.startsWith('mongodb://')) {
  throw new Error(
    'Invalid MONGO_URI format: connection string must start with "mongodb+srv://" or "mongodb://".'
  );
}

function inspectMongoUriSafely(uri) {
  const protoEnd = uri.indexOf('://');
  const scheme = protoEnd !== -1 ? uri.slice(0, protoEnd) : 'unknown';
  const atIdx = uri.lastIndexOf('@');
  const hasCredentials = protoEnd !== -1 && atIdx > protoEnd;
  const credsSegment = hasCredentials ? uri.slice(protoEnd + 3, atIdx) : '';
  const colonIdx = credsSegment.indexOf(':');
  const hasUserAndPass = hasCredentials && colonIdx > 0 && colonIdx < credsSegment.length - 1;
  const rawPassword = hasUserAndPass ? credsSegment.slice(colonIdx + 1) : '';
  const hostAndRest = atIdx !== -1 ? uri.slice(atIdx + 1) : uri.slice(protoEnd + 3);
  const slashIdx = hostAndRest.indexOf('/');
  const queryIdx = hostAndRest.indexOf('?');
  const dbName =
    slashIdx !== -1
      ? hostAndRest.slice(slashIdx + 1, queryIdx !== -1 ? queryIdx : undefined).trim()
      : '';
  const queryParams = new URLSearchParams(queryIdx !== -1 ? hostAndRest.slice(queryIdx + 1) : '');

  return {
    loaded: Boolean(uri),
    scheme,
    hasUserAndPass,
    hasAngleBrackets: /[<>]/.test(uri),
    hasWhitespace: /\s/.test(uri),
    hasUnencodedSpecialCharsInPassword: /[\/?#\[\]@:\s]/.test(rawPassword),
    hasDbName: Boolean(dbName),
    authSource: queryParams.get('authSource') || 'default(admin for srv)',
  };
}

const mongoDiagnostics = inspectMongoUriSafely(mongoUri);

if (mongoDiagnostics.hasAngleBrackets) {
  console.warn(
    '[Env Warning] MONGO_URI contains "<" or ">". Remove angle brackets around the username or password.'
  );
}

if (mongoDiagnostics.hasUnencodedSpecialCharsInPassword) {
  console.warn(
    '[Env Warning] MONGO_URI password appears to contain unencoded special characters (e.g. @, :, /, ?, #). URL-encode them with encodeURIComponent().'
  );
}

const rawClientUrls = (sanitizeEnvValue(process.env.CLIENT_URL) || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const parsedPort = Number(sanitizeEnvValue(process.env.PORT) || 5000);
if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error('Invalid PORT configuration in environment variables.');
}

const nodeEnv = sanitizeEnvValue(process.env.NODE_ENV) || 'development';

if (nodeEnv !== 'test') {
  console.log(
    `[Env] Loaded | NODE_ENV=${nodeEnv} | PORT=${parsedPort} | MONGO_URI=${mongoDiagnostics.loaded ? 'loaded' : 'missing'} (scheme=${mongoDiagnostics.scheme}, creds=${mongoDiagnostics.hasUserAndPass ? 'ok' : 'invalid'}, hasDbName=${mongoDiagnostics.hasDbName}, authSource=${mongoDiagnostics.authSource}) | JWT_SECRET=loaded`
  );
}

const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: parsedPort,
  mongoUri,
  mongoDbName: sanitizeEnvValue(process.env.MONGO_DB_NAME) || 'sahulat',
  mongoHasDbName: mongoDiagnostics.hasDbName,
  jwtSecret,
  jwtExpiresIn: sanitizeEnvValue(process.env.JWT_EXPIRES_IN) || '7d',
  clientUrls: rawClientUrls,
  primaryClientUrl: rawClientUrls[0] || 'http://localhost:5173',
});

module.exports = env;
