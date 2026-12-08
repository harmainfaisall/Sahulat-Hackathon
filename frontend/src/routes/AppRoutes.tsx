import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Clock,
  Compass,
  CreditCard,
  History,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Star,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { DashboardNavItem } from '@/components/layout/DashboardShell';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { DEMO_BOOKINGS, DEMO_VERIFICATION_QUEUE } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { adminApi } from '@/services/api/adminApi';
import { bookingsApi } from '@/services/api/bookingsApi';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { ProtectedRoute } from './ProtectedRoute';

const ServicesDiscoveryPage = lazy(() =>
  import('@/pages/public/ServicesDiscoveryPage').then((m) => ({ default: m.ServicesDiscoveryPage }))
);
const ServiceDetailPage = lazy(() =>
  import('@/pages/public/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage }))
);
const ProviderProfilePage = lazy(() =>
  import('@/pages/public/ProviderProfilePage').then((m) => ({ default: m.ProviderProfilePage }))
);
const PublicTrackPage = lazy(() =>
  import('@/pages/public/PublicTrackPage').then((m) => ({ default: m.PublicTrackPage }))
);
const AboutPage = lazy(() =>
  import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);

const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const CustomerOverviewPage = lazy(() =>
  import('@/pages/customer/CustomerOverviewPage').then((m) => ({ default: m.CustomerOverviewPage }))
);
const CustomerBrowseServicesPage = lazy(() =>
  import('@/pages/customer/CustomerBrowseServicesPage').then((m) => ({
    default: m.CustomerBrowseServicesPage,
  }))
);
const CustomerBookPage = lazy(() =>
  import('@/pages/customer/CustomerBookPage').then((m) => ({ default: m.CustomerBookPage }))
);
const MyBookingsPage = lazy(() =>
  import('@/pages/customer/MyBookingsPage').then((m) => ({ default: m.MyBookingsPage }))
);
const BookingDetailsPage = lazy(() =>
  import('@/pages/customer/BookingDetailsPage').then((m) => ({ default: m.BookingDetailsPage }))
);
const BookingHistoryPage = lazy(() =>
  import('@/pages/customer/BookingHistoryPage').then((m) => ({ default: m.BookingHistoryPage }))
);
const WalletPage = lazy(() =>
  import('@/pages/customer/WalletPage').then((m) => ({ default: m.WalletPage }))
);
const TransactionsPage = lazy(() =>
  import('@/pages/customer/TransactionsPage').then((m) => ({ default: m.TransactionsPage }))
);
const CustomerNotificationsPage = lazy(() =>
  import('@/pages/customer/CustomerNotificationsPage').then((m) => ({
    default: m.CustomerNotificationsPage,
  }))
);
const CustomerReviewsPage = lazy(() =>
  import('@/pages/customer/CustomerReviewsPage').then((m) => ({ default: m.CustomerReviewsPage }))
);
const CustomerSettingsPage = lazy(() =>
  import('@/pages/customer/CustomerSettingsPage').then((m) => ({ default: m.CustomerSettingsPage }))
);

const ProviderOverviewPage = lazy(() =>
  import('@/pages/provider/ProviderOverviewPage').then((m) => ({ default: m.ProviderOverviewPage }))
);
const ProviderServicesPage = lazy(() =>
  import('@/pages/provider/ProviderServicesPage').then((m) => ({ default: m.ProviderServicesPage }))
);
const ProviderAvailabilityPage = lazy(() =>
  import('@/pages/provider/ProviderAvailabilityPage').then((m) => ({
    default: m.ProviderAvailabilityPage,
  }))
);
const ProviderBookingRequestsPage = lazy(() =>
  import('@/pages/provider/ProviderBookingRequestsPage').then((m) => ({
    default: m.ProviderBookingRequestsPage,
  }))
);
const ProviderActiveBookingsPage = lazy(() =>
  import('@/pages/provider/ProviderActiveBookingsPage').then((m) => ({
    default: m.ProviderActiveBookingsPage,
  }))
);
const ProviderHistoryPage = lazy(() =>
  import('@/pages/provider/ProviderHistoryPage').then((m) => ({ default: m.ProviderHistoryPage }))
);
const ProviderEarningsPage = lazy(() =>
  import('@/pages/provider/ProviderEarningsPage').then((m) => ({ default: m.ProviderEarningsPage }))
);
const ProviderReviewsPage = lazy(() =>
  import('@/pages/provider/ProviderReviewsPage').then((m) => ({ default: m.ProviderReviewsPage }))
);
const ProviderNotificationsPage = lazy(() =>
  import('@/pages/provider/ProviderNotificationsPage').then((m) => ({
    default: m.ProviderNotificationsPage,
  }))
);
const ProviderSettingsPage = lazy(() =>
  import('@/pages/provider/ProviderSettingsPage').then((m) => ({ default: m.ProviderSettingsPage }))
);

const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminProvidersPage = lazy(() =>
  import('@/pages/admin/AdminProvidersPage').then((m) => ({ default: m.AdminProvidersPage }))
);
const AdminVerificationPage = lazy(() =>
  import('@/pages/admin/AdminVerificationPage').then((m) => ({ default: m.AdminVerificationPage }))
);
const AdminServicesPage = lazy(() =>
  import('@/pages/admin/AdminServicesPage').then((m) => ({ default: m.AdminServicesPage }))
);
const AdminBookingsPage = lazy(() =>
  import('@/pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage }))
);
const AdminTransactionsPage = lazy(() =>
  import('@/pages/admin/AdminTransactionsPage').then((m) => ({ default: m.AdminTransactionsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminNotificationsPage = lazy(() =>
  import('@/pages/admin/AdminNotificationsPage').then((m) => ({
    default: m.AdminNotificationsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <LoadingSpinner size="lg" label="Loading Sahulat view..." />
    </div>
  );
}

function CustomerDashboardRoutes() {
  const { unreadCount } = useNotifications();
  const navItems: DashboardNavItem[] = [
    { label: 'Overview', to: '/customer', end: true, icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { label: 'Browse Services', to: '/customer/services', icon: <Compass className="h-4.5 w-4.5" /> },
    { label: 'Book Service', to: '/customer/book', icon: <PlusCircle className="h-4.5 w-4.5" /> },
    { label: 'My Bookings', to: '/customer/bookings', icon: <CalendarCheck className="h-4.5 w-4.5" /> },
    { label: 'Booking History', to: '/customer/history', icon: <History className="h-4.5 w-4.5" /> },
    { label: 'Wallet', to: '/customer/wallet', icon: <Wallet className="h-4.5 w-4.5" /> },
    { label: 'Transactions', to: '/customer/transactions', icon: <CreditCard className="h-4.5 w-4.5" /> },
    {
      label: 'Notifications',
      to: '/customer/notifications',
      icon: <Bell className="h-4.5 w-4.5" />,
      badgeCount: unreadCount,
    },
    { label: 'Reviews & Ratings', to: '/customer/reviews', icon: <Star className="h-4.5 w-4.5" /> },
    { label: 'Profile Settings', to: '/customer/settings', icon: <Settings className="h-4.5 w-4.5" /> },
  ];

  return (
    <Routes>
      <Route
        element={
          <DashboardLayout
            role="customer"
            navItems={navItems}
            notificationsPath="/customer/notifications"
            settingsPath="/customer/settings"
          />
        }
      >
        <Route index element={<CustomerOverviewPage />} />
        <Route path="services" element={<CustomerBrowseServicesPage />} />
        <Route path="book" element={<CustomerBookPage />} />
        <Route path="book/:serviceId" element={<CustomerBookPage />} />
        <Route path="bookings" element={<MyBookingsPage />} />
        <Route path="bookings/:id" element={<BookingDetailsPage />} />
        <Route path="history" element={<BookingHistoryPage />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="notifications" element={<CustomerNotificationsPage />} />
        <Route path="reviews" element={<CustomerReviewsPage />} />
        <Route path="settings" element={<CustomerSettingsPage />} />
        <Route path="*" element={<Navigate to="/customer" replace />} />
      </Route>
    </Routes>
  );
}

function ProviderDashboardRoutes() {
  const { sessionMode } = useAuth();
  const { unreadCount } = useNotifications();
  const [livePendingCount, setLivePendingCount] = useState(0);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    bookingsApi
      .getProviderBookings({ status: 'Pending', limit: 1 })
      .then((res) => {
        if (active) setLivePendingCount(res.total);
      })
      .catch(() => {
        if (active) setLivePendingCount(0);
      });
    return () => {
      active = false;
    };
  }, [sessionMode, unreadCount]);

  const pendingRequestsCount =
    sessionMode === 'demo_preview'
      ? DEMO_BOOKINGS.filter((b) => b.providerId === 'prov_tariq' && b.status === 'Pending').length
      : livePendingCount;
  const navItems: DashboardNavItem[] = [
    { label: 'Overview', to: '/provider', end: true, icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { label: 'My Services', to: '/provider/services', icon: <Wrench className="h-4.5 w-4.5" /> },
    { label: 'Availability', to: '/provider/availability', icon: <CalendarClock className="h-4.5 w-4.5" /> },
    {
      label: 'Booking Requests',
      to: '/provider/requests',
      icon: <Clock className="h-4.5 w-4.5" />,
      badgeCount: pendingRequestsCount,
    },
    { label: 'Active Bookings', to: '/provider/active', icon: <Briefcase className="h-4.5 w-4.5" /> },
    { label: 'Booking History', to: '/provider/history', icon: <History className="h-4.5 w-4.5" /> },
    { label: 'Earnings', to: '/provider/earnings', icon: <Wallet className="h-4.5 w-4.5" /> },
    { label: 'Reviews', to: '/provider/reviews', icon: <Star className="h-4.5 w-4.5" /> },
    {
      label: 'Notifications',
      to: '/provider/notifications',
      icon: <Bell className="h-4.5 w-4.5" />,
      badgeCount: unreadCount,
    },
    { label: 'Profile Settings', to: '/provider/settings', icon: <Settings className="h-4.5 w-4.5" /> },
  ];

  return (
    <Routes>
      <Route
        element={
          <DashboardLayout
            role="provider"
            navItems={navItems}
            notificationsPath="/provider/notifications"
            settingsPath="/provider/settings"
          />
        }
      >
        <Route index element={<ProviderOverviewPage />} />
        <Route path="services" element={<ProviderServicesPage />} />
        <Route path="availability" element={<ProviderAvailabilityPage />} />
        <Route path="requests" element={<ProviderBookingRequestsPage />} />
        <Route path="active" element={<ProviderActiveBookingsPage />} />
        <Route path="history" element={<ProviderHistoryPage />} />
        <Route path="earnings" element={<ProviderEarningsPage />} />
        <Route path="reviews" element={<ProviderReviewsPage />} />
        <Route path="notifications" element={<ProviderNotificationsPage />} />
        <Route path="settings" element={<ProviderSettingsPage />} />
        <Route path="*" element={<Navigate to="/provider" replace />} />
      </Route>
    </Routes>
  );
}

function AdminDashboardRoutes() {
  const { sessionMode } = useAuth();
  const { unreadCount } = useNotifications();
  const [livePendingVerCount, setLivePendingVerCount] = useState(0);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getOverview()
      .then((res) => {
        if (active) setLivePendingVerCount(res.stats.pendingVerifications);
      })
      .catch(() => {
        if (active) setLivePendingVerCount(0);
      });
    return () => {
      active = false;
    };
  }, [sessionMode, unreadCount]);

  const pendingVerificationCount =
    sessionMode === 'demo_preview'
      ? DEMO_VERIFICATION_QUEUE.filter((v) => v.status === 'pending').length
      : livePendingVerCount;
  const navItems: DashboardNavItem[] = [
    { label: 'Overview', to: '/admin', end: true, icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { label: 'Customers', to: '/admin/customers', icon: <Users className="h-4.5 w-4.5" /> },
    { label: 'Providers', to: '/admin/providers', icon: <UserCheck className="h-4.5 w-4.5" /> },
    {
      label: 'Provider Verification',
      to: '/admin/verification',
      icon: <BadgeCheck className="h-4.5 w-4.5" />,
      badgeCount: pendingVerificationCount,
    },
    { label: 'Services Management', to: '/admin/services', icon: <Wrench className="h-4.5 w-4.5" /> },
    { label: 'Bookings Management', to: '/admin/bookings', icon: <ClipboardList className="h-4.5 w-4.5" /> },
    { label: 'Wallet & Transactions', to: '/admin/transactions', icon: <CreditCard className="h-4.5 w-4.5" /> },
    { label: 'Reports & Analytics', to: '/admin/analytics', icon: <BarChart3 className="h-4.5 w-4.5" /> },
    {
      label: 'Notifications',
      to: '/admin/notifications',
      icon: <Bell className="h-4.5 w-4.5" />,
      badgeCount: unreadCount,
    },
    { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4.5 w-4.5" /> },
  ];

  return (
    <Routes>
      <Route
        element={
          <DashboardLayout
            role="admin"
            navItems={navItems}
            notificationsPath="/admin/notifications"
            settingsPath="/admin/settings"
          />
        }
      >
        <Route index element={<AdminOverviewPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="providers" element={<AdminProvidersPage />} />
        <Route path="verification" element={<AdminVerificationPage />} />
        <Route path="services" element={<AdminServicesPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="transactions" element={<AdminTransactionsPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public Website Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesDiscoveryPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/providers/:id" element={<ProviderProfilePage />} />
          <Route path="/track" element={<PublicTrackPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Customer Protected Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route path="/customer/*" element={<CustomerDashboardRoutes />} />
        </Route>

        {/* Provider Protected Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['provider']} />}>
          <Route path="/provider/*" element={<ProviderDashboardRoutes />} />
        </Route>

        {/* Admin Protected Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/*" element={<AdminDashboardRoutes />} />
        </Route>

        {/* Fallback */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
