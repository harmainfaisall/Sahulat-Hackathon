import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { BookingStatusBadge } from '@/components/common/BookingStatus';
import { NotificationItem } from '@/components/common/NotificationItem';
import { StatCard } from '@/components/common/StatCard';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_BOOKINGS, DEMO_CATEGORIES, DEMO_PROVIDERS, DEMO_WALLET } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { bookingsApi } from '@/services/api/bookingsApi';
import { providersApi } from '@/services/api/providersApi';
import { servicesApi } from '@/services/api/servicesApi';
import { walletApi } from '@/services/api/walletApi';
import type { Booking, ProviderProfile, ServiceCategory, WalletSummary } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

const MONTHLY_BOOKING_SPEND = [
  { month: 'Jul', amount: 3200 },
  { month: 'Aug', amount: 4900 },
  { month: 'Sep', amount: 2800 },
  { month: 'Oct', amount: 6100 },
  { month: 'Nov', amount: 3590 },
  { month: 'Dec', amount: 9750 },
];

export function CustomerOverviewPage() {
  const { user, sessionMode } = useAuth();
  const { notifications, markAsRead } = useNotifications();
  const navigate = useNavigate();

  const targetCustomerId =
    user?.id && DEMO_BOOKINGS.some((b) => b.customerId === user.id) ? user.id : 'usr_cust_01';

  const [apiBookings, setApiBookings] = useState<Booking[]>([]);
  const [walletSummary, setWalletSummary] = useState<WalletSummary>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_WALLET
      : {
          balance: 0,
          pendingBalance: 0,
          totalSpent: 0,
          totalTopUps: 0,
          currency: 'PKR',
          lastUpdated: new Date().toISOString(),
        }
  );
  const [categories, setCategories] = useState<ServiceCategory[]>(DEMO_CATEGORIES);
  const [recommendedProviders, setRecommendedProviders] = useState<ProviderProfile[]>(
    DEMO_PROVIDERS.slice(0, 3)
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([
      bookingsApi.getMyBookings({ limit: 50 }),
      walletApi.getWalletSummary(),
      servicesApi.getCategories(),
      providersApi.getProviders({ verifiedOnly: true, limit: 3 }),
    ])
      .then(([bkRes, wRes, catRes, provRes]) => {
        if (!active) return;
        setApiBookings(bkRes.items);
        setWalletSummary(wRes.wallet);
        if (catRes.categories.length > 0) setCategories(catRes.categories);
        if (provRes.items.length > 0) setRecommendedProviders(provRes.items);
      })
      .catch(() => {
        // Leave empty live state on error
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const myBookings = useMemo(
    () =>
      sessionMode === 'demo_preview'
        ? DEMO_BOOKINGS.filter((b) => b.customerId === targetCustomerId)
        : apiBookings,
    [sessionMode, apiBookings, targetCustomerId]
  );

  const activeBookings = myBookings.filter((b) =>
    ['Pending', 'Accepted', 'In Progress'].includes(b.status)
  );
  const completedBookings = myBookings.filter((b) => b.status === 'Completed');
  const nextAppointment = activeBookings[0];

  const monthlySpendSeries = useMemo(() => {
    if (sessionMode === 'demo_preview') return MONTHLY_BOOKING_SPEND;
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map = new Map(months.map((m) => [m, 0]));
    for (const b of myBookings) {
      if (b.status === 'Cancelled' || b.status === 'Rejected') continue;
      const d = new Date(b.createdAt);
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      if (map.has(label)) map.set(label, (map.get(label) || 0) + b.totalAmount);
    }
    return months.map((month) => ({ month, amount: map.get(month) || 0 }));
  }, [sessionMode, myBookings]);

  const maxSpend = Math.max(1000, ...monthlySpendSeries.map((m) => m.amount));

  return (
    <div className="space-y-8">
      {/* Personalized Urban Concierge Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[#DDD7C8] bg-[#EFEAE0] p-6 sm:p-8 bg-arch-lattice">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0D7A57]">
              Personal Residence Concierge · {user?.area || 'DHA Phase 5'}, {user?.city || 'Lahore'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal text-[#141C19] leading-[1.04]">
              Assalam-o-Alaikum,{' '}
              <span className="italic text-[#0C2E24]">
                {user?.fullName?.split(' ')[0] || 'Member'}.
              </span>
            </h1>
            <p className="text-sm text-[#5C6963]">
              Track live arrivals, manage your Sahulat Wallet, or schedule trusted specialists.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="outline" onClick={() => navigate('/customer/wallet')}>
              Top Up Wallet
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate('/customer/book')}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Book Concierge
            </Button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#DCD5C5] pt-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963] mr-1">
            Quick Request:
          </span>
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/customer/services`)}
              className="rounded-full border border-[#D4CEC0] bg-[#FDFCF8] px-3.5 py-1 text-xs font-semibold text-[#141C19] hover:border-[#0C2E24] hover:bg-[#C7DE8A] transition-colors cursor-pointer"
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Bookings"
          value={myBookings.length}
          subtext="All household orders"
          icon={<CalendarCheck className="h-4.5 w-4.5" />}
          accent="emerald"
        />
        <StatCard
          label="Active Appointments"
          value={activeBookings.length}
          subtext="Scheduled & in progress"
          icon={<Clock className="h-4.5 w-4.5" />}
          accent="royal"
        />
        <StatCard
          label="Completed Visits"
          value={completedBookings.length}
          subtext="Verified order history"
          icon={<CheckCircle2 className="h-4.5 w-4.5" />}
          accent="forest"
        />
        <StatCard
          label="Wallet Balance"
          value={formatPKR(walletSummary.balance)}
          subtext="Escrow-ready PKR"
          icon={<Wallet className="h-4.5 w-4.5" />}
          accent="gold"
          trend="Active"
        />
      </div>

      {/* Main Split: Featured Upcoming Appointment + Timeline vs Wallet + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Featured Upcoming Booking Card */}
          {nextAppointment && (
            <Card variant="forest" padding="lg" className="bg-arch-dark space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C7DE8A]" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C7DE8A]">
                    Upcoming Featured Visit
                  </span>
                </div>
                <span className="rounded-full bg-[#C7DE8A] px-3 py-0.5 font-mono text-[11px] font-bold text-[#141C19]">
                  {nextAppointment.status}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="h-24 w-full sm:w-32 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#0A261D]">
                  <ServiceVisual
                    categoryName={nextAppointment.categoryName}
                    alt={nextAppointment.serviceTitle}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-xs text-[#F7F4EC]/70">
                    {nextAppointment.referenceCode} · {formatPKR(nextAppointment.totalAmount)}
                  </p>
                  <h2 className="mt-1 font-editorial text-3xl text-[#F7F4EC]">
                    {nextAppointment.serviceTitle}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#F7F4EC]/85 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C7DE8A]" />
                    <span>
                      {nextAppointment.addressLine}, {nextAppointment.area}, {nextAppointment.city} ·{' '}
                      {formatDate(nextAppointment.scheduledDate)} ({nextAppointment.timeSlot})
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/8 p-4 border border-white/10">
                <div className="flex items-center gap-3">
                  <Avatar name={nextAppointment.providerName} verified tone="gold" size="md" />
                  <div>
                    <Link
                      to={`/providers/${nextAppointment.providerId}`}
                      className="text-sm font-bold text-[#F7F4EC] hover:text-[#C7DE8A] transition-colors"
                    >
                      {nextAppointment.providerName}
                    </Link>
                    <p className="text-xs text-[#F7F4EC]/70">CNIC-Verified Specialist</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/track?ref=${nextAppointment.referenceCode}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 px-3 text-xs font-semibold text-[#F7F4EC] hover:border-[#C7DE8A] hover:text-[#C7DE8A] transition-colors"
                  >
                    Live Track
                  </Link>
                  <Button
                    variant="lime"
                    size="sm"
                    onClick={() => navigate(`/customer/bookings/${nextAppointment.id}`)}
                    rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                  >
                    Inspect Timeline
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Distinctive Booking Activity Timeline */}
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl text-[#141C19]">
                  Booking Activity Ledger
                </h2>
                <p className="text-xs text-[#5C6963]">
                  Recent updates across your active and past visits
                </p>
              </div>
              <Link
                to="/customer/bookings"
                className="text-xs font-bold text-[#0C2E24] hover:underline"
              >
                All bookings →
              </Link>
            </div>

            <ol className="relative space-y-4 border-l border-[#D8D1C2] ml-2.5 pl-6">
              {myBookings.slice(0, 4).map((b) => (
                <li key={b.id} className="relative">
                  <span className="absolute -left-[29px] top-2 h-3 w-3 rounded-full bg-[#0C2E24] ring-4 ring-[#FDFCF8]" />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-4 hover:border-[#0C2E24]/40 hover:bg-white transition-all">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD1] bg-[#EFEAE0]">
                        <ServiceVisual
                          categoryName={b.categoryName}
                          alt={b.serviceTitle}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0D7A57]">
                            {b.referenceCode}
                          </span>
                          <BookingStatusBadge status={b.status} />
                        </div>
                        <Link
                          to={`/customer/bookings/${b.id}`}
                          className="block font-bold text-sm text-[#141C19] hover:text-[#0D7A57] truncate"
                        >
                          {b.serviceTitle}
                        </Link>
                        <p className="text-xs text-[#5C6963]">
                          <Link
                            to={`/providers/${b.providerId}`}
                            className="font-semibold text-[#141C19] hover:text-[#0D7A57]"
                          >
                            {b.providerName}
                          </Link>{' '}
                          · {b.area}, {b.city} · {formatDate(b.scheduledDate)} · {b.timeSlot}
                        </p>
                      </div>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#141C19]">
                        {formatPKR(b.totalAmount)}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-bold">
                        <Link
                          to={`/track?ref=${b.referenceCode}`}
                          className="text-[#0D7A57] hover:underline"
                        >
                          Track
                        </Link>
                        <Link
                          to={`/customer/bookings/${b.id}`}
                          className="text-[#0C2E24] inline-flex items-center gap-0.5 hover:underline"
                        >
                          Open <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Right Column: Wallet Visualization + Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <Card padding="lg" className="space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C6963]">
                  Sahulat Wallet · PKR
                </p>
                <p className="mt-1 font-editorial text-4xl text-[#141C19]">
                  {formatPKR(walletSummary.balance)}
                </p>
              </div>
              <Button size="sm" variant="lime" onClick={() => navigate('/customer/wallet')}>
                Add Funds
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] text-xs">
              <div>
                <span className="text-[#5C6963]">Escrow Held</span>
                <p className="font-mono font-bold text-[#141C19] mt-0.5">
                  {formatPKR(walletSummary.pendingBalance)}
                </p>
              </div>
              <div>
                <span className="text-[#5C6963]">6-Mo Total Spent</span>
                <p className="font-mono font-bold text-[#0D7A57] mt-0.5">
                  {formatPKR(walletSummary.totalSpent)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
                6-Month Spend Trajectory
              </p>
              <div className="flex items-end justify-between gap-2 h-32">
                {monthlySpendSeries.map((item) => {
                  const pct = Math.max(14, Math.round((item.amount / maxSpend) * 100));
                  return (
                    <div
                      key={item.month}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span className="font-mono text-[10px] text-[#5C6963]">
                        {(item.amount / 1000).toFixed(1)}k
                      </span>
                      <div className="w-full max-w-8 rounded-t-xl bg-[#EFEAE0] h-full flex items-end overflow-hidden">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t-xl bg-[#0C2E24] hover:bg-[#0D7A57] transition-colors"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-[#141C19]">{item.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#0D7A57]" />
                <h2 className="font-editorial text-xl text-[#141C19]">Concierge Alerts</h2>
              </div>
              <Link
                to="/customer/notifications"
                className="text-xs font-bold text-[#0C2E24] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="space-y-1.5">
              {notifications.slice(0, 3).map((item) => (
                <NotificationItem
                  key={item.id}
                  notification={item}
                  compact
                  onClick={(clicked) => {
                    void markAsRead(clicked.id);
                    if (clicked.actionPath) navigate(clicked.actionPath);
                  }}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Recommended Specialists */}
      <section className="space-y-4 border-t border-[#E2DDD1] pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-3xl text-[#141C19]">
              Recommended Specialists in {user?.city || 'Your City'}
            </h2>
            <p className="text-xs text-[#5C6963]">Top-rated vetted pros ready for booking.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/customer/services')}>
            Browse Catalog
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recommendedProviders.map((prov) => (
            <ProviderCard
              key={prov.id}
              provider={prov}
              onBook={(p) => navigate(`/customer/book?providerId=${p.id}`)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
