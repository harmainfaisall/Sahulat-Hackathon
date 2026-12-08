import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, MapPin, ArrowUpRight } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { RatingStars } from '@/components/common/RatingStars';
import type { ProviderProfile } from '@/types';
import { formatPKR } from '@/utils/format';

export interface ProviderCardProps {
  provider: ProviderProfile;
  onBook?: (provider: ProviderProfile) => void;
}

export function ProviderCard({ provider, onBook }: ProviderCardProps) {
  const isVerified = provider.verificationStatus === 'verified';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#0C2E24]/40 hover:shadow-[var(--shadow-lifted)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              name={provider.fullName}
              src={provider.avatarUrl}
              size="lg"
              verified={isVerified}
              tone={isVerified ? 'forest' : 'gold'}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0D7A57] truncate">
                {provider.primaryCategory}
              </p>
              <h3 className="font-editorial text-xl sm:text-2xl font-normal text-[#141C19] truncate leading-tight">
                {provider.fullName}
              </h3>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#5C6963]">
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0D7A57]" />
                  {provider.city}
                </span>
                <span>·</span>
                <span className="shrink-0">{provider.experienceYears} yrs</span>
              </div>
            </div>
          </div>

          {isVerified ? (
            <Badge variant="mint" icon={<BadgeCheck className="h-3.5 w-3.5 text-[#0D7A57]" />}>
              Verified
            </Badge>
          ) : (
            <Badge variant="warning">Pending</Badge>
          )}
        </div>

        <p className="mt-4 text-xs sm:text-sm text-[#5C6963] leading-relaxed line-clamp-2">
          {provider.headline} — {provider.bio}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F4EC] px-3.5 py-2.5 border border-[#EAE5DA]">
          <RatingStars rating={provider.rating} reviewsCount={provider.reviewsCount} />
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C6963]">
            <Clock className="h-3 w-3 text-[#0D7A57]" />
            {provider.responseTimeLabel}
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {provider.serviceAreas.slice(0, 3).map((area) => (
            <span
              key={area}
              className="rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#141C19]"
            >
              {area}
            </span>
          ))}
          {provider.serviceAreas.length > 3 && (
            <span className="rounded-full bg-[#F7F4EC] border border-[#E2DDD1] px-2.5 py-0.5 text-[11px] font-medium text-[#5C6963]">
              +{provider.serviceAreas.length - 3} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EAE5DA] pt-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6963]">
            Starting Rate
          </p>
          <p className="font-mono text-base font-bold text-[#141C19]">
            {formatPKR(provider.startingPrice)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/providers/${provider.id}`}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-[#D4CEC0] bg-[#FDFCF8] px-3.5 text-xs font-semibold text-[#141C19] hover:border-[#0C2E24] hover:bg-[#EFEAE0]/60 transition-colors"
          >
            Profile
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {onBook && (
            <Button size="sm" onClick={() => onBook(provider)}>
              Book
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
