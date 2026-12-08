import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { BookingCard } from '@/components/booking/BookingCard';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { ApiErrorPayload, Booking } from '@/types';

export function ProviderBookingRequestsPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [requests, setRequests] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_BOOKINGS.filter((b) => b.providerId === 'prov_tariq' && b.status === 'Pending')
      : []
  );
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    bookingsApi
      .getProviderBookings({ status: 'Pending', limit: 50 })
      .then((res) => {
        if (active) setRequests(res.items);
      })
      .catch(() => {
        if (active) setRequests([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const handleDecision = async (
    booking: Booking,
    decision: 'Accepted' | 'Rejected',
    note?: string
  ) => {
    setBusyId(booking.id);
    try {
      if (sessionMode === 'demo_preview') {
        setRequests((prev) => prev.filter((r) => r.id !== booking.id));
        showToast({
          title: `Request ${decision} (UI Preview)`,
          description: `${booking.referenceCode} moved in local preview state.`,
          variant: 'info',
        });
        setRejectTarget(null);
        setRejectReason('');
        return;
      }
      await bookingsApi.updateBookingStatus(booking.id, decision, note);
      setRequests((prev) => prev.filter((r) => r.id !== booking.id));
      showToast({ title: `Booking ${decision}`, variant: 'success' });
      setRejectTarget(null);
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Action failed', description: apiErr.message, variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Booking Requests"
        subtitle="Review incoming customer appointments and respond before slots expire."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Booking Requests' }]}
      />

      {requests.length === 0 ? (
        <EmptyState
          title="No pending booking requests"
          description="New customer requests matching your availability will appear here in real time."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <BookingCard
              key={req.id}
              booking={req}
              rolePerspective="provider"
              actions={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRejectTarget(req)}
                    disabled={busyId === req.id}
                    leftIcon={<X className="h-4 w-4 text-red-600" />}
                    className="text-red-700 border-red-200 hover:bg-red-50"
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    isLoading={busyId === req.id}
                    onClick={() => void handleDecision(req, 'Accepted')}
                    leftIcon={<Check className="h-4 w-4" />}
                  >
                    Accept
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Decline ${rejectTarget?.referenceCode || ''}`}
        subtitle="Provide a brief reason so the customer can rebook promptly."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
              Keep Request
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={busyId === rejectTarget?.id}
              onClick={() =>
                rejectTarget &&
                void handleDecision(
                  rejectTarget,
                  'Rejected',
                  rejectReason.trim() || 'Schedule conflict'
                )
              }
            >
              Confirm Decline
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Equipment maintenance during this time window..."
          className="w-full rounded-xl border border-[#D9D3C4] p-3 text-sm focus:border-[#0D7A57] focus:outline-none"
        />
      </Modal>
    </div>
  );
}
