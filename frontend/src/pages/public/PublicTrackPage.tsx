import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ShieldCheck, Calendar, Clock } from 'lucide-react';
import { BookingStatusBadge, BookingTimeline } from '@/components/common/BookingStatus';
import { EmptyState } from '@/components/common/EmptyState';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_BOOKINGS } from '@/data/demoData';
import { bookingsApi } from '@/services/api/bookingsApi';
import type { Booking } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

const SAMPLE_REFS = ['SHL-2026-9041', 'SHL-2026-9045', 'SHL-2026-8988', 'SHL-2026-8950'];

export function PublicTrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRef = searchParams.get('ref') || 'SHL-2026-9041';

  const [referenceInput, setReferenceInput] = useState(initialRef);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [isPreviewFallback, setIsPreviewFallback] = useState(false);

  const performLookup = async (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setIsLoading(true);
    setNotFound(false);

    try {
      const res = await bookingsApi.trackByReference(cleaned);
      setBooking(res.booking);
      setIsPreviewFallback(false);
    } catch {
      const demoMatch = DEMO_BOOKINGS.find(
        (b) => b.referenceCode.toUpperCase() === cleaned
      );
      if (demoMatch) {
        setBooking(demoMatch);
        setIsPreviewFallback(true);
      } else {
        setBooking(null);
        setNotFound(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!initialRef) return;
    const cleaned = initialRef.trim().toUpperCase();
    let active = true;
    bookingsApi
      .trackByReference(cleaned)
      .then((res) => {
        if (!active) return;
        setBooking(res.booking);
        setIsPreviewFallback(false);
        setNotFound(false);
      })
      .catch(() => {
        if (!active) return;
        const demoMatch = DEMO_BOOKINGS.find(
          (b) => b.referenceCode.toUpperCase() === cleaned
        );
        if (demoMatch) {
          setBooking(demoMatch);
          setIsPreviewFallback(true);
          setNotFound(false);
        } else {
          setBooking(null);
          setNotFound(true);
        }
      });
    return () => {
      active = false;
    };
  }, [initialRef]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchParams({ ref: referenceInput.trim().toUpperCase() });
    void performLookup(referenceInput);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-3">
        <Badge variant="mint" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
          Live Concierge Tracker
        </Badge>
        <h1 className="font-editorial text-4xl sm:text-5xl font-normal text-[#141C19]">
          Track Your Sahulat Booking
        </h1>
        <p className="text-sm text-[#5C6963] max-w-xl mx-auto">
          Enter your booking reference (e.g. SHL-2026-9041) to inspect live lifecycle milestones
          and assigned specialist status.
        </p>
      </div>

      <Card padding="md">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0D7A57]" />
            <input
              type="text"
              value={referenceInput}
              onChange={(e) => setReferenceInput(e.target.value)}
              placeholder="Enter reference code e.g. SHL-2026-9041"
              className="h-12 w-full rounded-full border border-[#D9D3C4] bg-[#F7F4EC] pl-11 pr-4 font-mono text-sm uppercase text-[#141C19] focus:border-[#0C2E24] focus:bg-white focus:outline-none"
            />
          </div>
          <Button type="submit" size="lg" variant="lime" isLoading={isLoading}>
            Track Order
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#5C6963]">
          <span>Sample references:</span>
          {SAMPLE_REFS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setReferenceInput(code);
                setSearchParams({ ref: code });
                void performLookup(code);
              }}
              className="rounded-full border border-[#D9D3C4] bg-[#F7F4EC] px-3 py-1 font-mono font-semibold text-[#0C2E24] hover:border-[#0C2E24] hover:bg-[#C7DE8A] cursor-pointer transition-colors"
            >
              {code}
            </button>
          ))}
        </div>
      </Card>

      {notFound && (
        <EmptyState
          title="No booking matched that reference"
          description="Check your SHL-2026-XXXX code from your confirmation screen or dashboard."
        />
      )}

      {booking && (
        <Card padding="lg" className="space-y-6 animate-fade-up">
          {isPreviewFallback && (
            <p className="rounded-xl border border-[#C7DE8A] bg-[#ECF4D6]/65 px-4 py-2 text-xs text-[#141C19]">
              Previewing seeded booking data for demonstration until live backend tracking API is connected.
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE5DA] pb-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="h-20 w-24 sm:w-28 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD1] bg-[#EFEAE0]">
                <ServiceVisual
                  categoryName={booking.categoryName}
                  alt={booking.serviceTitle}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[#0D7A57]">{booking.referenceCode}</p>
                <h2 className="mt-1 font-editorial text-2xl sm:text-3xl text-[#141C19]">
                  {booking.serviceTitle}
                </h2>
                <p className="mt-1 text-sm text-[#5C6963]">
                  Specialist:{' '}
                  <Link
                    to={`/providers/${booking.providerId}`}
                    className="font-bold text-[#141C19] underline decoration-[#E2DDD1] hover:text-[#0D7A57]"
                  >
                    {booking.providerName}
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:items-end gap-2">
              <BookingStatusBadge status={booking.status} />
              <p className="font-mono text-sm font-bold text-[#141C19]">
                Total: {formatPKR(booking.totalAmount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-[#0D7A57]" />
              <div>
                <p className="text-[#5C6963]">Scheduled Date</p>
                <p className="font-bold text-[#141C19]">{formatDate(booking.scheduledDate)}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-[#0C2E24]" />
              <div>
                <p className="text-[#5C6963]">Arrival Slot</p>
                <p className="font-bold text-[#141C19]">{booking.timeSlot}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F4EC] p-3.5 border border-[#E2DDD1] flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#0D7A57]" />
              <div>
                <p className="text-[#5C6963]">Service Zone</p>
                <p className="font-bold text-[#141C19]">
                  {booking.area}, {booking.city}
                </p>
              </div>
            </div>
          </div>

          <BookingTimeline currentStatus={booking.status} timeline={booking.timeline} />
        </Card>
      )}
    </div>
  );
}
