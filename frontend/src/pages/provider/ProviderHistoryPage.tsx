import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { BookingStatusBadge } from '@/components/common/BookingStatus';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Card } from '@/components/ui/Card';
import { Table, type TableColumn } from '@/components/ui/Table';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { Booking } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

export function ProviderHistoryPage() {
  const { sessionMode } = useAuth();
  const [search, setSearch] = useState('');
  const [apiBookings, setApiBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    bookingsApi
      .getProviderBookings({ limit: 100 })
      .then((res) => {
        if (active) setApiBookings(res.items);
      })
      .catch(() => {
        if (active) setApiBookings([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const pastJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const source =
      sessionMode === 'demo_preview'
        ? DEMO_BOOKINGS.filter((b) => b.providerId === 'prov_tariq')
        : apiBookings;
    return source.filter(
      (b) =>
        ['Completed', 'Rejected', 'Cancelled'].includes(b.status) &&
        (!q ||
          `${b.referenceCode} ${b.serviceTitle} ${b.customerName} ${b.area}`
            .toLowerCase()
            .includes(q))
    );
  }, [sessionMode, apiBookings, search]);

  const columns: TableColumn<Booking>[] = [
    {
      key: 'ref',
      header: 'Booking ID',
      render: (b) => (
        <div className="space-y-1">
          <span className="font-mono text-xs font-bold text-[#0D7A57]">{b.referenceCode}</span>
          <div>
            <Link
              to={`/track?ref=${b.referenceCode}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#5C6963] hover:text-[#0C2E24]"
            >
              Track <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      ),
    },
    {
      key: 'job',
      header: 'Service & Customer',
      render: (b) => (
        <div className="flex items-center gap-3">
          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E2DDD1] bg-[#EFEAE0]">
            <ServiceVisual
              categoryName={b.categoryName}
              alt={b.serviceTitle}
              className="h-full w-full"
            />
          </div>
          <div>
            <p className="font-semibold text-[#141C19]">{b.serviceTitle}</p>
            <p className="text-xs text-[#5C6963]">
              {b.customerName} · {b.area}, {b.city} ·{' '}
              <Link
                to={`/providers/${b.providerId}`}
                className="underline decoration-[#E2DDD1] hover:text-[#0D7A57]"
              >
                {b.providerName}
              </Link>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date & Arrival',
      render: (b) => (
        <div className="text-xs">
          <p className="font-medium text-[#141C19]">{formatDate(b.scheduledDate)}</p>
          <p className="text-[#5C6963]">{b.timeSlot}</p>
        </div>
      ),
    },
    {
      key: 'payout',
      header: 'Total Value',
      align: 'right',
      render: (b) => <span className="font-mono font-bold">{formatPKR(b.totalAmount)}</span>,
    },
    {
      key: 'status',
      header: 'Outcome',
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job History"
        subtitle="Past completed, declined, and cancelled appointments."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Booking History' }]}
      />

      <Card padding="sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference code, service, or neighborhood..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
      </Card>

      <Table columns={columns} data={pastJobs} getRowKey={(b) => b.id} />
    </div>
  );
}
