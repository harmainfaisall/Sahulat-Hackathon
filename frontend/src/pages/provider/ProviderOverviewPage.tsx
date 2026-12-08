import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Star,
  Wallet,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { StatCard } from '@/components/common/StatCard';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_BOOKINGS, DEMO_PROVIDERS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { bookingsApi } from '@/services/api/bookingsApi';
import { providersApi } from '@/services/api/providersApi';
import type { Booking, ProviderProfile } from '@/types';
import { formatPKR } from '@/utils/format';

const WEEKLY_EARNINGS = [
  { day: 'Mon', pkr: 5600 },
  { day: 'Tue', pkr: 8400 },
  { day: 'Wed', pkr: 4200 },
  { day: 'Thu', pkr: 11200 },
  { day: 'Fri', pkr: 7000 },
  { day: 'Sat', pkr: 14500 },
  { day: 'Sun', pkr: 2800 },
];

export function ProviderOverviewPage() {
  const navigate = useNavigate();
  const { user, sessionMode } = useAuth();

  const [profile, setProfile] = useState<ProviderProfile>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_PROVIDERS[0]
      : {
          ...DEMO_PROVIDERS[0],
          id: user?.id || 'me',
          userId: user?.id || 'me',
          fullName: user?.fullName || 'Provider',
          city: user?.city || 'Lahore',
          verificationStatus: user?.verificationStatus || 'pending',
          completedJobs: 0,
          rating: 5,
          reviewsCount: 0,
          serviceAreas: user?.area ? [user.area] : [],
        }
  );
  const [providerBookings, setProviderBookings] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_BOOKINGS.filter((b) => b.providerId === DEMO_PROVIDERS[0].id)
      : []
  );
  const [thirtyDayRevenue, setThirtyDayRevenue] = useState<number>(() =>
    sessionMode === 'demo_preview' ? 184500 : 0
  );
  const [weeklyEarnings, setWeeklyEarnings] = useState(() =>
    sessionMode === 'demo_preview'
      ? WEEKLY_EARNINGS
      : WEEKLY_EARNINGS.map((d) => ({ ...d, pkr: 0 }))
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([
      providersApi.getMyProfile(),
      bookingsApi.getProviderBookings({ limit: 50 }),
      providersApi.getMyEarnings(),
    ])
      .then(([pRes, bkRes, eRes]) => {
        if (!active) return;
        setProfile(pRes.provider);
        setProviderBookings(bkRes.items);
        setThirtyDayRevenue(eRes.earnings.thirtyDayRevenue);
        setWeeklyEarnings(eRes.earnings.weeklyEarnings);
      })
      .catch(() => {
        // Keep clean empty state
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const pendingRequests = providerBookings.filter((b) => b.status === 'Pending');
  const activeJobs = providerBookings.filter((b) =>
    ['Accepted', 'In Progress'].includes(b.status)
  );
  const maxWeek = Math.max(1000, ...weeklyEarnings.map((d) => d.pkr));

  return (
    <div className="space-y-8">
      {/* Provider Studio Executive Hero */}
      <section className="rounded-3xl bg-[#0C2E24] p-6 sm:p-8 text-[#F7F4EC] bg-arch-dark">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Avatar name={profile.fullName} size="xl" verified tone="gold" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={profile.verificationStatus === 'verified' ? 'gold' : 'warning'}
                  icon={<BadgeCheck className="h-3.5 w-3.5" />}
                >
                  {profile.verificationStatus === 'verified'
                    ? 'CNIC & Trade Verified'
                    : `Verification: ${profile.verificationStatus}`}
                </Badge>
                <span className="font-mono text-xs text-[#C7DE8A]">
                  {profile.responseTimeLabel}
                </span>
              </div>
              <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-normal">
                {profile.fullName} — Studio
              </h1>
              <p className="mt-0.5 text-sm text-[#F7F4EC]/75">
                {profile.headline} · Serving {profile.city} ({profile.serviceAreas.slice(0, 3).join(', ')})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button
              variant="outline"
              className="border-white/25 bg-white/10 text-[#F7F4EC] hover:bg-white/20"
              onClick={() => navigate('/provider/availability')}
            >
              Weekly Roster
            </Button>
            <Button variant="lime" onClick={() => navigate('/provider/requests')}>
              Triage Requests ({pendingRequests.length})
            </Button>
          </div>
        </div>
      </section>

      {/* Performance Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Bookings"
          value={profile.completedJobs + activeJobs.length + pendingRequests.length}
          icon={<Briefcase className="h-4.5 w-4.5" />}
          accent="forest"
        />
        <StatCard
          label="Pending Requests"
          value={pendingRequests.length}
          subtext="Awaiting decision"
          icon={<Clock className="h-4.5 w-4.5" />}
          accent="gold"
        />
        <StatCard
          label="Completed Jobs"
          value={profile.completedJobs}
          icon={<CheckCircle2 className="h-4.5 w-4.5" />}
          accent="emerald"
        />
        <StatCard
          label="30-Day Revenue"
          value={formatPKR(thirtyDayRevenue)}
          trend="+14%"
          icon={<Wallet className="h-4.5 w-4.5" />}
          accent="royal"
        />
        <StatCard
          label="Average Rating"
          value={`${profile.rating.toFixed(2)}★`}
          subtext={`${profile.reviewsCount} reviews`}
          icon={<Star className="h-4.5 w-4.5" />}
          accent="gold"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Request & Field Work Queue */}
        <Card padding="lg" className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#141C19]">
                Dispatch & Active Field Queue
              </h2>
              <p className="text-xs text-[#5C6963]">
                Respond swiftly to incoming booking requests and update active job milestones.
              </p>
            </div>
            <Link
              to="/provider/requests"
              className="text-xs font-bold text-[#0C2E24] hover:underline"
            >
              Manage all →
            </Link>
          </div>

          <div className="space-y-4">
            {providerBookings.slice(0, 4).map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                rolePerspective="provider"
                actions={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      navigate(b.status === 'Pending' ? '/provider/requests' : '/provider/active')
                    }
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Open
                  </Button>
                }
              />
            ))}
          </div>
        </Card>

        {/* Weekly Earnings Telemetry */}
        <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#141C19]">
                Weekly Earnings (PKR)
              </h2>
              <TrendingUp className="h-4.5 w-4.5 text-[#0D7A57]" />
            </div>
            <p className="text-xs text-[#5C6963]">7-day net studio revenue before IBFT payout</p>
          </div>

          <div className="flex items-end justify-between gap-2 h-48 pt-4">
            {weeklyEarnings.map((d) => {
              const pct = Math.max(12, Math.round((d.pkr / maxWeek) * 100));
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[10px] font-semibold text-[#5C6963]">
                    {(d.pkr / 1000).toFixed(1)}k
                  </span>
                  <div className="w-full max-w-9 rounded-t-xl bg-[#EFEAE0] h-full flex items-end overflow-hidden">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full rounded-t-xl bg-[#0C2E24] hover:bg-[#0D7A57] transition-colors"
                    />
                  </div>
                  <span className="text-xs font-bold text-[#141C19]">{d.day}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] px-4 py-3 text-xs">
            <span className="flex items-center gap-1.5 text-[#5C6963]">
              <CalendarClock className="h-4 w-4 text-[#0D7A57]" />
              Next Payout Cycle
            </span>
            <span className="font-mono font-bold text-[#141C19]">Friday · IBFT Transfer</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
