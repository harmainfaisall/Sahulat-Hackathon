import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { BookingStatusBadge } from '@/components/common/BookingStatus';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import type { Booking } from '@/types';
import { cn } from '@/utils/cn';
import { formatDate, formatPKR } from '@/utils/format';

export interface BookingCardProps {
  booking: Booking;
  rolePerspective?: 'customer' | 'provider' | 'admin';
  detailsPath?: string;
  actions?: ReactNode;
  className?: string;
}

export function BookingCard({
  booking,
  rolePerspective = 'customer',
  detailsPath,
  actions,
  className,
}: BookingCardProps) {
  const latestUpdate = booking.timeline[booking.timeline.length - 1];

  return (
    <article
      className={cn(
        'group overflow-hidden rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-4 sm:p-5 transition-all hover:border-[#0C2E24]/30 hover:shadow-[var(--shadow-card)]',
        className
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="relative h-24 w-full sm:w-32 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD1] bg-[#EFEAE0]">
          <ServiceVisual
            categoryName={booking.categoryName}
            alt={booking.serviceTitle}
            className="h-full w-full"
          />
          <span className="absolute top-2 left-2 rounded-full bg-[#FDFCF8]/95 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#0C2E24]">
            {booking.categoryName}
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#0D7A57]">
              {booking.referenceCode}
            </span>
            <BookingStatusBadge status={booking.status} />
            <span className="text-[11px] font-medium text-[#5C6963]">
              • {formatPKR(booking.totalAmount)}
            </span>
          </div>

          <div>
            {detailsPath ? (
              <Link
                to={detailsPath}
                className="font-editorial text-xl sm:text-2xl text-[#141C19] leading-snug hover:text-[#0D7A57] transition-colors"
              >
                {booking.serviceTitle}
              </Link>
            ) : (
              <h3 className="font-editorial text-xl sm:text-2xl text-[#141C19] leading-snug">
                {booking.serviceTitle}
              </h3>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-4 gap-y-1.5 text-xs text-[#5C6963]">
            <div className="flex items-center gap-1.5 min-w-0">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
              <span className="truncate">
                Provider:{' '}
                <Link
                  to={`/providers/${booking.providerId}`}
                  className="font-semibold text-[#141C19] underline decoration-[#E2DDD1] underline-offset-2 hover:text-[#0D7A57] hover:decoration-[#0D7A57]"
                >
                  {booking.providerName}
                </Link>
              </span>
            </div>

            {rolePerspective !== 'customer' && (
              <div className="flex items-center gap-1.5 min-w-0">
                <UserIcon className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
                <span className="truncate">
                  Client: <strong className="text-[#141C19]">{booking.customerName}</strong>
                  {rolePerspective === 'provider' && booking.customerPhone
                    ? ` · ${booking.customerPhone}`
                    : ''}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
              <span className="truncate" title={`${booking.addressLine}, ${booking.area}, ${booking.city}`}>
                {booking.addressLine}, {booking.area}, {booking.city}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
              <span className="font-medium text-[#141C19]">{formatDate(booking.scheduledDate)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
              <span className="font-medium text-[#141C19]">{booking.timeSlot}</span>
            </div>
          </div>

          {rolePerspective !== 'customer' && booking.notes && (
            <p className="rounded-xl bg-[#F7F4EC] px-3 py-2 text-xs text-[#5C6963] border border-[#E2DDD1]">
              <strong className="text-[#141C19]">Customer Note:</strong> {booking.notes}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5C6963] border-t border-[#EAE5DA]">
            <span className="inline-flex items-center gap-1.5">
              <Navigation className="h-3 w-3 text-[#0D7A57]" />
              <span>
                Latest:{' '}
                <strong className="font-medium text-[#141C19]">
                  {latestUpdate?.label ?? booking.status}
                </strong>
              </span>
            </span>
            <Link
              to={`/track?ref=${booking.referenceCode}`}
              className="inline-flex items-center gap-1 font-semibold text-[#0D7A57] hover:text-[#0C2E24]"
            >
              Live Tracking <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap lg:flex-col items-stretch sm:items-end justify-end gap-2 shrink-0 pt-2 lg:pt-0 lg:pl-3 lg:border-l lg:border-[#EAE5DA]">
            {actions}
          </div>
        )}
      </div>
    </article>
  );
}