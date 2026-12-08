import { Star } from 'lucide-react';
import { cn } from '@/utils/cn';

export function RatingStars({
  rating,
  reviewsCount,
  size = 'sm',
  emptyLabel = 'New',
  className,
}: {
  rating: number;
  reviewsCount?: number;
  size?: 'sm' | 'md';
  emptyLabel?: string;
  className?: string;
}) {
  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const hasRatings = rating > 0 || (typeof reviewsCount === 'number' && reviewsCount > 0);

  if (!hasRatings) {
    return (
      <div className={cn('inline-flex items-center gap-1.5', className)}>
        <span className="rounded-full bg-[#ECF4D6] px-2.5 py-0.5 text-[11px] font-bold text-[#0C2E24]">
          {emptyLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <div className="inline-flex items-center gap-1">
        <Star className={cn(iconCls, 'fill-[#0D7A57] text-[#0D7A57]')} />
        <span className="text-xs sm:text-sm font-bold text-[#141C19]">{rating.toFixed(1)}</span>
      </div>
      {typeof reviewsCount === 'number' && reviewsCount > 0 && (
        <span className="text-xs text-[#5C6963]">({reviewsCount})</span>
      )}
    </div>
  );
}
