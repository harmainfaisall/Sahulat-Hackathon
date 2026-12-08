import { useState } from 'react';
import { getVerifiedServiceImage } from '@/assets/serviceImages';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { cn } from '@/utils/cn';

const CATEGORY_ICON_MAP: Record<string, string> = {
  'Home Cleaning': 'Sparkles',
  Plumbing: 'Wrench',
  Electrical: 'Zap',
  'AC Repair': 'Wind',
  Painting: 'Paintbrush',
  'Beauty & Wellness': 'Flower2',
  'Appliance Repair': 'Cpu',
  'Moving Services': 'Truck',
};

export interface ServiceVisualProps {
  categoryName: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders the verified category photograph with a clean category-specific
 * placeholder fallback if no exact photo exists or if loading fails.
 */
export function ServiceVisual({
  categoryName,
  alt,
  className,
  imgClassName,
}: ServiceVisualProps) {
  const [hasError, setHasError] = useState(false);
  const src = getVerifiedServiceImage(categoryName);
  const iconName = CATEGORY_ICON_MAP[categoryName] || 'ShieldCheck';

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center gap-2 bg-[#EFEAE0] text-[#0C2E24] bg-arch-lattice p-4',
          className
        )}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0C2E24] text-[#C7DE8A]">
          <CategoryIcon name={iconName} className="h-5 w-5" />
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6963]">
          {categoryName}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setHasError(true)}
      className={cn('h-full w-full object-cover', imgClassName, className)}
    />
  );
}
