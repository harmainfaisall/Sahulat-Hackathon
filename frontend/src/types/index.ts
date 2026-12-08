export type UserRole = 'customer' | 'provider' | 'admin';

export type BookingStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type PaymentMethod = 'wallet' | 'cash_on_completion';

export type TransactionType = 'credit' | 'debit' | 'booking_payment' | 'payout' | 'refund';

export type TransactionStatus = 'completed' | 'pending' | 'failed';

export type NotificationCategory = 'booking' | 'payment' | 'verification' | 'system' | 'review';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  city: string;
  area?: string;
  avatarUrl?: string;
  isActive: boolean;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  createdAt: string;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  iconName: string;
  activeProvidersCount: number;
  startingPrice: number;
  accentColor: 'emerald' | 'royal' | 'gold';
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  priceUnit: string;
  estimatedDuration: string;
  popularCities: string[];
  includes: string[];
  rating: number;
  reviewsCount: number;
  bookingsCount: number;
  isFeatured?: boolean;
  isActive: boolean;
}

export interface ProviderServiceOffering {
  serviceId: string;
  serviceTitle: string;
  categoryName: string;
  price: number;
  duration: string;
  isActive: boolean;
}

export interface AvailabilitySlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface AvailabilityDay {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  enabled: boolean;
  startTime: string;
  endTime: string;
}

export interface ProviderProfile {
  id: string;
  userId: string;
  fullName: string;
  headline: string;
  bio: string;
  primaryCategory: string;
  categories: string[];
  city: string;
  serviceAreas: string[];
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  startingPrice: number;
  verificationStatus: VerificationStatus;
  cnicMasked?: string;
  responseTimeLabel: string;
  avatarUrl?: string;
  badges: string[];
  offerings: ProviderServiceOffering[];
  weeklyAvailability: AvailabilityDay[];
  joinedAt: string;
}

export interface BookingTimelineEvent {
  status: BookingStatus;
  label: string;
  timestamp: string;
  note?: string;
}

export interface Booking {
  id: string;
  referenceCode: string;
  serviceId: string;
  serviceTitle: string;
  categoryName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  providerId: string;
  providerName: string;
  providerPhone?: string;
  providerVerified: boolean;
  city: string;
  area: string;
  addressLine: string;
  landmark?: string;
  scheduledDate: string;
  timeSlot: string;
  notes?: string;
  amount: number;
  platformFee: number;
  totalAmount: number;
  providerCommissionAmount?: number;
  providerNetAmount?: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  timeline: BookingTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  hasReview?: boolean;
}

export interface WalletSummary {
  balance: number;
  pendingBalance: number;
  totalSpent: number;
  totalTopUps: number;
  currency: 'PKR';
  lastUpdated: string;
}

export interface WalletTransaction {
  id: string;
  reference: string;
  idempotencyKey?: string;
  type: TransactionType;
  amount: number;
  currency: 'PKR';
  description: string;
  bookingReference?: string;
  status: TransactionStatus;
  paymentChannel: 'Sahulat Wallet' | 'JazzCash' | 'Easypaisa' | 'Bank Transfer' | 'Card';
  createdAt: string;
}

export interface NotificationItemData {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  isRead: boolean;
  bookingId?: string;
  actionPath?: string;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  serviceTitle: string;
  customerId: string;
  customerName: string;
  customerCity: string;
  providerId: string;
  providerName: string;
  rating: number;
  comment: string;
  providerReply?: string;
  createdAt: string;
}

export interface CustomerAdminRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  totalBookings: number;
  totalSpent: number;
  status: 'active' | 'suspended';
  joinedAt: string;
}

export interface VerificationRequestRecord {
  id: string;
  providerId: string;
  providerName: string;
  email: string;
  phone: string;
  city: string;
  primaryCategory: string;
  experienceYears: number;
  cnicMasked: string;
  documents: string[];
  documentFiles?: Array<{
    filename: string;
    originalName?: string;
    label?: string;
    mimeType?: string;
    size?: number;
  }>;
  status: VerificationStatus;
  submittedAt: string;
  notes?: string;
}

export interface BookingDraft {
  serviceId: string;
  providerId: string;
  scheduledDate: string;
  timeSlot: string;
  city: string;
  area: string;
  addressLine: string;
  landmark: string;
  contactPhone: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

export interface ApiErrorPayload {
  status: number;
  message: string;
  code?: string;
  errors?: Record<string, string>;
  isNetworkError?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
