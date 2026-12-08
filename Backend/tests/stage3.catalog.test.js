const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const ProviderProfile = require('../src/models/ProviderProfile');
const Wallet = require('../src/models/Wallet');
const VerificationRequest = require('../src/models/VerificationRequest');

let server;
let baseUrl;
let tempProviderUserId;

function apiCall(path, { method = 'GET', token, body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const req = http.request(url, { method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        let json = null;
        try {
          json = raw ? JSON.parse(raw) : null;
        } catch {
          json = null;
        }
        resolve({ status: res.statusCode, json });
      });
    });
    req.on('error', reject);
    if (body !== undefined) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('Stage 3 — Services Catalog & Provider Directory', () => {
  let providerToken;
  let customerToken;
  let tempCustId;
  let firstServiceId;

  before(async () => {
    await connectDB();
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });

    const suffix = Date.now().toString().slice(-6);
    const provReg = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Stage3 Provider',
        email: `s3.prov.${suffix}@sahulat.test`,
        phone: `0323-${suffix.padStart(7, '3').slice(0, 7)}`,
        password: 'Password123',
        role: 'provider',
        city: 'Lahore',
        area: 'Model Town',
        primaryCategory: 'Plumbing',
        experienceYears: 5,
        cnic: `35201-${suffix.padStart(7, '7').slice(0, 7)}-3`,
      },
    });
    providerToken = provReg.json.token;
    tempProviderUserId = provReg.json.user.id;

    const custReg = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Stage3 Customer',
        email: `s3.cust.${suffix}@sahulat.test`,
        phone: `0304-${suffix.padStart(7, '4').slice(0, 7)}`,
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
      },
    });
    customerToken = custReg.json.token;
    tempCustId = custReg.json.user.id;
  });

  after(async () => {
    const ids = [tempProviderUserId, tempCustId].filter(Boolean);
    if (ids.length) {
      await Promise.all([
        VerificationRequest.deleteMany({ userId: { $in: ids } }),
        ProviderProfile.deleteMany({ userId: { $in: ids } }),
        Wallet.deleteMany({ userId: { $in: ids } }),
        User.deleteMany({ _id: { $in: ids } }),
      ]);
    }
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it('GET /api/services/categories returns seeded categories', async () => {
    const res = await apiCall('/api/services/categories');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.categories));
    assert.ok(res.json.categories.length >= 8);
    assert.ok(res.json.categories[0].id);
  });

  it('GET /api/services supports search, category, city, price, sort, and pagination', async () => {
    const res = await apiCall('/api/services?category=AC%20Repair&city=Lahore&maxPrice=5000&sort=price_asc&page=1&limit=5');
    assert.equal(res.status, 200);
    assert.ok(res.json.items.length >= 1);
    assert.equal(res.json.items[0].categoryName, 'AC Repair');
    assert.equal(res.json.page, 1);
    assert.equal(res.json.limit, 5);
    firstServiceId = res.json.items[0].id;
  });

  it('GET /api/services/:id returns service, related, and matching providers', async () => {
    const res = await apiCall(`/api/services/${firstServiceId}`);
    assert.equal(res.status, 200);
    assert.equal(res.json.service.id, firstServiceId);
    assert.ok(Array.isArray(res.json.related));
    assert.ok(Array.isArray(res.json.providers));
  });

  it('GET /api/providers filters by city, verifiedOnly, and fetches individual profile without leaking cnicHash', async () => {
    const listRes = await apiCall('/api/providers?city=Lahore&verifiedOnly=true');
    assert.equal(listRes.status, 200);
    assert.ok(listRes.json.items.length >= 1);
    for (const p of listRes.json.items) {
      assert.equal(p.verificationStatus, 'verified');
      assert.equal(p.cnicHash, undefined);
    }

    const detailRes = await apiCall(`/api/providers/${listRes.json.items[0].id}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.json.provider.id, listRes.json.items[0].id);
  });

  it('Provider studio endpoints enforce provider role and persist profile, offerings, and availability', async () => {
    const forbidden = await apiCall('/api/providers/me', { token: customerToken });
    assert.equal(forbidden.status, 403);

    const meRes = await apiCall('/api/providers/me', { token: providerToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.provider.userId, tempProviderUserId);

    const patchProf = await apiCall('/api/providers/me/profile', {
      method: 'PATCH',
      token: providerToken,
      body: { headline: 'Master PPRC & Motor Specialist', experienceYears: 6 },
    });
    assert.equal(patchProf.status, 200);
    assert.equal(patchProf.json.provider.headline, 'Master PPRC & Motor Specialist');

    const putServices = await apiCall('/api/providers/me/services', {
      method: 'PUT',
      token: providerToken,
      body: {
        offerings: [
          {
            serviceId: firstServiceId,
            serviceTitle: 'Custom Leak Repair',
            categoryName: 'Plumbing',
            price: 1950,
            duration: '60 mins',
            isActive: true,
          },
        ],
      },
    });
    assert.equal(putServices.status, 200);
    assert.equal(putServices.json.offerings.length, 1);
    assert.equal(putServices.json.offerings[0].price, 1950);

    const putAvail = await apiCall('/api/providers/me/availability', {
      method: 'PUT',
      token: providerToken,
      body: {
        weeklyAvailability: [
          { day: 'Mon', enabled: true, startTime: '08:00', endTime: '18:00' },
          { day: 'Sun', enabled: false, startTime: '10:00', endTime: '15:00' },
        ],
        serviceAreas: ['Model Town', 'Garden Town'],
      },
    });
    assert.equal(putAvail.status, 200);
    assert.deepEqual(putAvail.json.serviceAreas, ['Model Town', 'Garden Town']);
  });
});
