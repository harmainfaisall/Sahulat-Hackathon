const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');

const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const { initSocket } = require('../src/services/socketService');
const User = require('../src/models/User');
const ProviderProfile = require('../src/models/ProviderProfile');
const Service = require('../src/models/Service');
const Wallet = require('../src/models/Wallet');
const WalletTransaction = require('../src/models/WalletTransaction');
const Booking = require('../src/models/Booking');
const Review = require('../src/models/Review');
const Notification = require('../src/models/Notification');
const VerificationRequest = require('../src/models/VerificationRequest');

const { io: ioClient } = require(path.resolve(
  __dirname,
  '../../frontend/node_modules/socket.io-client'
));

let server;
let ioServer;
let baseUrl;

function apiCall(reqPath, { method = 'GET', token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const reqHeaders = { 'Content-Type': 'application/json', ...headers };
    if (token) reqHeaders.Authorization = `Bearer ${token}`;

    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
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

function getNextWeekdayDate(targetDayIndex) {
  // targetDayIndex: 0=Sun..6=Sat
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() !== targetDayIndex) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

describe('Stages 4, 5 & 6 — Bookings, Wallet Fees, Idempotency, Reviews, Refunds & Socket.IO', () => {
  let customerToken;
  let customerId;
  let providerToken;
  let providerUserId;
  let providerProfileId;
  let serviceId;
  let servicePrice;
  const createdBookingIds = [];

  before(async () => {
    await connectDB();
    await new Promise((resolve) => {
      server = http.createServer(app);
      ioServer = initSocket(server);
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });

    const suffix = Date.now().toString().slice(-6);
    const custReg = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Workflow Customer',
        email: `wf.cust.${suffix}@sahulat.test`,
        phone: `0305-${suffix.padStart(7, '5').slice(0, 7)}`,
        password: 'Password123',
        role: 'customer',
        city: 'Lahore',
        area: 'DHA Phase 5',
      },
    });
    customerToken = custReg.json.token;
    customerId = custReg.json.user.id;

    const provReg = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Workflow Provider',
        email: `wf.prov.${suffix}@sahulat.test`,
        phone: `0324-${suffix.padStart(7, '6').slice(0, 7)}`,
        password: 'Password123',
        role: 'provider',
        city: 'Lahore',
        area: 'Gulberg III',
        primaryCategory: 'AC Repair',
        experienceYears: 7,
        cnic: `35202-${suffix.padStart(7, '8').slice(0, 7)}-5`,
      },
    });
    providerToken = provReg.json.token;
    providerUserId = provReg.json.user.id;

    const provProfile = await ProviderProfile.findOne({ userId: providerUserId }).lean();
    providerProfileId = String(provProfile._id);

    const srvDoc = await Service.findOne({ slug: 'split-inverter-ac-master-service' }).lean();
    serviceId = String(srvDoc._id);
    servicePrice = 2000;

    await apiCall('/api/providers/me/services', {
      method: 'PUT',
      token: providerToken,
      body: {
        offerings: [
          {
            serviceId,
            serviceTitle: srvDoc.title,
            categoryName: srvDoc.categoryName,
            price: servicePrice,
            duration: '60 mins',
            isActive: true,
          },
        ],
      },
    });
  });

  after(async () => {
    const userIds = [customerId, providerUserId].filter(Boolean);
    await Promise.all([
      Review.deleteMany({ bookingId: { $in: createdBookingIds } }),
      Booking.deleteMany({ _id: { $in: createdBookingIds } }),
      WalletTransaction.deleteMany({ userId: { $in: userIds } }),
      Wallet.deleteMany({ userId: { $in: userIds } }),
      Notification.deleteMany({ userId: { $in: userIds } }),
      VerificationRequest.deleteMany({ userId: { $in: userIds } }),
      ProviderProfile.deleteMany({ userId: { $in: userIds } }),
      User.deleteMany({ _id: { $in: userIds } }),
    ]);

    if (ioServer) {
      ioServer.close();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('Wallet top-up enforces Idempotency-Key and avoids duplicate credits on replay', async () => {
    const noKey = await apiCall('/api/wallet/topup', {
      method: 'POST',
      token: customerToken,
      body: { amount: 10000, channel: 'JazzCash' },
    });
    assert.equal(noKey.status, 400);
    assert.equal(noKey.json.code, 'IDEMPOTENCY_KEY_REQUIRED');

    const key = `idem_topup_${Date.now()}`;
    const first = await apiCall('/api/wallet/topup', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': key },
      body: { amount: 10000, channel: 'JazzCash' },
    });
    assert.equal(first.status, 201);
    assert.equal(first.json.wallet.balance, 10000);

    const replay = await apiCall('/api/wallet/topup', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': key },
      body: { amount: 10000, channel: 'JazzCash' },
    });
    assert.equal(replay.status, 200);
    assert.equal(replay.json.wallet.balance, 10000);
    assert.equal(replay.json.transaction.id, first.json.transaction.id);
  });

  it('Socket.IO rejects unauthenticated connections and delivers real-time booking & notification events', async () => {
    await new Promise((resolve) => {
      const badSock = ioClient(baseUrl, {
        auth: { token: 'invalid.jwt.token' },
        transports: ['websocket'],
        reconnection: false,
      });
      badSock.on('connect_error', (err) => {
        assert.match(err.message, /Invalid|expired|Authentication/i);
        badSock.close();
        resolve();
      });
    });

    const provSocket = ioClient(baseUrl, {
      auth: { token: providerToken },
      transports: ['websocket'],
      reconnection: false,
    });

    await new Promise((resolve, reject) => {
      provSocket.on('connect', resolve);
      provSocket.on('connect_error', reject);
    });

    const receivedBookingEvent = new Promise((resolve) => {
      provSocket.once('booking:new', resolve);
    });
    const receivedNotifEvent = new Promise((resolve) => {
      provSocket.once('notification:new', resolve);
    });

    const mondayDate = getNextWeekdayDate(1);
    const bkRes = await apiCall('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        serviceId,
        providerId: providerProfileId,
        scheduledDate: mondayDate,
        timeSlot: '09:00 AM - 10:30 AM',
        city: 'Lahore',
        area: 'DHA Phase 5',
        addressLine: 'House 10-A, Street 4, Sector K',
        contactPhone: '0305-1234567',
        paymentMethod: 'wallet',
      },
    });

    assert.equal(bkRes.status, 201);
    const booking = bkRes.json.booking;
    createdBookingIds.push(booking.id);

    // Server-side 5% platform fee + 8% provider commission verification
    assert.equal(booking.amount, 2000);
    assert.equal(booking.platformFee, 100);
    assert.equal(booking.totalAmount, 2100);
    assert.equal(booking.providerCommissionAmount, 160);
    assert.equal(booking.providerNetAmount, 1840);
    assert.match(booking.referenceCode, /^SHL-\d{4}-/);

    const [bkEvt, notifEvt] = await Promise.all([receivedBookingEvent, receivedNotifEvent]);
    assert.equal(bkEvt.referenceCode, booking.referenceCode);
    assert.equal(bkEvt.status, 'Pending');
    assert.equal(notifEvt.notification.category, 'booking');

    provSocket.close();

    // Double booking same slot must fail with 409
    const dupSlot = await apiCall('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        serviceId,
        providerId: providerProfileId,
        scheduledDate: mondayDate,
        timeSlot: '09:00 AM - 10:30 AM',
        city: 'Lahore',
        area: 'DHA Phase 5',
        addressLine: 'House 10-A, Street 4, Sector K',
        paymentMethod: 'wallet',
      },
    });
    assert.equal(dupSlot.status, 409);
    assert.equal(dupSlot.json.code, 'SLOT_ALREADY_BOOKED');

    // Sunday off-duty date must fail with 400
    const sundayDate = getNextWeekdayDate(0);
    const offDuty = await apiCall('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        serviceId,
        providerId: providerProfileId,
        scheduledDate: sundayDate,
        timeSlot: '11:00 AM - 12:30 PM',
        city: 'Lahore',
        area: 'DHA Phase 5',
        addressLine: 'House 10-A, Street 4, Sector K',
        paymentMethod: 'wallet',
      },
    });
    assert.equal(offDuty.status, 400);
    assert.equal(offDuty.json.code, 'PROVIDER_UNAVAILABLE');
  });

  it('Completes wallet payment, lifecycle progression, provider 92% payout, public tracking, and review flow', async () => {
    const bookingId = createdBookingIds[0];

    // Mismatched amount rejected
    const badAmount = await apiCall('/api/payments/wallet-pay', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': `bad_pay_${Date.now()}` },
      body: { bookingId, amount: 1 },
    });
    assert.equal(badAmount.status, 400);
    assert.equal(badAmount.json.code, 'AMOUNT_MISMATCH');

    const payKey = `idem_pay_${Date.now()}`;
    const paid = await apiCall('/api/payments/wallet-pay', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': payKey },
      body: { bookingId, amount: 2100 },
    });
    assert.equal(paid.status, 200);
    assert.equal(paid.json.booking.paymentStatus, 'paid');
    assert.equal(paid.json.newBalance, 7900);

    // Replay same idempotency key does NOT double charge
    const paidReplay = await apiCall('/api/payments/wallet-pay', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': payKey },
      body: { bookingId, amount: 2100 },
    });
    assert.equal(paidReplay.status, 200);
    assert.equal(paidReplay.json.newBalance, 7900);

    // Customer cannot accept own booking
    const forbiddenAccept = await apiCall(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: customerToken,
      body: { status: 'Accepted' },
    });
    assert.equal(forbiddenAccept.status, 403);

    // Provider transitions: Pending -> Accepted -> In Progress -> Completed
    const acc = await apiCall(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: providerToken,
      body: { status: 'Accepted', note: 'On schedule' },
    });
    assert.equal(acc.status, 200);
    assert.equal(acc.json.booking.status, 'Accepted');

    // Invalid jump Accepted -> Completed blocked
    const invalidJump = await apiCall(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: providerToken,
      body: { status: 'Completed' },
    });
    assert.equal(invalidJump.status, 400);
    assert.equal(invalidJump.json.code, 'INVALID_STATUS_TRANSITION');

    const inProg = await apiCall(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: providerToken,
      body: { status: 'In Progress' },
    });
    assert.equal(inProg.status, 200);

    const comp = await apiCall(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: providerToken,
      body: { status: 'Completed' },
    });
    assert.equal(comp.status, 200);
    assert.equal(comp.json.booking.status, 'Completed');

    // Provider earnings must reflect 1840 PKR (92% of 2000 PKR)
    const earningsRes = await apiCall('/api/providers/me/earnings', { token: providerToken });
    assert.equal(earningsRes.status, 200);
    assert.equal(earningsRes.json.earnings.availableNetBalance, 1840);
    assert.equal(earningsRes.json.earnings.lifetimeCommission, 160);

    // Public tracking redacts customer private address & phone
    const trackRes = await apiCall(`/api/bookings/track/${comp.json.booking.referenceCode}`);
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.json.booking.customerPhone, '');
    assert.equal(trackRes.json.booking.addressLine, 'DHA Phase 5, Lahore');

    // Review & reply
    const revRes = await apiCall(`/api/bookings/${bookingId}/review`, {
      method: 'POST',
      token: customerToken,
      body: { rating: 5, comment: 'Punctual and clean AC servicing!' },
    });
    assert.equal(revRes.status, 201);
    const reviewId = revRes.json.review.id;

    const replyRes = await apiCall(`/api/reviews/${reviewId}/reply`, {
      method: 'PATCH',
      token: providerToken,
      body: { reply: 'Thank you for choosing Sahulat!' },
    });
    assert.equal(replyRes.status, 200);
    assert.equal(replyRes.json.review.providerReply, 'Thank you for choosing Sahulat!');

    const provReviews = await apiCall(`/api/providers/${providerProfileId}/reviews`);
    assert.equal(provReviews.status, 200);
    assert.equal(provReviews.json.reviews.length, 1);
  });

  it('Automatically refunds customer wallet on cancellation and rejection and manages notifications', async () => {
    const tuesdayDate = getNextWeekdayDate(2);
    const bk2Res = await apiCall('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        serviceId,
        providerId: providerProfileId,
        scheduledDate: tuesdayDate,
        timeSlot: '11:00 AM - 12:30 PM',
        city: 'Lahore',
        area: 'DHA Phase 5',
        addressLine: 'House 20-B, Street 8, DHA',
        paymentMethod: 'wallet',
      },
    });
    const bk2Id = bk2Res.json.booking.id;
    createdBookingIds.push(bk2Id);

    await apiCall('/api/payments/wallet-pay', {
      method: 'POST',
      token: customerToken,
      headers: { 'Idempotency-Key': `pay_bk2_${Date.now()}` },
      body: { bookingId: bk2Id, amount: 2100 },
    });

    const cancelRes = await apiCall(`/api/bookings/${bk2Id}/cancel`, {
      method: 'POST',
      token: customerToken,
      body: { reason: 'Rescheduling trip' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.booking.status, 'Cancelled');
    assert.equal(cancelRes.json.booking.paymentStatus, 'refunded');

    const walletAfterCancel = await apiCall('/api/wallet', { token: customerToken });
    assert.equal(walletAfterCancel.json.wallet.balance, 7900);
    assert.equal(walletAfterCancel.json.wallet.pendingBalance, 0);

    // Notifications check
    const notifRes = await apiCall('/api/notifications', { token: customerToken });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.json.notifications.length >= 2);
    assert.ok(notifRes.json.unreadCount >= 1);

    const markAll = await apiCall('/api/notifications/read-all', {
      method: 'PATCH',
      token: customerToken,
    });
    assert.equal(markAll.status, 200);

    const afterReadAll = await apiCall('/api/notifications', { token: customerToken });
    assert.equal(afterReadAll.json.unreadCount, 0);
  });
});
