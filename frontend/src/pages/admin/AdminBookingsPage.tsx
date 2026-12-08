import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Eye, Search } from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { BookingStatusBadge, BookingTimeline } from '@/components/common/BookingStatus';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/services/api/adminApi';
import type { Booking } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

export function AdminBookingsPage() {
  const { sessionMode } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_BOOKINGS : []
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const pageSize = 5;

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getAllBookings({ limit: 100 })
      .then((res) => {
        if (active) setBookings(res.items);
      })
      .catch(() => {
        if (active) setBookings([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (
        q &&
        !`${b.referenceCode} ${b.customerName} ${b.providerName} ${b.serviceTitle} ${b.city}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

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
      key: 'parties',
      header: 'Service, Customer & Provider',
      render: (b) => (
        <div className="flex items-center gap-3 text-xs">
          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E2DDD1] bg-[#EFEAE0]">
            <ServiceVisual
              categoryName={b.categoryName}
              alt={b.serviceTitle}
              className="h-full w-full"
            />
          </div>
          <div>
            <p className="font-semibold text-[#141C19]">{b.serviceTitle}</p>
            <p className="text-[#5C6963]">
              {b.customerName} →{' '}
              <Link
                to={`/providers/${b.providerId}`}
                className="font-semibold text-[#141C19] underline decoration-[#E2DDD1] hover:text-[#0D7A57]"
              >
                {b.providerName}
              </Link>{' '}
              · {b.area}, {b.city}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (b) => (
        <div className="text-xs">
          <p className="font-semibold">{formatDate(b.scheduledDate)}</p>
          <p className="text-[#5C6963]">{b.timeSlot}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Total',
      align: 'right',
      render: (b) => <span className="font-mono font-bold">{formatPKR(b.totalAmount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <BookingStatusBadge status={b.status} />,
    },
    {
      key: 'inspect',
      header: '',
      align: 'right',
      render: (b) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedBooking(b)}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings Oversight"
        subtitle="Monitor platform-wide booking lifecycles, escalations, and schedules."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Bookings Management' }]}
      />

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference code, customer, provider, or city..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Rejected">Rejected</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </Card>

      <Table columns={columns} data={paginated} getRowKey={(b) => b.id} />

      <Pagination
        currentPage={page}
        totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={selectedBooking?.referenceCode || ''}
        subtitle={selectedBooking?.serviceTitle}
        size="lg"
      >
        {selectedBooking && (
          <div className="space-y-5">
            <BookingCard booking={selectedBooking} rolePerspective="admin" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F7F4EC] p-4 border border-[#E2DDD1] text-xs">
              <div>
                <p className="text-[#5C6963]">Customer Contact</p>
                <p className="font-bold text-[#141C19]">{selectedBooking.customerName}</p>
                <p className="text-[#5C6963]">{selectedBooking.customerPhone}</p>
              </div>
              <div>
                <p className="text-[#5C6963]">Payment & Platform Fee</p>
                <p className="font-semibold text-[#141C19]">
                  {selectedBooking.paymentMethod.replace(/_/g, ' ').toUpperCase()} ·{' '}
                  {selectedBooking.paymentStatus.toUpperCase()}
                </p>
                <p className="font-mono text-[#0D7A57]">
                  Concierge Fee: {formatPKR(selectedBooking.platformFee)}
                </p>
              </div>
            </div>
            <BookingTimeline
              currentStatus={selectedBooking.status}
              timeline={selectedBooking.timeline}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
