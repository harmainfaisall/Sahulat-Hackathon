import { useEffect, useState } from 'react';
import { MessageSquareReply, Star } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { RatingStars } from '@/components/common/RatingStars';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_PROVIDERS, DEMO_REVIEWS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import { providersApi } from '@/services/api/providersApi';
import type { ApiErrorPayload, ProviderProfile, ReviewItem } from '@/types';
import { formatDate } from '@/utils/format';

export function ProviderReviewsPage() {
  const { user, sessionMode } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<ProviderProfile>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_PROVIDERS[0]
      : {
          ...DEMO_PROVIDERS[0],
          city: user?.city || 'Lahore',
          rating: 5,
          reviewsCount: 0,
        }
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_REVIEWS.filter((r) => r.providerId === DEMO_PROVIDERS[0].id)
      : []
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([providersApi.getMyProfile(), bookingsApi.getMyReviews()])
      .then(([pRes, rRes]) => {
        if (!active) return;
        setProfile(pRes.provider);
        setReviews(rRes.reviews);
      })
      .catch(() => {
        // Leave empty
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const handleSaveReply = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;

    if (sessionMode === 'demo_preview') {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, providerReply: text } : r))
      );
      setActiveReplyId(null);
      showToast({
        title: 'Reply posted (UI Preview)',
        description: 'Connect backend review reply endpoint to persist.',
        variant: 'info',
      });
      return;
    }

    try {
      const res = await providersApi.replyToReview(reviewId, text);
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
      setActiveReplyId(null);
      showToast({ title: 'Reply published', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Reply failed', description: apiErr.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Reviews"
        subtitle="Verified feedback from completed bookings on your profile."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Reviews' }]}
      />

      <Card variant="mint" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0C2E24] text-[#C7DE8A]">
            <Star className="h-7 w-7 fill-[#C7DE8A]" />
          </div>
          <div>
            <p className="font-editorial text-4xl font-normal text-[#141C19]">
              {profile.rating.toFixed(2)} / 5.0
            </p>
            <p className="text-xs text-[#5C6963]">
              Based on {profile.reviewsCount} verified customer reviews
            </p>
          </div>
        </div>
        <Badge variant="emerald">Top 5% in {profile.city}</Badge>
      </Card>

      <div className="space-y-4">
        {reviews.map((rev) => (
          <Card key={rev.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#141C19]">
                  {rev.customerName} <span className="font-normal text-[#5C6963]">· {rev.customerCity}</span>
                </p>
                <p className="text-xs text-[#0D7A57] font-semibold">{rev.serviceTitle}</p>
              </div>
              <div className="text-right">
                <RatingStars rating={rev.rating} size="md" />
                <p className="text-[11px] text-[#5C6963] mt-0.5">{formatDate(rev.createdAt)}</p>
              </div>
            </div>

            <p className="text-sm text-[#5C6963] leading-relaxed">{rev.comment}</p>

            {rev.providerReply ? (
              <div className="rounded-xl border-l-2 border-[#0D7A57] bg-[#F7F4EC] px-4 py-2.5 text-xs text-[#141C19]">
                <strong className="text-[#0D7A57]">Your Reply:</strong> {rev.providerReply}
              </div>
            ) : activeReplyId === rev.id ? (
              <div className="space-y-2 pt-2">
                <textarea
                  rows={2}
                  value={replyDrafts[rev.id] || ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                  }
                  placeholder="Write a polite thank-you note..."
                  className="w-full rounded-xl border border-[#D9D3C4] p-3 text-sm focus:border-[#0D7A57] focus:outline-none"
                />
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setActiveReplyId(null)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={() => void handleSaveReply(rev.id)}>
                    Publish Reply
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setActiveReplyId(rev.id)}
                  leftIcon={<MessageSquareReply className="h-4 w-4" />}
                >
                  Reply to Review
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
