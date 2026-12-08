const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const ProviderProfile = require('../src/models/ProviderProfile');
const Wallet = require('../src/models/Wallet');
const VerificationRequest = require('../src/models/VerificationRequest');
const Notification = require('../src/models/Notification');
const ContactInquiry = require('../src/models/ContactInquiry');
const ServiceCategory = require('../src/models/ServiceCategory');
const PlatformSetting = require('../src/models/PlatformSetting');
const { signAccessToken } = require('../src/services/authService');
const { normalizePakistaniPhone } = require('../src/utils/formatters');

let server;
let baseUrl;

function apiCall(reqPath, { method = 'GET', token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const reqHeaders = { ...headers };
    if (token) reqHeaders.Authorization = `Bearer ${token}`;

    let payload;
    if (body instanceof Buffer) {
      payload = body;
    } else if (body !== undefined) {
      reqHeaders['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const raw = buf.toString('utf8');
        let json = null;
        try {
          json = raw ? JSON.parse(raw) : null;
        } catch {
          json = null;
        }
        resolve({ status: res.statusCode, headers: res.headers, raw, buf, json });
      });
    });
    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });
}

function buildMultipartBody(boundary, fields, files) {
  const parts = [];
  for (const [name, value] of Object.entries(fields || {})) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
      )
    );
  }
  for (const f of files || []) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${f.fieldName}"; filename="${f.filename}"\r\nContent-Type: ${f.mimeType}\r\n\r\n`
      )
    );
    parts.push(f.content);
    parts.push(Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return Buffer.concat(parts);
}

