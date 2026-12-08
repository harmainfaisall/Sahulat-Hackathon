import {
  CheckCircle2,
  Clock,
  Hammer,
  ThumbsUp,
  XCircle,
  Ban,
} from 'lucide-react';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import type { BookingStatus as BookingStatusType, BookingTimelineEvent } from '@/types';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';

const statusConfig: Record<BookingStatusType, { variant: BadgeVariant; label: string }> = {
  Pending: { variant: 'warning', label: 'Pending' },
  Accepted: { variant: 'royal', label: 'Accepted' },
  'In Progress': { variant: 'gold', label: 'In Progress' },
  Completed: { variant: 'emerald', label: 'Completed' },
  Rejected: { variant: 'danger', label: 'Rejected' },
  Cancelled: { variant: 'neutral', label: 'Cancelled' },
};

function getStatusIcon(status: BookingStatusType) {
  switch (status) {
    case 'Pending':
      return <Clock className="h-3.5 w-3.5" />;
    case 'Accepted':
      return <ThumbsUp className="h-3.5 w-3.5" />;
    case 'In Progress':
      return <Hammer className="h-3.5 w-3.5" />;
    case 'Completed':
      return <CheckCircle2 className="h-3.5 w-3.5" />;
    case 'Rejected':
      return <XCircle className="h-3.5 w-3.5" />;
    case 'Cancelled':
      return <Ban className="h-3.5 w-3.5" />;
  }
}

export function BookingStatusBadge({ status }: { status: BookingStatusType }) {
  const cfg = statusConfig[status];
  return (
    <Badge variant={cfg.variant} icon={getStatusIcon(status)}>
      {cfg.label}
    </Badge>
  );
}

const STANDARD_STEPS: BookingStatusType[] = ['Pending', 'Accepted', 'In Progress', 'Completed'];

export function BookingTimeline({
  currentStatus,
  timeline,
}: {
  currentStatus: BookingStatusType;
  timeline: BookingTimelineEvent[];
}) {
  const isTerminalNegative = currentStatus === 'Rejected' || currentStatus === 'Cancelled';
  const currentIdx = STANDARD_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-6">
      {!isTerminalNegative ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STANDARD_STEPS.map((step, idx) => {
            const isReached = currentIdx >= idx;
            const isCurrent = currentStatus === step;
            return (
              <div
                key={step}
                className={cn(
                  'relative rounded-2xl border p-3.5 transition-all',
                  isCurrent
                    ? 'border-[#0C2E24] bg-[#0C2E24] text-[#F7F4EC]'
                    : isReached
                      ? 'border-[#C7DE8A] bg-[#ECF4D6]/65 text-[#141C19]'
                      : 'border-[#E2DDD1] bg-[#F7F4EC] text-[#5C6963] opacity-70'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'font-mono text-[11px] font-bold',
                      isCurrent ? 'text-[#C7DE8A]' : 'text-[#5C6963]'
                    )}
                  >
                    0{idx + 1}
                  </span>
                  {isReached && getStatusIcon(step)}
                </div>
                <p className="mt-2.5 text-xs font-bold">{step}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-center gap-3">
          {getStatusIcon(currentStatus)}
          <div>
            <p className="text-sm font-bold text-[#991B1B]">Booking {currentStatus}</p>
            <p className="text-xs text-[#B91C1C]">
              {timeline[timeline.length - 1]?.label || 'This booking workflow has ended.'}
            </p>
          </div>
        </div>
      )}

      <ol className="relative space-y-4 border-l border-[#D8D1C2] ml-2.5 pl-6">
        {timeline.map((event, idx) => (
          <li key={`${event.status}-${idx}`} className="relative">
            <span
              className={cn(
                'absolute -left-[29px] top-1 flex h-3 w-3 rounded-full ring-4 ring-[#FDFCF8]',
                event.status === 'Rejected' || event.status === 'Cancelled'
                  ? 'bg-[#DC2626]'
                  : 'bg-[#0C2E24]'
              )}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#141C19]">{event.label}</p>
              <span className="font-mono text-[11px] text-[#5C6963]">
                {formatDateTime(event.timestamp)}
              </span>
            </div>
            {event.note && (
              <p className="mt-1.5 rounded-xl bg-[#F7F4EC] px-3.5 py-2 text-xs text-[#5C6963] border border-[#E2DDD1]">
                {event.note}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
