import { useEffect, useState } from 'react';
import { CheckCircle2, Hammer } from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { ApiErrorPayload, Booking } from '@/types';

export function ProviderActiveBookingsPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_BOOKINGS.filter(
          (b) => b.providerId === 'prov_tariq' && ['Accepted', 'In Progress'].includes(b.status)
        )
      : []
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    bookingsApi
      .getProviderBookings({ limit: 50 })
      .then((res) => {
        if (active) {
          setJobs(res.items.filter((b) => ['Accepted', 'In Progress'].includes(b.status)));
        }
      })
      .catch(() => {
        if (active) setJobs([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const advanceJob = async (job: Booking, nextStatus: 'In Progress' | 'Completed') => {
    setBusyId(job.id);
    try {
      if (sessionMode === 'demo_preview') {
        setJobs((prev) =>
          nextStatus === 'Completed'
            ? prev.filter((item) => item.id !== job.id)
            : prev.map((item) => (item.id === job.id ? { ...item, status: nextStatus } : item))
        );
        showToast({
          title: `Job marked ${nextStatus} (UI Preview)`,
          variant: 'info',
        });
        return;
      }
      const res = await bookingsApi.updateBookingStatus(job.id, nextStatus);
      setJobs((prev) =>
        nextStatus === 'Completed'
          ? prev.filter((item) => item.id !== job.id)
          : prev.map((item) => (item.id === job.id ? res.booking : item))
      );
      showToast({ title: `Status updated to ${nextStatus}`, variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Status update failed', description: apiErr.message, variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Active Bookings"
        subtitle="Update live field progress as you arrive and complete customer appointments."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Active Bookings' }]}
      />

      {jobs.length === 0 ? (
        <EmptyState
          title="No active jobs right now"
          description="Accepted requests will appear here until marked completed."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <BookingCard
              key={job.id}
              booking={job}
              rolePerspective="provider"
              actions={
                <>
                  {job.status === 'Accepted' && (
                    <Button
                      size="sm"
                      isLoading={busyId === job.id}
                      onClick={() => void advanceJob(job, 'In Progress')}
                      leftIcon={<Hammer className="h-4 w-4" />}
                    >
                      Start Job
                    </Button>
                  )}
                  {job.status === 'In Progress' && (
                    <Button
                      size="sm"
                      variant="gold"
                      isLoading={busyId === job.id}
                      onClick={() => void advanceJob(job, 'Completed')}
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    >
                      Mark Completed
                    </Button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
