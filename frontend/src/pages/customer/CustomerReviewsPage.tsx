import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { RatingStars } from '@/components/common/RatingStars';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_BOOKINGS, DEMO_REVIEWS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { ApiErrorPayload, Booking, ReviewItem } from '@/types';
import { formatDate } from '@/utils/format';

export function CustomerReviewsPage() {
  const { user, sessionMode } = useAuth();
  const { showToast } = useToast();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const targetCustomerId =
    user?.id && DEMO_BOOKINGS.some((b) => b.customerId === user.id) ? user.id : 'usr_cust_01';

  const [pendingReviews, setPendingReviews] = useState<Booking[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_BOOKINGS.filter(
          (b) => b.customerId === targetCustomerId && b.status === 'Completed' && !b.hasReview
        )
      : []
  );
  const [myReviews, setMyReviews] = useState<ReviewItem[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_REVIEWS.filter((r) => r.customerId === targetCustomerId)
      : []
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([bookingsApi.getMyBookings({ status: 'Completed', limit: 50 }), bookingsApi.getMyReviews()])
      .then(([bkRes, revRes]) => {
        if (!active) return;
        setPendingReviews(bkRes.items.filter((b) => !b.hasReview));
        setMyReviews(revRes.reviews);
      })
      .catch(() => {
        // Keep clean empty state
      });
    return () => {
      active = false;
    };
  }, [sessionMode, targetCustomerId]);

  const submitReview = async () => {
    if (!selectedBooking || !comment.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await bookingsApi.submitReview(selectedBooking.id, {
        rating,
        comment: comment.trim(),
      });
      setPendingReviews((prev) => prev.filter((b) => b.id !== selectedBooking.id));
      setMyReviews((prev) => [res.review, ...prev]);
      showToast({ title: 'Thank you for your review!', variant: 'success' });
      setSelectedBooking(null);
      setComment('');
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({
        title: 'Unable to submit review',
        description: apiErr.message,
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Ratings"
        subtitle="Rate completed appointments and manage feedback you have shared with providers."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'Reviews & Ratings' }]}
      />

      {pendingReviews.length > 0 && (
        <Card variant="mint" className="space-y-3">
          <h2 className="font-editorial text-xl font-normal text-[#0C2E24]">
            Awaiting Your Review ({pendingReviews.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingReviews.map((bk) => (
              <div
                key={bk.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 border border-[#E2DDD1]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E2DDD1] bg-[#EFEAE0]">
                    <ServiceVisual
                      categoryName={bk.categoryName}
                      alt={bk.serviceTitle}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-bold text-[#0D7A57]">
                      {bk.referenceCode}
                    </p>
                    <p className="text-sm font-bold text-[#141C19] truncate">{bk.serviceTitle}</p>
                    <p className="text-xs text-[#5C6963] truncate">
                      <Link
                        to={`/providers/${bk.providerId}`}
                        className="hover:text-[#0D7A57] underline decoration-[#E2DDD1]"
                      >
                        {bk.providerName}
                      </Link>{' '}
                      · {formatDate(bk.scheduledDate)}
                    </p>
                  </div>
                </div>
                <Button size="sm" onClick={() => setSelectedBooking(bk)} className="shrink-0">
                  Rate Now
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="font-editorial text-2xl font-normal text-[#141C19]">
          Your Submitted Reviews ({myReviews.length})
        </h2>
        {myReviews.map((rev) => (
          <Card key={rev.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge variant="mint">{rev.serviceTitle}</Badge>
                <p className="mt-1.5 text-sm font-bold text-[#141C19]">
                  Provider:{' '}
                  <Link
                    to={`/providers/${rev.providerId}`}
                    className="text-[#0C2E24] underline decoration-[#E2DDD1] hover:text-[#0D7A57]"
                  >
                    {rev.providerName}
                  </Link>
                </p>
              </div>
              <RatingStars rating={rev.rating} size="md" />
            </div>
            <p className="text-sm text-[#5C6963]">{rev.comment}</p>
            {rev.providerReply && (
              <div className="rounded-xl bg-[#F7F4EC] border-l-2 border-[#0D7A57] p-3 text-xs text-[#141C19]">
                <span className="font-bold text-[#0D7A57]">Provider Reply:</span> {rev.providerReply}
              </div>
            )}
            <p className="text-xs text-[#5C6963]">{formatDate(rev.createdAt)}</p>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Rate ${selectedBooking?.providerName || ''}`}
        subtitle={selectedBooking?.serviceTitle}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSelectedBooking(null)}>
              Cancel
            </Button>
            <Button size="sm" isLoading={isSubmitting} onClick={() => void submitReview()}>
              Submit Feedback
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                className="rounded-xl border border-[#E2DDD1] p-2 cursor-pointer"
              >
                <Star
                  className={`h-5 w-5 ${
                    s <= rating ? 'fill-[#0D7A57] text-[#0D7A57]' : 'text-[#A2B1A9]'
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Describe your service experience..."
            className="w-full rounded-xl border border-[#D9D3C4] p-3 text-sm focus:border-[#0D7A57] focus:outline-none"
          />
        </div>
      </Modal>
    </div>
  );
}
