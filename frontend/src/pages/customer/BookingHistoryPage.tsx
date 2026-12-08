import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { BookingStatusBadge } from '@/components/common/BookingStatus';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Card } from '@/components/ui/Card';
import { Table, type TableColumn } from '@/components/ui/Table';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { Booking } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

export function BookingHistoryPage() {
  const { user, sessionMode } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [apiBookings, setApiBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    bookingsApi
      .getMyBookings({ limit: 100 })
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

  const targetCustomerId =
    user?.id && DEMO_BOOKINGS.some((b) => b.customerId === user.id) ? user.id : 'usr_cust_01';

  const history = useMemo(() => {
    const source =
      sessionMode === 'demo_preview'
        ? DEMO_BOOKINGS.filter((b) => b.customerId === targetCustomerId)
        : apiBookings;
    const past = source.filter((b) =>
      ['Completed', 'Cancelled', 'Rejected'].includes(b.status)
    );
    return past.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (
        q &&
        !`${b.referenceCode} ${b.serviceTitle} ${b.providerName} ${b.area} ${b.city}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sessionMode, apiBookings, search, statusFilter, targetCustomerId]);

  const columns: TableColumn<Booking>[] = [
    {
      key: 'ref',
      header: 'Booking ID',
      render: (b) => (
        <div className="space-y-1">
          <Link
            to={`/customer/bookings/${b.id}`}
            className="font-mono text-xs font-bold text-[#0D7A57] hover:underline"
          >
            {b.referenceCode}
          </Link>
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
      key: 'service',
      header: 'Service & Provider',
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
            <Link
              to={`/customer/bookings/${b.id}`}
              className="font-semibold text-[#141C19] hover:text-[#0D7A57]"
            >
              {b.serviceTitle}
            </Link>
            <p className="text-xs text-[#5C6963]">
              <Link to={`/providers/${b.providerId}`} className="hover:text-[#0D7A57] underline decoration-[#E2DDD1]">
                {b.providerName}
              </Link>{' '}
              · {b.area}, {b.city}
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
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (b) => <span className="font-mono font-bold">{formatPKR(b.totalAmount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Booking History"
        subtitle="Archive of completed, cancelled, and rejected appointments."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'Booking History' }]}
      />

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by reference, service, or specialist..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm focus:border-[#0D7A57] focus:outline-none cursor-pointer"
        >
          <option value="all">All Past Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="Rejected">Rejected</option>
        </select>
      </Card>

      {history.length === 0 ? (
        <EmptyState
          title="No historical bookings match"
          description="Try clearing your search or status filter."
        />
      ) : (
        <Table columns={columns} data={history} getRowKey={(b) => b.id} />
      )}
    </div>
  );
}
