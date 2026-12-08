import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  Wallet,
  XCircle,
} from 'lucide-react';
import { BookingStatusBadge, BookingTimeline } from '@/components/common/BookingStatus';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/hooks/useToast';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import { paymentsApi } from '@/services/api/paymentsApi';
import type { ApiErrorPayload, Booking } from '@/types';
import { formatDate, formatPKR, generateIdempotencyKey } from '@/utils/format';

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [booking, setBooking] = useState<Booking | undefined>(() =>
    DEMO_BOOKINGS.find((b) => b.id === id)
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Maintain a single idempotency key per pending payment attempt to avoid duplicate charges
  const [paymentIdempotencyKey, setPaymentIdempotencyKey] = useState(() =>
    generateIdempotencyKey('pay')
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    bookingsApi
      .getBookingById(id)
      .then((res) => {
        if (active) setBooking(res.booking);
      })
      .catch(() => {
        if (active) setBooking(DEMO_BOOKINGS.find((b) => b.id === id));
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!booking) {
    return (
      <EmptyState
        title="Booking not found"
        description="This booking record does not exist or could not be loaded."
        action={<Button onClick={() => navigate('/customer/bookings')}>Back to Bookings</Button>}
      />
    );
  }

  const canPayWithWallet =
    booking.paymentMethod === 'wallet' &&
    booking.paymentStatus === 'pending' &&
    ['Pending', 'Accepted', 'In Progress'].includes(booking.status);

  const canCancel = ['Pending', 'Accepted'].includes(booking.status);
  const canReview = booking.status === 'Completed' && !booking.hasReview;

  const handleWalletPay = async () => {
    if (isPaying) return;
    setIsPaying(true);
    setActionError(null);
    try {
      const result = await paymentsApi.payWithWallet(
        { bookingId: booking.id, amount: booking.totalAmount },
        paymentIdempotencyKey
      );
      setBooking(result.booking);
      setPaymentIdempotencyKey(generateIdempotencyKey('pay'));
      showToast({
        title: 'Wallet payment processed',
        description: `${formatPKR(booking.totalAmount)} settled safely.`,
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setActionError(
        apiErr.message ||
          'Wallet payment could not be completed. No funds were deducted.'
      );
    } finally {
      setIsPaying(false);
    }
  };

  const handleCancelBooking = async () => {
    if (isCancelling) return;
    setIsCancelling(true);
    setActionError(null);
    try {
      const res = await bookingsApi.cancelBooking(booking.id, 'Cancelled by customer');
      setBooking(res.booking);
      setCancelModalOpen(false);
      showToast({ title: 'Booking cancelled', variant: 'info' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setCancelModalOpen(false);
      setActionError(apiErr.message || 'Unable to cancel booking without live backend API.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewComment.trim() || isSubmittingReview) return;
    setIsSubmittingReview(true);
    setActionError(null);
    try {
      await bookingsApi.submitReview(booking.id, { rating, comment: reviewComment.trim() });
      setBooking((prev) => (prev ? { ...prev, hasReview: true } : prev));
      setReviewModalOpen(false);
      showToast({ title: 'Review submitted', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setReviewModalOpen(false);
      setActionError(apiErr.message || 'Unable to save review without live backend API.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={booking.serviceTitle}
        subtitle={`Booking Reference: ${booking.referenceCode}`}
        breadcrumbs={[
          { label: 'Customer', to: '/customer' },
          { label: 'Bookings', to: '/customer/bookings' },
          { label: booking.referenceCode },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/customer/bookings')}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
        }
      />

      {actionError && (
        <ErrorState
          title="Backend Connection Required"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card className="overflow-hidden p-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5">
              <div className="h-24 w-full sm:w-36 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD1] bg-[#EFEAE0]">
                <ServiceVisual
                  categoryName={booking.categoryName}
                  alt={booking.serviceTitle}
                  className="h-full w-full"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="mint">{booking.categoryName}</Badge>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <h2 className="font-editorial text-2xl text-[#141C19]">{booking.serviceTitle}</h2>
                <p className="text-xs text-[#5C6963]">
                  Specialist:{' '}
                  <Link
                    to={`/providers/${booking.providerId}`}
                    className="font-bold text-[#0C2E24] underline decoration-[#E2DDD1] hover:text-[#0D7A57]"
                  >
                    {booking.providerName}
                  </Link>{' '}
                  {booking.providerVerified && '· CNIC Verified'}
                </p>
              </div>
              <Link
                to={`/track?ref=${booking.referenceCode}`}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#EFEAE0] px-4 text-xs font-bold text-[#0C2E24] hover:bg-[#0C2E24] hover:text-[#C7DE8A] transition-colors"
              >
                Public Tracker
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>

          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DDD1] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C6963]">
                  Live Lifecycle Timeline
                </p>
                <p className="text-sm font-semibold text-[#141C19] mt-0.5">
                  Reference:{' '}
                  <span className="font-mono text-[#0D7A57]">{booking.referenceCode}</span>
                </p>
              </div>
              <BookingStatusBadge status={booking.status} />
            </div>

            <BookingTimeline currentStatus={booking.status} timeline={booking.timeline} />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-editorial text-2xl text-[#141C19]">
              Appointment & Location Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1]">
                <Calendar className="h-4.5 w-4.5 text-[#0D7A57] mt-0.5" />
                <div>
                  <p className="text-xs text-[#5C6963]">Date</p>
                  <p className="font-bold text-[#141C19]">{formatDate(booking.scheduledDate)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1]">
                <Clock className="h-4.5 w-4.5 text-[#0C2E24] mt-0.5" />
                <div>
                  <p className="text-xs text-[#5C6963]">Arrival Window</p>
                  <p className="font-mono font-bold text-[#141C19]">{booking.timeSlot}</p>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] text-sm">
              <MapPin className="h-4.5 w-4.5 text-[#0D7A57] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#5C6963]">Service Address</p>
                <p className="font-semibold text-[#141C19]">
                  {booking.addressLine}, {booking.area}, {booking.city}
                </p>
                {booking.landmark && (
                  <p className="text-xs text-[#5C6963] mt-0.5">Landmark: {booking.landmark}</p>
                )}
              </div>
            </div>
            {booking.notes && (
              <div className="rounded-xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] text-xs">
                <p className="font-bold text-[#141C19]">Customer Instructions</p>
                <p className="mt-1 text-[#5C6963]">{booking.notes}</p>
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <Card variant="ivory" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#141C19]">Payment Summary</h2>
              <Badge
                variant={
                  booking.paymentStatus === 'paid'
                    ? 'emerald'
                    : booking.paymentStatus === 'refunded'
                      ? 'royal'
                      : 'warning'
                }
              >
                {booking.paymentStatus.toUpperCase()}
              </Badge>
            </div>

            <div className="space-y-2 text-xs border-y border-[#E2DDD1] py-3">
              <div className="flex justify-between">
                <span className="text-[#5C6963]">Service Charge</span>
                <span className="font-mono font-semibold text-[#141C19]">
                  {formatPKR(booking.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6963]">Concierge Fee</span>
                <span className="font-mono font-semibold text-[#141C19]">
                  {formatPKR(booking.platformFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#141C19] pt-1">
                <span>Total</span>
                <span className="font-mono text-[#0D7A57]">{formatPKR(booking.totalAmount)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-white p-3 border border-[#E2DDD1] text-[11px] text-[#5C6963] space-y-1">
              <p className="font-bold text-[#141C19] flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D7A57]" />
                Idempotent Payment Guard
              </p>
              <p className="font-mono truncate">Key: {paymentIdempotencyKey}</p>
            </div>

            {canPayWithWallet && (
              <Button
                fullWidth
                isLoading={isPaying}
                onClick={() => void handleWalletPay()}
                leftIcon={<Wallet className="h-4 w-4" />}
              >
                Pay {formatPKR(booking.totalAmount)} via Wallet
              </Button>
            )}

            {canReview && (
              <Button
                fullWidth
                variant="gold"
                onClick={() => setReviewModalOpen(true)}
                leftIcon={<Star className="h-4 w-4" />}
              >
                Rate & Review Provider
              </Button>
            )}

            {canCancel && (
              <Button
                fullWidth
                variant="outline"
                onClick={() => setCancelModalOpen(true)}
                leftIcon={<XCircle className="h-4 w-4 text-red-600" />}
                className="text-red-700 border-red-200 hover:bg-red-50"
              >
                Cancel Booking
              </Button>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={() => void handleCancelBooking()}
        isLoading={isCancelling}
        variant="danger"
        title="Cancel this booking?"
        description={`Are you sure you want to cancel ${booking.referenceCode} with ${booking.providerName}? Any wallet payment held will be refunded by the backend policy.`}
        confirmLabel="Yes, Cancel Booking"
      />

      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={`Review ${booking.providerName}`}
        subtitle={booking.serviceTitle}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
              Close
            </Button>
            <Button
              size="sm"
              isLoading={isSubmittingReview}
              onClick={() => void handleSubmitReview()}
            >
              Submit Review
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5C6963]">
              Star Rating
            </p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="rounded-xl border border-[#E2DDD1] p-2 hover:bg-[#FEF6E6] cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating ? 'fill-[#0D7A57] text-[#0D7A57]' : 'text-[#A2B1A9]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5C6963]">
              Your Experience
            </label>
            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share punctuality, workmanship, and cleanliness feedback..."
              className="w-full rounded-xl border border-[#D9D3C4] p-3 text-sm focus:border-[#0D7A57] focus:outline-none"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
