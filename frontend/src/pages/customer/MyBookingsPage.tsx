import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Plus } from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { Booking, BookingStatus } from '@/types';
import { cn } from '@/utils/cn';

const ACTIVE_TABS: Array<'All' | Extract<BookingStatus, 'Pending' | 'Accepted' | 'In Progress'>> = [
  'All',
  'Pending',
  'Accepted',
  'In Progress',
];

export function MyBookingsPage() {
  const { user, sessionMode } = useAuth();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<(typeof ACTIVE_TABS)[number]>('All');
  const [apiBookings, setApiBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(sessionMode !== 'demo_preview');

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    bookingsApi
      .getMyBookings({ limit: 50 })
      .then((res) => {
        if (!active) return;
        setApiBookings(res.items);
      })
      .catch(() => {
        if (!active) return;
        setApiBookings([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const targetCustomerId =
    user?.id && DEMO_BOOKINGS.some((b) => b.customerId === user.id) ? user.id : 'usr_cust_01';

  const activeBookings = useMemo(() => {
    const source =
      sessionMode === 'demo_preview'
        ? DEMO_BOOKINGS.filter((b) => b.customerId === targetCustomerId)
        : apiBookings;
    const mine = source.filter((b) =>
      ['Pending', 'Accepted', 'In Progress'].includes(b.status)
    );
    if (statusFilter === 'All') return mine;
    return mine.filter((b) => b.status === statusFilter);
  }, [sessionMode, apiBookings, statusFilter, targetCustomerId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Active Bookings"
        subtitle="Track live status updates, view scheduled arrival slots, and manage payments."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'My Bookings' }]}
        actions={
          <Button onClick={() => navigate('/customer/book')} leftIcon={<Plus className="h-4 w-4" />}>
            Book Service
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {ACTIVE_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer',
              statusFilter === tab
                ? 'bg-[#0C2E24] text-[#C7DE8A]'
                : 'border border-[#D9D3C4] bg-[#FDFCF8] text-[#5C6963] hover:text-[#141C19]'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner label="Loading your bookings..." />
        </div>
      ) : activeBookings.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-7 w-7" />}
          title="No active bookings in this view"
          description="Ready to schedule AC servicing, plumbing, or home cleaning? Start a quick booking."
          action={<Button onClick={() => navigate('/customer/book')}>Book a Service</Button>}
        />
      ) : (
        <div className="space-y-4">
          {activeBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              rolePerspective="customer"
              detailsPath={`/customer/bookings/${booking.id}`}
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/customer/bookings/${booking.id}`)}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Open Details
                </Button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
