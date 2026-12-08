# Sahulat Platform — Backend API Documentation

Base URL: `http://localhost:5000/api`  
Socket.IO Origin: `http://localhost:5000` (JWT via `handshake.auth.token`)

---

## Standard Error Format
All error responses return consistent JSON matching the frontend `normalizeApiError` contract:
```json
{
  "message": "Readable error message",
  "code": "ERROR_CODE",
  "errors": {
    "fieldName": "Field-specific validation error"
  }
}
```
Common codes: `VALIDATION_ERROR` (400), `IDEMPOTENCY_KEY_REQUIRED` (400), `INSUFFICIENT_BALANCE` (400), `INVALID_STATUS_TRANSITION` (400), `UNAUTHORIZED` (401), `TOKEN_EXPIRED` (401), `TOKEN_REVOKED` (401), `SESSION_REVOKED` (401), `FORBIDDEN` (403), `ACCOUNT_SUSPENDED` (403), `NOT_FOUND` (404), `DUPLICATE_EMAIL` (409), `DUPLICATE_PHONE` (409), `SLOT_ALREADY_BOOKED` (409), `RATE_LIMIT_EXCEEDED` (429).

---

## 1. Public & Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health and MongoDB Atlas connection state (`200` ok / `503` degraded) |
| `POST` | `/api/contact` | Public | Submit concierge contact inquiry (`name`, `email`, `city`, `topic`, `message`) |

---

## 2. Authentication (`/api/auth`)

| Method | Endpoint | Auth / Roles | Request Body | Response |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public (`customer` \| `provider`) | `{ fullName, email, phone, password, role, city, area?, primaryCategory?, experienceYears?, cnic? }` | `201` `{ token, user }` |
| `POST` | `/api/auth/login` | Public | `{ identifier, password }` (`identifier` = email or Pakistani phone) | `200` `{ token, user }` |
| `GET` | `/api/auth/me` | Authenticated | — | `200` `{ user }` |
| `POST` | `/api/auth/logout` | Authenticated | — (blacklists active JWT) | `200` `{ message }` |
| `POST` | `/api/auth/forgot-password` | Public | `{ email }` | `200` `{ message }` |
| `POST` | `/api/auth/reset-password` | Public | `{ token, password }` | `200` `{ message }` |

---

## 3. Users (`/api/users`)

