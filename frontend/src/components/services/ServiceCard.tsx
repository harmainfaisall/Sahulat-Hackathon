import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { RatingStars } from '@/components/common/RatingStars';
import type { ServiceItem } from '@/types';
import { formatPKR } from '@/utils/format';

export interface ServiceCardProps {
  service: ServiceItem;
  actionBasePath?: string;
  onBook?: (service: ServiceItem) => void;
}

export function ServiceCard({
  service,
  actionBasePath = '/services',
  onBook,
}: ServiceCardProps) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] transition-all duration-300 hover:-translate-y-1 hover:border-[#0C2E24]/40 hover:shadow-[var(--shadow-lifted)]">
      <div>
        <Link to={`${actionBasePath}/${service.id}`} className="relative block aspect-[16/10] overflow-hidden bg-[#EFEAE0]">
          <ServiceVisual
            categoryName={service.categoryName}
            alt={service.title}
            className="h-full w-full"
            imgClassName="transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C2E24]/55 via-transparent to-transparent" />
          <span className="absolute top-3 left-3 rounded-full bg-[#FDFCF8]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0C2E24] backdrop-blur-xs">
            {service.categoryName}
          </span>
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#0C2E24]/85 px-2.5 py-1 text-[11px] font-medium text-[#F7F4EC] backdrop-blur-xs">
            <Clock className="h-3 w-3 text-[#C7DE8A]" />
            {service.estimatedDuration}
          </span>
        </Link>

        <div className="p-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C6963]">
              <MapPin className="h-3 w-3 text-[#0D7A57]" />
              {service.popularCities.slice(0, 2).join(' · ')}
            </span>
            <RatingStars rating={service.rating} reviewsCount={service.reviewsCount} />
          </div>

          <h3 className="mt-2.5 font-editorial text-2xl font-normal text-[#141C19] leading-snug group-hover:text-[#0D7A57] transition-colors">
            <Link to={`${actionBasePath}/${service.id}`}>{service.title}</Link>
          </h3>

          <p className="mt-1.5 text-xs sm:text-sm text-[#5C6963] leading-relaxed line-clamp-2">
            {service.shortDescription}
          </p>
        </div>
      </div>

      <div className="mx-5 mb-5 flex items-center justify-between gap-3 border-t border-[#EAE5DA] pt-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6963]">
            {service.priceUnit}
          </p>
          <p className="font-mono text-base font-bold text-[#141C19]">
            {formatPKR(service.basePrice)}
          </p>
        </div>

        {onBook ? (
          <button
            type="button"
            onClick={() => onBook(service)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0C2E24] px-4 text-xs font-bold text-[#C7DE8A] hover:bg-[#0D7A57] hover:text-[#FDFCF8] transition-colors cursor-pointer"
          >
            Book Now
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        ) : (
          <Link
            to={`${actionBasePath}/${service.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EFEAE0] px-4 text-xs font-bold text-[#141C19] group-hover:bg-[#0C2E24] group-hover:text-[#C7DE8A] transition-colors"
          >
            Inspect
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        )}
      </div>
    </article>
  );
}
