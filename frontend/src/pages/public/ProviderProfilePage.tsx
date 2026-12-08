import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { RatingStars } from '@/components/common/RatingStars';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_PROVIDERS, DEMO_REVIEWS } from '@/data/demoData';
import { providersApi } from '@/services/api/providersApi';
import type { ProviderProfile, ReviewItem } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

export function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [provider, setProvider] = useState<ProviderProfile | undefined>(() =>
    DEMO_PROVIDERS.find((p) => p.id === id)
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(() =>
    DEMO_REVIEWS.filter((r) => r.providerId === id)
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([providersApi.getProviderById(id), providersApi.getProviderReviews(id)])
      .then(([pRes, rRes]) => {
        if (!active) return;
        setProvider(pRes.provider);
        setReviews(rRes.reviews);
      })
      .catch(() => {
        if (!active) return;
        setProvider(DEMO_PROVIDERS.find((p) => p.id === id));
        setReviews(DEMO_REVIEWS.filter((r) => r.providerId === id));
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!provider) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Provider profile unavailable"
          description="We could not locate this service provider."
          action={
            <Button onClick={() => navigate('/services?tab=providers')}>
              Browse Verified Providers
            </Button>
          }
        />
      </div>
    );
  }

  const isVerified = provider.verificationStatus === 'verified';

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <Link
        to="/services?tab=providers"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0C2E24] hover:text-[#0D7A57]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Specialists
      </Link>

      <Card padding="lg" className="bg-arch-lattice">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <Avatar
              name={provider.fullName}
              src={provider.avatarUrl}
              size="xl"
              verified={isVerified}
              tone="forest"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-3xl sm:text-4xl font-normal text-[#141C19]">
                  {provider.fullName}
                </h1>
                {isVerified ? (
                  <Badge variant="mint" icon={<BadgeCheck className="h-3.5 w-3.5" />}>
                    CNIC & Skill Verified
                  </Badge>
                ) : (
                  <Badge variant="warning">Verification Pending</Badge>
                )}
              </div>
              <p className="mt-1 text-sm font-semibold text-[#0D7A57]">{provider.headline}</p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#5C6963]">
                <RatingStars rating={provider.rating} reviewsCount={provider.reviewsCount} size="md" />
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#0D7A57]" />
                  {provider.city}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-[#0C2E24]" />
                  {provider.completedJobs} completed jobs · {provider.experienceYears} yrs exp
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#0D7A57]" />
                  {provider.responseTimeLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
              Starting from
            </p>
            <p className="font-editorial text-3xl text-[#141C19]">
              {formatPKR(provider.startingPrice)}
            </p>
            <Button
              size="lg"
              variant="lime"
              onClick={() => navigate(`/customer/book?providerId=${provider.id}`)}
              leftIcon={<ShieldCheck className="h-4.5 w-4.5" />}
            >
              Book {provider.fullName.split(' ')[0]}
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="font-editorial text-2xl text-[#141C19]">Specialist Dossier</h2>
            <p className="mt-2.5 text-sm text-[#5C6963] leading-relaxed">{provider.bio}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {provider.badges.map((b) => (
                <Badge key={b} variant="gold">
                  {b}
                </Badge>
              ))}
            </div>

            <div className="mt-5 border-t border-[#EAE5DA] pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
                Active Neighborhood Coverage ({provider.city})
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {provider.serviceAreas.map((area) => (
                  <span
                    key={area}
                    className="rounded-full border border-[#D9D3C4] bg-[#F7F4EC] px-3.5 py-1 text-xs font-semibold text-[#141C19]"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="font-editorial text-2xl text-[#141C19]">Services & Rate Card</h2>
            <div className="mt-4 divide-y divide-[#EAE5DA]">
              {provider.offerings.map((off) => (
                <div
                  key={off.serviceId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-bold text-[#141C19]">{off.serviceTitle}</p>
                    <p className="text-xs text-[#5C6963]">
                      {off.categoryName} · Est. {off.duration}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-[#0D7A57]">
                      {formatPKR(off.price)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        navigate(`/customer/book/${off.serviceId}?providerId=${provider.id}`)
                      }
                    >
                      Select
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-editorial text-2xl text-[#141C19]">
              Client Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-[#5C6963]">
                Verified reviews for {provider.fullName} will appear here after completed bookings.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#141C19]">{rev.customerName}</p>
                        <p className="text-[11px] text-[#5C6963]">
                          {rev.customerCity} · {rev.serviceTitle}
                        </p>
                      </div>
                      <RatingStars rating={rev.rating} />
                    </div>
                    <p className="text-sm text-[#141C19]/90 leading-relaxed">{rev.comment}</p>
                    {rev.providerReply && (
                      <div className="rounded-xl border-l-2 border-[#0C2E24] bg-[#FDFCF8] px-3.5 py-2 text-xs text-[#141C19]">
                        <span className="font-bold text-[#0D7A57]">Specialist Reply:</span>{' '}
                        {rev.providerReply}
                      </div>
                    )}
                    <p className="text-[11px] text-[#5C6963]">{formatDate(rev.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card variant="stone">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#0C2E24]" />
              <h2 className="font-editorial text-2xl text-[#141C19]">Weekly Availability</h2>
            </div>
            <p className="mt-1 text-xs text-[#5C6963]">
              Standard service windows; exact time slots are verified during booking.
            </p>
            <div className="mt-4 space-y-2">
              {provider.weeklyAvailability.map((day) => (
                <div
                  key={day.day}
                  className="flex items-center justify-between rounded-xl border border-[#DCD5C5] bg-[#FDFCF8] px-4 py-3 text-sm"
                >
                  <span className="font-bold text-[#141C19]">{day.day}</span>
                  {day.enabled ? (
                    <span className="font-mono text-xs font-bold text-[#0D7A57]">
                      {day.startTime} — {day.endTime}
                    </span>
                  ) : (
                    <Badge variant="neutral">Off Duty</Badge>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