describe('Stage 7 — Multer Verification Uploads, Contact & Admin Governance', () => {
  let adminToken;
  let adminId;
  let customerToken;
  let customerId;
  let providerToken;
  let providerUserId;
  let uploadedFilePath;
  let verificationRequestId;
  let uploadedFilename;
  let createdCategoryId;
  let createdInquiryId;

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
    const adminUser = await User.create({
      fullName: 'Stage7 Admin',
      email: `s7.admin.${suffix}@sahulat.test`,
      phone: normalizePakistaniPhone(`0335-${suffix.padStart(7, '1').slice(0, 7)}`),
      passwordHash: await User.hashPassword('Password123'),
      role: 'admin',
      city: 'Islamabad',
      isActive: true,
      isVerified: true,
    });
    adminId = String(adminUser._id);
    adminToken = signAccessToken(adminUser);

    const custRes = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Stage7 Customer',
        email: `s7.cust.${suffix}@sahulat.test`,
        phone: `0306-${suffix.padStart(7, '2').slice(0, 7)}`,
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
      },
    });
    customerToken = custRes.json.token;
    customerId = custRes.json.user.id;

    const provRes = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Stage7 Provider',
        email: `s7.prov.${suffix}@sahulat.test`,
        phone: `0325-${suffix.padStart(7, '3').slice(0, 7)}`,
        password: 'Password123',
        role: 'provider',
        city: 'Karachi',
        primaryCategory: 'Electrical',
        experienceYears: 4,
        cnic: `42301-${suffix.padStart(7, '4').slice(0, 7)}-7`,
      },
    });
    providerToken = provRes.json.token;
    providerUserId = provRes.json.user.id;
  });

  after(async () => {
    const userIds = [adminId, customerId, providerUserId].filter(Boolean);
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      fs.unlinkSync(uploadedFilePath);
    }
    await Promise.all([
      createdCategoryId ? ServiceCategory.deleteMany({ _id: createdCategoryId }) : Promise.resolve(),
      createdInquiryId ? ContactInquiry.deleteMany({ _id: createdInquiryId }) : Promise.resolve(),
      Notification.deleteMany({ userId: { $in: userIds } }),
      VerificationRequest.deleteMany({ userId: { $in: userIds } }),
      ProviderProfile.deleteMany({ userId: { $in: userIds } }),
      Wallet.deleteMany({ userId: { $in: userIds } }),
      User.deleteMany({ _id: { $in: userIds } }),
      PlatformSetting.updateOne(
        { key: 'global' },
        {
          $set: {
            customerPlatformFeePercent: 5,
            providerCommissionPercent: 8,
            freeCancelCutoffHours: 2,
          },
        }
      ),
    ]);
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it('Multer verification upload validates file types, stores privately, and admin approves securely', async () => {
    // Disallow non-image/non-pdf (.exe)
    const badBoundary = '----SahulatBadBoundary123';
    const badBody = buildMultipartBody(badBoundary, {}, [
      {
        fieldName: 'documents',
        filename: 'malware.exe',
        mimeType: 'application/x-msdownload',
        content: Buffer.from('MZ'),
      },
    ]);
    const badUpload = await apiCall('/api/providers/me/verification-documents', {
      method: 'POST',
      token: providerToken,
      headers: { 'Content-Type': `multipart/form-data; boundary=${badBoundary}` },
      body: badBody,
    });
    assert.equal(badUpload.status, 400);
    assert.equal(badUpload.json.code, 'INVALID_FILE_TYPE');

    // Valid PNG upload
    const goodBoundary = '----SahulatGoodBoundary456';
    const pngStub = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const goodBody = buildMultipartBody(
      goodBoundary,
      { labels: JSON.stringify(['CNIC Front Scan']) },
      [
        {
          fieldName: 'documents',
          filename: 'cnic-front.png',
          mimeType: 'image/png',
          content: pngStub,
        },
      ]
    );
    const goodUpload = await apiCall('/api/providers/me/verification-documents', {
      method: 'POST',
      token: providerToken,
      headers: { 'Content-Type': `multipart/form-data; boundary=${goodBoundary}` },
      body: goodBody,
    });
    assert.equal(goodUpload.status, 201);
    assert.ok(goodUpload.json.request.id);
    assert.equal(goodUpload.json.request.documentFiles.length, 1);

    verificationRequestId = goodUpload.json.request.id;
    uploadedFilename = goodUpload.json.request.documentFiles[0].filename;
    uploadedFilePath = path.resolve(__dirname, '../uploads/verifications', uploadedFilename);
    assert.equal(fs.existsSync(uploadedFilePath), true);

    // Public/customer cannot read private verification doc
    const unauthDoc = await apiCall(
      `/api/admin/verifications/${verificationRequestId}/documents/${uploadedFilename}`
    );
    assert.equal(unauthDoc.status, 401);

    const custDoc = await apiCall(
      `/api/admin/verifications/${verificationRequestId}/documents/${uploadedFilename}`,
      { token: customerToken }
    );
    assert.equal(custDoc.status, 403);

    // Admin can download private verification doc
    const adminDoc = await apiCall(
      `/api/admin/verifications/${verificationRequestId}/documents/${uploadedFilename}`,
      { token: adminToken }
    );
    assert.equal(adminDoc.status, 200);
    assert.equal(adminDoc.headers['content-type'], 'image/png');

    // Admin approves verification
    const approveRes = await apiCall(`/api/admin/verifications/${verificationRequestId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { decision: 'verified', notes: 'CNIC matches profile' },
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.request.status, 'verified');

    const provCheck = await apiCall('/api/providers/me', { token: providerToken });
    assert.equal(provCheck.json.provider.verificationStatus, 'verified');
    assert.ok(provCheck.json.provider.badges.includes('CNIC Verified'));
  });

  it('Enforces admin RBAC, computes real overview/analytics, suspends customers, and persists settings & inquiries', async () => {
    const custDenied = await apiCall('/api/admin/overview', { token: customerToken });
    assert.equal(custDenied.status, 403);

    const overview = await apiCall('/api/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.ok(typeof overview.json.stats.totalCustomers === 'number');
    assert.ok(typeof overview.json.stats.platformRevenue === 'number');

    const analytics = await apiCall('/api/admin/analytics', { token: adminToken });
    assert.equal(analytics.status, 200);
    assert.ok(Array.isArray(analytics.json.categoryShare));

    // Suspend customer -> active JWT immediately revoked
    const suspend = await apiCall(`/api/admin/customers/${customerId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'suspended' },
    });
    assert.equal(suspend.status, 200);
    assert.equal(suspend.json.customer.status, 'suspended');

    const revokedCheck = await apiCall('/api/auth/me', { token: customerToken });
    assert.equal(revokedCheck.status, 403);
    assert.equal(revokedCheck.json.code, 'ACCOUNT_SUSPENDED');

    // Create category
    const catRes = await apiCall('/api/admin/categories', {
      method: 'POST',
      token: adminToken,
      body: {
        name: `Solar Care ${Date.now().toString().slice(-4)}`,
        tagline: 'Panel cleaning & inverter testing',
        startingPrice: 3000,
        accentColor: 'emerald',
      },
    });
    assert.equal(catRes.status, 201);
    createdCategoryId = catRes.json.category.id;

    // Platform settings GET & PUT
    const settingsRes = await apiCall('/api/admin/settings', {
      method: 'PUT',
      token: adminToken,
      body: {
        customerPlatformFeePercent: 5,
        providerCommissionPercent: 8,
        freeCancelCutoffHours: 3,
      },
    });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.json.settings.freeCancelCutoffHours, 3);

    // Public contact submission + admin retrieval
    const contactRes = await apiCall('/api/contact', {
      method: 'POST',
      body: {
        name: 'Saad Test',
        email: 'saad@example.pk',
        city: 'Lahore',
        topic: 'Booking Support',
        message: 'Testing the live backend contact inquiry submission endpoint.',
      },
    });
    assert.equal(contactRes.status, 201);
    createdInquiryId = contactRes.json.inquiryId;

    const inquiriesRes = await apiCall('/api/admin/inquiries', { token: adminToken });
    assert.equal(inquiriesRes.status, 200);
    assert.ok(inquiriesRes.json.inquiries.some((i) => i.id === createdInquiryId));
  });
});
