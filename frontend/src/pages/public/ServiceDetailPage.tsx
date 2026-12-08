import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { RatingStars } from '@/components/common/RatingStars';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { ServiceCard } from '@/components/services/ServiceCard';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_PROVIDERS, DEMO_SERVICES } from '@/data/demoData';
import { servicesApi } from '@/services/api/servicesApi';
import type { ProviderProfile, ServiceItem } from '@/types';
import { formatPKR } from '@/utils/format';

export function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [service, setService] = useState<ServiceItem | undefined>(() =>
    DEMO_SERVICES.find((s) => s.id === id)
  );
  const [related, setRelated] = useState<ServiceItem[]>(() =>
    DEMO_SERVICES.filter((s) => s.id !== id).slice(0, 3)
  );
  const [apiProviders, setApiProviders] = useState<ProviderProfile[] | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    servicesApi
      .getServiceById(id)
      .then((res) => {
        if (!active) return;
        setService(res.service);
        setRelated(res.related);
        if (res.providers) setApiProviders(res.providers);
      })
      .catch(() => {
        if (!active) return;
        const found = DEMO_SERVICES.find((s) => s.id === id);
        setService(found);
        setRelated(DEMO_SERVICES.filter((s) => s.id !== id).slice(0, 3));
        setApiProviders(null);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Service not found"
          description="This service listing may have been removed or updated."
          action={<Button onClick={() => navigate('/services')}>Browse All Services</Button>}
        />
      </div>
    );
  }

  const matchingProviders =
    apiProviders ??
    DEMO_PROVIDERS.filter(
      (p) =>
        p.offerings.some((o) => o.serviceId === service.id) ||
        p.categories.includes(service.categoryName)
    );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      <div>
        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0C2E24] hover:text-[#0D7A57] mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Directory
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="overflow-hidden rounded-3xl border border-[#E2DDD1] bg-[#FDFCF8]">
              <div className="aspect-[16/8] w-full overflow-hidden bg-[#EFEAE0]">
                <ServiceVisual
                  categoryName={service.categoryName}
                  alt={service.title}
                  className="h-full w-full"
                />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="mint">{service.categoryName}</Badge>
                  <RatingStars rating={service.rating} reviewsCount={service.reviewsCount} size="md" />
                  <span className="text-xs text-[#5C6963]">
                    · {service.bookingsCount.toLocaleString()} completed bookings
                  </span>
                </div>

                <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-normal text-[#141C19] leading-tight">
                  {service.title}
                </h1>

                <p className="mt-4 text-base text-[#5C6963] leading-relaxed">
                  {service.description}
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#EAE5DA] pt-6">
                  <div className="flex items-center gap-3 rounded-2xl bg-[#F7F4EC] p-4 border border-[#E2DDD1]">
                    <Clock className="h-5 w-5 text-[#0D7A57]" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C6963]">
                        Estimated Duration
                      </p>
                      <p className="text-sm font-bold text-[#141C19]">{service.estimatedDuration}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-[#F7F4EC] p-4 border border-[#E2DDD1]">
                    <MapPin className="h-5 w-5 text-[#0C2E24]" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C6963]">
                        Covered Cities
                      </p>
                      <p className="text-sm font-bold text-[#141C19]">
                        {service.popularCities.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Card padding="lg">
              <h2 className="font-editorial text-2xl font-normal text-[#141C19]">
                Scope & Inclusions
              </h2>
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {service.includes.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-2xl bg-[#F7F4EC] p-4 border border-[#E2DDD1] text-sm text-[#141C19]"
                  >
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#0D7A57] mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card variant="forest" padding="lg" className="sticky top-24 bg-arch-dark space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C7DE8A]">
                  Transparent Base Rate
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-editorial text-4xl sm:text-5xl text-[#F7F4EC]">
                    {formatPKR(service.basePrice)}
                  </span>
                  <span className="text-xs text-[#F7F4EC]/70">/ {service.priceUnit}</span>
                </div>
              </div>

              <div className="space-y-3 border-y border-white/15 py-5 text-xs text-[#F7F4EC]/90">
                <p className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#C7DE8A]" />
                  Admin-reviewed provider credentials
                </p>
                <p className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#C7DE8A]" />
                  Dedicated booking &amp; resolution support
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-[#C7DE8A]" />
                  Live slot tracking & instant status alerts
                </p>
              </div>

              <Button
                fullWidth
                size="lg"
                variant="lime"
                onClick={() => navigate(`/customer/book/${service.id}`)}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Book This Service
              </Button>
              <p className="text-center text-[11px] text-[#F7F4EC]/65">
                Settle via Sahulat Wallet or Cash on Completion
              </p>
            </Card>
          </div>
        </div>
      </div>

      <section className="space-y-5">
        <div>
          <h2 className="font-editorial text-3xl text-[#141C19]">
            Available Verified Specialists ({matchingProviders.length})
          </h2>
          <p className="text-sm text-[#5C6963]">
            Select a specialist directly or compare availability during booking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchingProviders.map((prov) => (
            <ProviderCard
              key={prov.id}
              provider={prov}
              onBook={(p) => navigate(`/customer/book/${service.id}?providerId=${p.id}`)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-5 border-t border-[#E2DDD1] pt-10">
        <h2 className="font-editorial text-3xl text-[#141C19]">Related Services</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {related.map((item) => (
            <ServiceCard key={item.id} service={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
