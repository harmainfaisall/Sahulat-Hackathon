const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('crypto');

const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const ProviderProfile = require('../src/models/ProviderProfile');
const Wallet = require('../src/models/Wallet');
const VerificationRequest = require('../src/models/VerificationRequest');
const TokenBlacklist = require('../src/models/TokenBlacklist');
const { hashSensitiveValue } = require('../src/utils/formatters');

let server;
let baseUrl;
const createdUserIds = [];

function apiCall(path, { method = 'GET', token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }

    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
      let raw = '';
      res.on('data', (chunk) => {
        raw += chunk;
      });
      res.on('end', () => {
        let json = null;
        try {
          json = raw ? JSON.parse(raw) : null;
        } catch {
          json = null;
        }
        resolve({ status: res.statusCode, headers: res.headers, raw, json });
      });
    });
    req.on('error', reject);
    if (body !== undefined) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

describe('Stage 2 — Auth, Users, RBAC & Registration Flow', () => {
  const uniqueSuffix = Date.now().toString().slice(-6);
  const custEmail = `test.cust.${uniqueSuffix}@sahulat.test`;
  const custPhoneRaw = `0301-${uniqueSuffix.padStart(7, '1').slice(0, 7)}`;
  const custPhoneAlt = `+92 301 ${uniqueSuffix.padStart(7, '1').slice(0, 7)}`;
  const provEmail = `test.prov.${uniqueSuffix}@sahulat.test`;
  const provPhoneRaw = `0322-${uniqueSuffix.padStart(7, '2').slice(0, 7)}`;
  const provCnic = `35202-${uniqueSuffix.padStart(7, '9').slice(0, 7)}-1`;

  let customerToken;
  let customerId;
  let providerToken;
  let providerUserId;

  before(async () => {
    await connectDB();
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdUserIds.length > 0) {
      await Promise.all([
        VerificationRequest.deleteMany({ userId: { $in: createdUserIds } }),
        ProviderProfile.deleteMany({ userId: { $in: createdUserIds } }),
        Wallet.deleteMany({ userId: { $in: createdUserIds } }),
        TokenBlacklist.deleteMany({ userId: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]);
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('POST /api/auth/register creates a customer account, wallet, and JWT', async () => {
    const res = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Test Customer',
        email: custEmail,
        phone: custPhoneRaw,
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
        area: 'DHA Phase 5',
      },
    });

    assert.equal(res.status, 201);
    assert.ok(res.json.token);
    assert.ok(res.json.user.id);
    assert.equal(res.json.user._id, undefined);
    assert.equal(res.json.user.passwordHash, undefined);
    assert.equal(res.json.user.role, 'customer');
    assert.equal(res.json.user.email, custEmail);
    assert.match(res.json.user.phone, /^\+92301\d{7}$/);

    customerToken = res.json.token;
    customerId = res.json.user.id;
    createdUserIds.push(customerId);

    const wallet = await Wallet.findOne({ userId: customerId }).lean();
    assert.ok(wallet);
    assert.equal(wallet.balance, 0);
    assert.equal(wallet.currency, 'PKR');
  });

  it('POST /api/auth/register creates a provider account, ProviderProfile, and VerificationRequest', async () => {
    const res = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Test Provider',
        email: provEmail,
        phone: provPhoneRaw,
        password: 'Password123',
        role: 'provider',
        city: 'Karachi',
        area: 'Clifton Block 4',
        primaryCategory: 'AC Repair',
        experienceYears: 0,
        cnic: provCnic,
      },
    });

    assert.equal(res.status, 201);
    assert.ok(res.json.token);
    assert.equal(res.json.user.role, 'provider');
    assert.equal(res.json.user.verificationStatus, 'pending');
    assert.equal(res.json.user.isVerified, false);

    providerToken = res.json.token;
    providerUserId = res.json.user.id;
    createdUserIds.push(providerUserId);

    const profile = await ProviderProfile.findOne({ userId: providerUserId }).lean();
    assert.ok(profile);
    assert.equal(profile.primaryCategory, 'AC Repair');
    assert.equal(profile.experienceYears, 0);
    assert.match(profile.cnicMasked, /^\d{5}-\*{4}\d{3}-\d$/);

    const verReq = await VerificationRequest.findOne({ userId: providerUserId }).lean();
    assert.ok(verReq);
    assert.equal(verReq.status, 'pending');
  });

  it('POST /api/auth/register rejects duplicate email, duplicate phone format, invalid payload, and admin role', async () => {
    const dupEmail = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Another User',
        email: custEmail,
        phone: '0309-8887776',
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
      },
    });
    assert.equal(dupEmail.status, 409);
    assert.equal(dupEmail.json.code, 'DUPLICATE_EMAIL');

    const dupPhone = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Another User',
        email: `other.${uniqueSuffix}@sahulat.test`,
        phone: custPhoneAlt,
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
      },
    });
    assert.equal(dupPhone.status, 409);
    assert.equal(dupPhone.json.code, 'DUPLICATE_PHONE');

    const invalidPayload = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'AB',
        email: 'not-an-email',
        phone: '123',
        password: 'weak',
        role: 'provider',
        city: '',
      },
    });
    assert.equal(invalidPayload.status, 400);
    assert.equal(invalidPayload.json.code, 'VALIDATION_ERROR');
    assert.ok(invalidPayload.json.errors.email);
    assert.ok(invalidPayload.json.errors.cnic);

    const adminAttempt = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Rogue Admin',
        email: `admin.${uniqueSuffix}@sahulat.test`,
        phone: '0345-5556667',
        password: 'Password123',
        role: 'admin',
        city: 'Islamabad',
      },
    });
    assert.equal(adminAttempt.status, 403);
    assert.equal(adminAttempt.json.code, 'FORBIDDEN');
  });

  it('POST /api/auth/login supports email and Pakistani phone number and blocks wrong password', async () => {
    const byEmail = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: custEmail, password: 'Password123' },
    });
    assert.equal(byEmail.status, 200);
    assert.ok(byEmail.json.token);
    assert.equal(byEmail.json.user.id, customerId);

    const byPhone = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: custPhoneRaw, password: 'Password123' },
    });
    assert.equal(byPhone.status, 200);
    assert.equal(byPhone.json.user.id, customerId);

    const badPass = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: custEmail, password: 'WrongPassword1' },
    });
    assert.equal(badPass.status, 401);
  });

  it('GET /api/auth/me and POST /api/auth/logout invalidate token cleanly', async () => {
    const meRes = await apiCall('/api/auth/me', { token: customerToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.user.id, customerId);

    const unauthRes = await apiCall('/api/auth/me');
    assert.equal(unauthRes.status, 401);

    const logoutRes = await apiCall('/api/auth/logout', {
      method: 'POST',
      token: customerToken,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await apiCall('/api/auth/me', { token: customerToken });
    assert.equal(afterLogout.status, 401);
    assert.equal(afterLogout.json.code, 'TOKEN_REVOKED');
  });

  it('PATCH /api/users/profile and /api/users/password update user and sync provider profile', async () => {
    const updRes = await apiCall('/api/users/profile', {
      method: 'PATCH',
      token: providerToken,
      body: { fullName: 'Test Provider Updated', city: 'Islamabad', area: 'F-7 Markaz' },
    });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.json.user.fullName, 'Test Provider Updated');
    assert.equal(updRes.json.user.city, 'Islamabad');

    const syncedProvider = await ProviderProfile.findOne({ userId: providerUserId }).lean();
    assert.equal(syncedProvider.fullName, 'Test Provider Updated');
    assert.equal(syncedProvider.city, 'Islamabad');

    const pwRes = await apiCall('/api/users/password', {
      method: 'PATCH',
      token: providerToken,
      body: { currentPassword: 'Password123', newPassword: 'NewPassword456' },
    });
    assert.equal(pwRes.status, 200);

    const relogin = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: provEmail, password: 'NewPassword456' },
    });
    assert.equal(relogin.status, 200);
  });

  it('blocks suspended users and supports forgot/reset password flow', async () => {
    const loginRes = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: custEmail, password: 'Password123' },
    });
    const freshToken = loginRes.json.token;

    const forgotRes = await apiCall('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: custEmail },
    });
    assert.equal(forgotRes.status, 200);

    const rawToken = crypto.randomBytes(16).toString('hex');
    await User.updateOne(
      { _id: customerId },
      {
        $set: {
          resetPasswordTokenHash: hashSensitiveValue(rawToken),
          resetPasswordExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      }
    );

    const resetRes = await apiCall('/api/auth/reset-password', {
      method: 'POST',
      body: { token: rawToken, password: 'ResetPassword789' },
    });
    assert.equal(resetRes.status, 200);

    // Old token must be invalidated by tokenVersion bump
    const oldTokenCheck = await apiCall('/api/auth/me', { token: freshToken });
    assert.equal(oldTokenCheck.status, 401);
    assert.equal(oldTokenCheck.json.code, 'SESSION_REVOKED');

    // Suspended check
    await User.updateOne({ _id: customerId }, { $set: { isActive: false } });
    const suspendedLogin = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { identifier: custEmail, password: 'ResetPassword789' },
    });
    assert.equal(suspendedLogin.status, 403);
    assert.equal(suspendedLogin.json.code, 'ACCOUNT_SUSPENDED');
  });
});