| Method | Endpoint | Auth | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/api/users/profile` | Authenticated | — | `200` `{ user }` |
| `PATCH` | `/api/users/profile` | Authenticated | `{ fullName?, phone?, city?, area?, avatarUrl? }` | `200` `{ user }` |
| `PATCH` | `/api/users/password` | Authenticated | `{ currentPassword, newPassword }` | `200` `{ message }` |

---

## 4. Services (`/api/services`)

| Method | Endpoint | Auth | Query / Body | Response |
|---|---|---|---|---|
| `GET` | `/api/services/categories` | Public | — | `200` `{ categories }` |
| `GET` | `/api/services` | Public | Query: `search, category, city, minPrice, maxPrice, minRating, verifiedOnly, sort, page, limit` | `200` `{ items, total, page, limit, totalPages }` |
| `GET` | `/api/services/:id` | Public | Path param: MongoDB ID or slug | `200` `{ service, related, providers }` |

---

## 5. Providers (`/api/providers`)

| Method | Endpoint | Auth / Roles | Request / Query | Response |
|---|---|---|---|---|
| `GET` | `/api/providers` | Public | Query: `search, category, city, minRating, maxPrice, verifiedOnly, sort, page, limit` | `200` `{ items, total, page, limit, totalPages }` |
| `GET` | `/api/providers/:id` | Public | — | `200` `{ provider }` |
| `GET` | `/api/providers/:id/reviews` | Public | — | `200` `{ reviews }` |
| `GET` | `/api/providers/me` | `provider` | — | `200` `{ provider, verificationRequest }` |
| `PATCH` | `/api/providers/me/profile` | `provider` | `{ fullName?, headline?, bio?, city?, experienceYears?, primaryCategory?, categories? }` | `200` `{ provider }` |
| `PUT` | `/api/providers/me/services` | `provider` | `{ offerings: [{ serviceId, serviceTitle, categoryName, price, duration, isActive }] }` | `200` `{ offerings }` |
| `PUT` | `/api/providers/me/availability` | `provider` | `{ weeklyAvailability, serviceAreas }` | `200` `{ weeklyAvailability, serviceAreas }` |
| `GET` | `/api/providers/me/earnings` | `provider` | — | `200` `{ earnings }` |
| `GET` | `/api/providers/me/verification` | `provider` | — | `200` `{ request, verificationStatus }` |
| `POST` | `/api/providers/me/verification-documents` | `provider` | `multipart/form-data` (`documents` files max 5, JPG/PNG/PDF max 5 MB each, optional `labels` JSON) | `201` `{ request }` |

---

## 6. Bookings & Reviews (`/api/bookings`, `/api/reviews`)

**Status State Machine**:  
`Pending -> Accepted | Rejected | Cancelled`  
`Accepted -> In Progress | Cancelled`  
`In Progress -> Completed`

**Fee Rules**:  
* Customer Platform Fee: **5%** (`totalAmount = amount + platformFee`)
* Provider Commission: **8%** (`providerNetAmount = amount - providerCommissionAmount`)

| Method | Endpoint | Auth / Roles | Request / Query | Response |
|---|---|---|---|---|
| `POST` | `/api/bookings` | `customer` | `{ serviceId, providerId, scheduledDate, timeSlot, city, area, addressLine, landmark?, contactPhone?, notes?, paymentMethod }` | `201` `{ booking }` |
| `GET` | `/api/bookings/me` | `customer` | Query: `status, page, limit` | `200` `{ items, total, page, limit, totalPages }` |
| `GET` | `/api/bookings/provider` | `provider` | Query: `status, page, limit` | `200` `{ items, total, page, limit, totalPages }` |
| `GET` | `/api/bookings/track/:referenceCode` | Public | Redacts private customer phone & street address | `200` `{ booking }` |
| `GET` | `/api/bookings/:id` | Owner or `admin` | — | `200` `{ booking }` |
| `PATCH` | `/api/bookings/:id/status` | `provider` \| `admin` | `{ status: 'Accepted' \| 'Rejected' \| 'In Progress' \| 'Completed', note? }` | `200` `{ booking }` |
| `POST` | `/api/bookings/:id/cancel` | `customer` \| `admin` | `{ reason? }` (auto-refunds paid wallet bookings) | `200` `{ booking }` |
| `POST` | `/api/bookings/:id/review` | `customer` | `{ rating, comment }` | `201` `{ review }` |
| `GET` | `/api/reviews/featured` | Public | Query: `limit` | `200` `{ reviews }` |
| `GET` | `/api/reviews/me` | Authenticated | — | `200` `{ reviews }` |
| `PATCH` | `/api/reviews/:id/reply` | `provider` | `{ reply }` | `200` `{ review }` |

---

## 7. Wallet & Payments (`/api/wallet`, `/api/payments`)

> **Payment Disclosure**: Top-ups via JazzCash, Easypaisa, Bank Transfer, and Card are simulated hackathon sandbox credits persisted to MongoDB with `Idempotency-Key` enforcement and MongoDB transactions. No external live bank gateway is wired.

| Method | Endpoint | Auth / Roles | Headers / Body | Response |
|---|---|---|---|---|
| `GET` | `/api/wallet` | Authenticated | — | `200` `{ wallet }` |
| `GET` | `/api/wallet/transactions` | Authenticated | Query: `page, limit, type, search` | `200` `{ items, total, page, limit, totalPages }` |
| `POST` | `/api/wallet/topup` | Authenticated | Header: `Idempotency-Key` \| Body: `{ amount, channel }` | `201` / `200` `{ wallet, transaction }` |
| `POST` | `/api/payments/wallet-pay` | `customer` | Header: `Idempotency-Key` \| Body: `{ bookingId, amount }` (validated server-side) | `200` `{ booking, transaction, newBalance }` |
| `GET` | `/api/payments/:bookingId/status` | Owner or `admin` | — | `200` `{ status, transaction? }` |

---

## 8. Notifications (`/api/notifications`) & Socket.IO

| Method | Endpoint | Auth | Response |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | `200` `{ notifications, unreadCount }` |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | `200` `{ notification }` |
| `PATCH` | `/api/notifications/read-all` | Authenticated | `200` `{ message }` |

**Socket.IO Events (emitted to `user:<userId>`)**:
* `booking:new`, `booking:accepted`, `booking:rejected`, `booking:status_changed`: `{ eventId, bookingId, referenceCode, status, message, timestamp }`
* `notification:new`: `{ eventId, notification }`

---

## 9. Admin Governance (`/api/admin`, requires `admin` role)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/overview` | Platform KPIs, city demand distribution, recent bookings |
| `GET` | `/api/admin/analytics` | Category revenue share, monthly GMV, SLA metrics |
| `GET` | `/api/admin/customers` | Paginated customers with live booking & spend totals |
| `PATCH` | `/api/admin/customers/:id/status` | Activate/suspend customer (revokes active JWTs on suspension) |
| `GET` | `/api/admin/providers` | Paginated providers directory |
| `PATCH` | `/api/admin/providers/:id/verification` | Approve/revoke provider verification |
| `GET` | `/api/admin/verifications` | Verification applications queue |
| `PATCH` | `/api/admin/verifications/:id` | Approve or reject verification request |
| `GET` | `/api/admin/verifications/:id/documents/:filename` | Private authenticated download of uploaded verification files |
| `GET` | `/api/admin/bookings` | Paginated platform bookings oversight |
| `GET` | `/api/admin/transactions` | Paginated wallet transactions + volume summary |
| `POST` | `/api/admin/categories` | Create new service category |
| `POST` | `/api/admin/services` | Create new service package |
| `PATCH` | `/api/admin/services/:id` | Toggle service active status or update pricing |
| `GET` / `PUT` | `/api/admin/settings` | Read or update 5% fee, 8% commission, cancel window, support contacts |
| `GET` | `/api/admin/inquiries` | View submitted contact inquiries |
