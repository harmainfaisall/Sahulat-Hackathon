import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Banknote,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Users,
  UserCheck,
  XCircle,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  DEMO_ADMIN_STATS,
  DEMO_BOOKINGS,
  DEMO_VERIFICATION_QUEUE,
} from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { adminApi, type AdminOverviewStats } from '@/services/api/adminApi';
import type { Booking, VerificationRequestRecord } from '@/types';
import { formatPKR } from '@/utils/format';

const CITY_VOLUME = [
  { city: 'Lahore', bookings: 4820, pct: 39 },
  { city: 'Karachi', bookings: 3940, pct: 32 },
  { city: 'Islamabad', bookings: 2150, pct: 17 },
  { city: 'Rawalpindi', bookings: 980, pct: 8 },
  { city: 'Faisalabad', bookings: 600, pct: 4 },
];

export function AdminOverviewPage() {
  const { sessionMode } = useAuth();
  const [stats, setStats] = useState<AdminOverviewStats>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_ADMIN_STATS
      : {
          totalCustomers: 0,
          totalProviders: 0,
          verifiedProviders: 0,
          pendingVerifications: 0,
          totalBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          platformRevenue: 0,
        }
  );
  const [cityVolume, setCityVolume] = useState(() =>
    sessionMode === 'demo_preview' ? CITY_VOLUME : []
  );
  const [recentBookings, setRecentBookings] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_BOOKINGS.slice(0, 3) : []
  );
  const [verificationQueue, setVerificationQueue] = useState<VerificationRequestRecord[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_VERIFICATION_QUEUE : []
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([adminApi.getOverview(), adminApi.getVerificationQueue('pending')])
      .then(([ovRes, verRes]) => {
        if (!active) return;
        setStats(ovRes.stats);
        setCityVolume(ovRes.cityVolume || []);
        setRecentBookings(ovRes.recentBookings || []);
        setVerificationQueue(verRes.requests || []);
      })
      .catch(() => {
        // Keep zeroed state
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const vettedPct =
    stats.totalProviders > 0 ? Math.round((stats.verifiedProviders / stats.totalProviders) * 100) : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Platform Operations Overview"
        subtitle="Executive telemetry across verification queues, regional demand, and marketplace revenue."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Overview' }]}
      />

      {/* Community & Vetting Group */}
      <section className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5C6963]">
          Community & Verification Health
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Customers"
            value={stats.totalCustomers.toLocaleString()}
            trend="+11% mo"
            icon={<Users className="h-4.5 w-4.5" />}
            accent="royal"
          />
          <StatCard
            label="Total Providers"
            value={stats.totalProviders.toLocaleString()}
            icon={<UserCheck className="h-4.5 w-4.5" />}
            accent="forest"
          />
          <StatCard
            label="Verified Providers"
            value={stats.verifiedProviders.toLocaleString()}
            subtext={`${vettedPct}% vetted`}
            icon={<BadgeCheck className="h-4.5 w-4.5" />}
            accent="emerald"
          />
          <StatCard
            label="Pending Verifications"
            value={stats.pendingVerifications}
            subtext="Requires admin review"
            icon={<Clock className="h-4.5 w-4.5" />}
            accent="gold"
          />
        </div>
      </section>

      {/* Execution & Revenue Group */}
      <section className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5C6963]">
          Booking Volume & Financial Yield
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Bookings"
            value={stats.totalBookings.toLocaleString()}
            icon={<CalendarCheck className="h-4.5 w-4.5" />}
            accent="emerald"
          />
          <StatCard
            label="Completed Bookings"
            value={stats.completedBookings.toLocaleString()}
            trend="86.8% rate"
            icon={<CheckCircle2 className="h-4.5 w-4.5" />}
            accent="forest"
          />
          <StatCard
            label="Cancelled Bookings"
            value={stats.cancelledBookings.toLocaleString()}
            subtext="4.9% cancel rate"
            icon={<XCircle className="h-4.5 w-4.5" />}
            accent="gold"
          />
          <StatCard
            label="Platform Revenue"
            value={formatPKR(stats.platformRevenue)}
            trend="+18.4% mo"
            icon={<Banknote className="h-4.5 w-4.5" />}
            accent="royal"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Verification Priority Queue */}
        <Card padding="lg" className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#141C19]">
                Pending Verification Queue
              </h2>
              <p className="text-xs text-[#5C6963]">
                CNIC and trade certificate applications awaiting approval.
              </p>
            </div>
            <Link
              to="/admin/verification"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0C2E24] hover:underline"
            >
              Review queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {verificationQueue.slice(0, 4).map((req) => (
              <Link
                key={req.id}
                to="/admin/verification"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-4 hover:border-[#0C2E24]/40 hover:bg-white transition-all"
              >
                <div>
                  <p className="font-bold text-sm text-[#141C19]">{req.providerName}</p>
                  <p className="text-xs text-[#5C6963]">
                    {req.primaryCategory} · {req.city} · {req.experienceYears} yrs exp
                  </p>
                  <p className="font-mono text-[11px] text-[#5C6963] mt-0.5">
                    CNIC: {req.cnicMasked}
                  </p>
                </div>
                <Badge variant="warning">Pending</Badge>
              </Link>
            ))}
          </div>
        </Card>

        {/* Regional Demand Distribution */}
        <Card variant="stone" padding="lg" className="lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#141C19]">City Booking Volume</h2>
              <p className="text-xs text-[#5C6963]">Regional marketplace share across Pakistan</p>
            </div>
            <BarChart3 className="h-5 w-5 text-[#0C2E24]" />
          </div>

          <div className="space-y-4 pt-1">
            {cityVolume.map((row) => (
              <div key={row.city} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#141C19]">{row.city}</span>
                  <span className="font-mono text-[#5C6963]">
                    {row.bookings.toLocaleString()} ({row.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#FDFCF8] overflow-hidden border border-[#DCD5C5]">
                  <div
                    style={{ width: `${row.pct}%` }}
                    className="h-full rounded-full bg-[#0C2E24]"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Live Marketplace Feed */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-2xl text-[#141C19]">
            Recent Marketplace Bookings
          </h2>
          <Link to="/admin/bookings" className="text-xs font-bold text-[#0C2E24] hover:underline">
            View all bookings →
          </Link>
        </div>
        <div className="space-y-4">
          {recentBookings.slice(0, 3).map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              rolePerspective="admin"
              detailsPath="/admin/bookings"
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
