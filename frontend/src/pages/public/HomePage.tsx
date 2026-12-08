import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Lock,
  MapPin,
  MessageSquareQuote,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react';
import { EDITORIAL_IMAGES } from '@/assets/serviceImages';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { ServiceCard } from '@/components/services/ServiceCard';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PAKISTANI_CITIES } from '@/data/demoData';
import { providersApi } from '@/services/api/providersApi';
import { publicApi } from '@/services/api/publicApi';
import { servicesApi } from '@/services/api/servicesApi';
import type { ProviderProfile, ReviewItem, ServiceCategory, ServiceItem } from '@/types';
import { formatPKR } from '@/utils/format';

interface LiveTotals {
  categories: number;
  services: number;
  providers: number;
}

export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [totals, setTotals] = useState<LiveTotals>({
    categories: 0,
    services: 0,
    providers: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasLiveData, setHasLiveData] = useState(false);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.replace('#', '');
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    Promise.all([
      servicesApi.getCategories(),
      servicesApi.getServices({ limit: 12 }),
      providersApi.getProviders({ verifiedOnly: true, limit: 6 }),
      publicApi.getFeaturedReviews(4),
    ])
      .then(([catRes, srvRes, provRes, revRes]) => {
        if (!active) return;
        setCategories(catRes.categories);
        setServices(srvRes.items);
        setProviders(provRes.items);
        setReviews(revRes.reviews);
        setTotals({
          categories: catRes.categories.length,
          services: srvRes.total || srvRes.items.length,
          providers: provRes.total || provRes.items.length,
        });
        setHasLiveData(true);
      })
      .catch(() => {
        if (!active) return;
        setHasLiveData(false);
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const featuredServices = (
    services.some((s) => s.isFeatured) ? services.filter((s) => s.isFeatured) : services
  ).slice(0, 3);
  const featuredProviders = providers
    .filter((p) => p.verificationStatus === 'verified')
    .slice(0, 3);

  const ratedReviews = reviews.filter((r) => r.rating > 0);
  const averageReviewRating =
    ratedReviews.length > 0
      ? ratedReviews.reduce((sum, item) => sum + item.rating, 0) / ratedReviews.length
      : null;

  const primaryReview = reviews[0];
  const secondaryReviews = reviews.slice(1, 3);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCity) params.set('city', selectedCity);
    navigate(`/services?${params.toString()}`);
  };

  return (
    <div className="overflow-x-hidden bg-[#F7F4EC] text-[#141C19]">
      {/* HERO SECTION + SEARCH & LOCATION SELECTOR */}
      <section className="relative border-b border-[#E2DDD1] bg-[#F7F4EC] bg-arch-lattice pt-8 pb-14 sm:pt-12 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DDD1] pb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[#5C6963]">
            <span>TRUSTED HOME SERVICES IN PAKISTAN</span>
            <span className="inline-flex items-center gap-2 text-[#0C2E24]">
              <span className="h-2 w-2 rounded-full bg-[#0D7A57]" />
              {PAKISTANI_CITIES.slice(0, 5).join(' · ')}
            </span>
          </div>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy, Search, CTAs & Truthful Pillars */}
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <div className="space-y-4">
                <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.15rem] xl:text-[3.45rem] font-normal tracking-tight text-[#141C19] leading-[1.03]">
                  Reliable Home Services.
                  <span className="block italic text-[#0C2E24] mt-1">
                    Professionals You Can Trust.
                  </span>
                </h1>
                <p className="max-w-xl text-base sm:text-lg text-[#5C6963] leading-relaxed">
                  Find skilled, verified professionals for everyday home services. Compare
                  transparent prices, book with confidence, and track your service from start to
                  finish.
                </p>
              </div>

              {/* Concierge Search & City Bar */}
              <form
                onSubmit={handleSearch}
                className="rounded-3xl border border-[#D4CEC0] bg-[#FDFCF8] p-2.5 shadow-[var(--shadow-editorial)]"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 flex items-center">
                    <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#0D7A57]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search for a service..."
                      aria-label="Search for a service"
                      className="h-11 w-full rounded-2xl bg-[#F7F4EC] pl-10 pr-3.5 text-sm text-[#141C19] placeholder:text-[#5C6963]/75 focus:outline-none focus:ring-2 focus:ring-[#0C2E24]/15"
                    />
                  </div>
                  <div className="relative sm:w-52 shrink-0 flex items-center">
                    <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#0C2E24]" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      aria-label="Select your city"
                      className="h-11 w-full appearance-none rounded-2xl bg-[#F7F4EC] pl-9 pr-8 text-sm font-semibold text-[#141C19] whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#0C2E24]/15 cursor-pointer"
                    >
                      <option value="">Select your city</option>
                      {PAKISTANI_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#5C6963]" />
                  </div>
                  <Button type="submit" variant="lime" className="h-11 px-5 shrink-0">
                    Search
                  </Button>
                </div>
              </form>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3.5">
                <Button
                  size="lg"
                  onClick={() => navigate('/services')}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Explore Services
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate('/register?role=provider')}
                  leftIcon={<Briefcase className="h-4 w-4 text-[#0C2E24]" />}
                >
                  Become a Provider
                </Button>
              </div>

              {/* Honest Live-Backed Trust Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#E2DDD1] pt-6">
                <div>
                  <p className="font-editorial text-2xl sm:text-3xl text-[#141C19]">
                    {hasLiveData && totals.services > 0 ? totals.services : 'Fixed'}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#5C6963]">
                    {hasLiveData && totals.services > 0
                      ? 'Listed Services in Catalog'
                      : 'Upfront PKR Rate Cards'}
                  </p>
                </div>
                <div className="sm:border-l sm:border-[#E2DDD1] sm:pl-4">
                  <p className="font-editorial text-2xl sm:text-3xl text-[#0D7A57]">
                    {hasLiveData && totals.providers > 0 ? totals.providers : 'Vetted'}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#5C6963]">
                    {hasLiveData && totals.providers > 0
                      ? 'Verified Professionals'
                      : 'Admin-Reviewed Providers'}
                  </p>
                </div>
                <div className="sm:border-l sm:border-[#E2DDD1] sm:pl-4">
                  <p className="font-editorial text-2xl sm:text-3xl text-[#141C19]">
                    {hasLiveData && averageReviewRating !== null
                      ? `${averageReviewRating.toFixed(1)}★`
                      : 'Live'}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#5C6963]">
                    {hasLiveData && averageReviewRating !== null
                      ? `From ${ratedReviews.length} Published Review${ratedReviews.length > 1 ? 's' : ''}`
                      : 'Order Status Tracking'}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Authentic Technician Photograph + Compact Sample Preview */}
            <div className="lg:col-span-6">
              <div className="mx-auto max-w-xl space-y-3">
                <div className="overflow-hidden rounded-3xl border border-[#D4CEC0] bg-[#EFEAE0] aspect-[3/2] shadow-[var(--shadow-lifted)]">
                  <img
                    src={EDITORIAL_IMAGES.heroTechnician}
                    alt="Uniformed Sahulat technician inspecting a wall-mounted split air conditioner"
                    className="h-full w-full object-cover object-center"
                  />
                </div>

                {/* Visually Connected Compact Demo Preview Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#194A3B] bg-[#0C2E24] p-4 text-[#F7F4EC] shadow-md">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#C7DE8A] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#141C19]">
                        Demo Preview
                      </span>
                      <span className="text-[11px] font-medium text-[#F7F4EC]/75">
                        Sample Booking Experience
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#F7F4EC]">
                      AC Inspection &amp; Service · Step-by-step tracking
                    </p>
                  </div>
                  <Link
                    to="/track"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#FDFCF8] px-4 text-xs font-bold text-[#0C2E24] hover:bg-[#C7DE8A] transition-colors shrink-0"
                  >
                    Try Order Tracker
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICE CATEGORIES */}
      <section className="py-16 sm:py-20 bg-[#FDFCF8] border-b border-[#E2DDD1]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0D7A57]">
                Service Categories
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19] leading-[1.06]">
                Everyday Home Care, Organized by Trade.
              </h2>
              <p className="text-sm sm:text-base text-[#5C6963]">
                Explore household maintenance, technical repair, and personal care categories with
                upfront base rates.
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate('/services')}>
              View All Services
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] animate-pulse"
                />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.slice(0, 8).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/services?category=${encodeURIComponent(cat.name)}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0C2E24]/35 hover:shadow-[var(--shadow-editorial)]"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-[#EFEAE0]">
                    <ServiceVisual
                      categoryName={cat.name}
                      alt={cat.name}
                      imgClassName="transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FDFCF8]/95 text-[#0C2E24] shadow-sm">
                      <CategoryIcon name={cat.iconName} className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="font-editorial text-2xl font-normal text-[#141C19]">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#5C6963] leading-relaxed line-clamp-2">
                        {cat.tagline}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#E2DDD1] pt-3 text-xs">
                      <span className="font-mono font-bold text-[#0D7A57]">
                        From {formatPKR(cat.startingPrice)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0C2E24] group-hover:translate-x-0.5 transition-transform">
                        {hasLiveData && cat.activeProvidersCount > 0
                          ? `${cat.activeProvidersCount} pros`
                          : 'Browse'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-8 text-center">
              <p className="text-sm text-[#5C6963]">
                Categories will load automatically once connected to the Sahulat catalog API.
              </p>
              <Button className="mt-4" variant="outline" onClick={() => navigate('/services')}>
                Open Services Directory
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* FEATURED SERVICES */}
      <section className="py-16 sm:py-20 bg-[#F7F4EC] border-b border-[#E2DDD1]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0D7A57]">
                Transparent Pricing
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19]">
                Featured Home Services
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('/services')}>
              Browse Full Catalog
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-96 rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] animate-pulse"
                />
              ))}
            </div>
          ) : featuredServices.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredServices.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-8 text-center">
              <p className="text-sm text-[#5C6963]">
                Featured services are currently unavailable. Browse the catalog to check live
                availability.
              </p>
              <Button className="mt-4" onClick={() => navigate('/services')}>
                Explore Services
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-[#EFEAE0] border-b border-[#DCD5C5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0C2E24]">
                How It Works
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19]">
                From Booking to Completion in Three Clear Steps.
              </h2>
            </div>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 rounded-full border border-[#0C2E24]/25 bg-[#FDFCF8] px-5 py-2.5 text-xs font-bold text-[#0C2E24] hover:bg-[#0C2E24] hover:text-[#C7DE8A] transition-colors shrink-0"
            >
              Open Order Tracker
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Choose Service & City',
                body: 'Compare listed services, base PKR rates, and included work scope in your city before requesting a specialist.',
              },
              {
                num: '02',
                title: 'Schedule Visit & Payment Method',
                body: 'Select your preferred date, arrival time window, service address, and payment method—Sahulat Wallet or Cash on Completion.',
              },
              {
                num: '03',
                title: 'Track Progress Live',
                body: 'Follow status transitions in real time from pending request to accepted, in progress, and completed.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="flex flex-col justify-between rounded-2xl border border-[#DDD5C4] bg-[#FDFCF8] p-7"
              >
                <div>
                  <span className="font-editorial text-5xl text-[#0D7A57]/65">{step.num}</span>
                  <h3 className="mt-4 font-editorial text-2xl text-[#141C19]">{step.title}</h3>
                  <p className="mt-2.5 text-sm text-[#5C6963] leading-relaxed">{step.body}</p>
                </div>
                <div className="mt-6 h-[1px] w-full bg-[#E2DDD1]" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE SAHULAT */}
      <section className="py-16 sm:py-20 bg-[#FDFCF8] border-b border-[#E2DDD1]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0D7A57]">
              Why Choose Sahulat
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19]">
              Built for Clarity, Accountability, and Respect.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Upfront PKR Rate Cards',
                desc: 'Review base prices, units, and included work items clearly before placing any booking request.',
                icon: <ClipboardCheck className="h-5 w-5 text-[#0D7A57]" />,
              },
              {
                title: 'Document-Reviewed Providers',
                desc: 'Service providers submit identity and trade documents reviewed by operations admins prior to verification.',
                icon: <BadgeCheck className="h-5 w-5 text-[#0D7A57]" />,
              },
              {
                title: 'Real-Time Booking Visibility',
                desc: 'Track order status updates inside your household dashboard or via your booking reference code.',
                icon: <Clock className="h-5 w-5 text-[#0D7A57]" />,
              },
              {
                title: 'Transparent Payment Records',
                desc: 'Choose Sahulat Wallet or Cash on Completion with itemised invoice totals and transaction history.',
                icon: <Wallet className="h-5 w-5 text-[#0D7A57]" />,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-6 space-y-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ECF4D6]">
                  {item.icon}
                </div>
                <h3 className="text-base font-bold text-[#141C19]">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#5C6963] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VERIFIED PROVIDERS SECTION */}
      <section className="py-16 sm:py-20 bg-[#0C2E24] text-[#F7F4EC] bg-arch-dark">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 space-y-3">
              <Badge variant="gold" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Verified Service Professionals
              </Badge>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal leading-tight">
                Skilled Specialists Serving Pakistani Neighborhoods.
              </h2>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Button
                variant="lime"
                size="lg"
                onClick={() => navigate('/services?tab=providers')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Browse Providers
              </Button>
            </div>
          </div>

          {featuredProviders.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onBook={(p) => navigate(`/customer/book?providerId=${p.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/5 p-8 text-center">
              <p className="text-sm text-[#F7F4EC]/85">
                Verified provider profiles appear here after administrator document approval.
              </p>
            </div>
          )}

          {/* Provider Onboarding Invitation */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-2xl border border-white/15 bg-[#143D30] p-6 sm:p-8">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C7DE8A]">
                For Skilled Craftspeople &amp; Technicians
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-normal text-[#F7F4EC]">
                Offer Your Services on Sahulat
              </h3>
              <p className="text-xs sm:text-sm text-[#F7F4EC]/80 leading-relaxed">
                Create a provider account, submit verification documents for admin review, set your
                operating areas and hours, and manage customer bookings from Provider Studio.
              </p>
            </div>
            <Button
              variant="lime"
              size="lg"
              onClick={() => navigate('/register?role=provider')}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="shrink-0"
            >
              Become a Provider
            </Button>
          </div>
        </div>
      </section>

      {/* CUSTOMER TESTIMONIALS (LIVE DB REVIEWS ONLY) */}
      <section className="py-16 sm:py-20 bg-[#F7F4EC] border-b border-[#E2DDD1]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0D7A57]">
                Customer Feedback
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19]">
                Verified Booking Reviews
              </h2>
            </div>
          </div>

          {primaryReview ? (
            <div className="space-y-8">
              <div className="rounded-3xl border border-[#DDD7C8] bg-[#FDFCF8] p-7 sm:p-10 space-y-5 shadow-[var(--shadow-editorial)]">
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, Math.max(1, Math.round(primaryReview.rating))) }).map(
                    (_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-[#0D7A57] text-[#0D7A57]" />
                    )
                  )}
                </div>
                <blockquote className="font-editorial text-2xl sm:text-4xl font-normal text-[#141C19] leading-[1.2]">
                  “{primaryReview.comment}”
                </blockquote>
                <div className="flex items-center gap-3 pt-2">
                  <Avatar name={primaryReview.customerName} size="md" tone="forest" />
                  <div>
                    <p className="text-sm font-bold text-[#141C19]">
                      {primaryReview.customerName}
                    </p>
                    <p className="text-xs text-[#5C6963]">
                      {[primaryReview.customerCity, primaryReview.serviceTitle]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              </div>

              {secondaryReviews.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {secondaryReviews.map((review) => (
                    <div
                      key={review.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-1">
                          {Array.from({
                            length: Math.min(5, Math.max(1, Math.round(review.rating))),
                          }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-[#0D7A57] text-[#0D7A57]" />
                          ))}
                        </div>
                        <p className="text-sm text-[#141C19] leading-relaxed">“{review.comment}”</p>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#E2DDD1] pt-4 text-xs">
                        <span className="font-bold text-[#141C19]">
                          {[review.customerName, review.customerCity].filter(Boolean).join(' · ')}
                        </span>
                        <span className="font-semibold text-[#0D7A57]">{review.providerName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-3xl border border-[#DDD7C8] bg-[#FDFCF8] p-7 sm:p-9">
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECF4D6] text-[#0C2E24]">
                  <MessageSquareQuote className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-editorial text-2xl text-[#141C19]">
                    Authentic Post-Service Reviews
                  </h3>
                  <p className="text-sm text-[#5C6963] leading-relaxed">
                    Sahulat publishes reviews strictly from completed customer bookings—no stock
                    quotes or placeholder testimonials. Completed household ratings appear here
                    automatically.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => navigate('/services')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="shrink-0"
              >
                Explore Services
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* TRUST & SAFETY SECTION */}
      <section className="py-16 sm:py-20 bg-[#FDFCF8]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-[#D4CEC0] bg-[#F7F4EC]">
            <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-[#EFEAE0]">
              <img
                src={EDITORIAL_IMAGES.electrical}
                alt="Gloved technician safely inspecting an electrical breaker panel with a digital meter"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center p-8 sm:p-12 space-y-6">
              <div className="space-y-2">
                <Badge variant="mint" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  Trust &amp; Safety Standards
                </Badge>
                <h2 className="font-editorial text-3xl sm:text-4xl font-normal text-[#141C19]">
                  Designed for Safer Home Visits and Clear Accountability.
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Admin Document Review',
                    desc: 'Providers upload identity and skill proofs for administrator verification before marketplace listing.',
                    icon: <FileCheck2 className="h-4.5 w-4.5 text-[#0D7A57]" />,
                  },
                  {
                    title: 'Role-Separated Workspaces',
                    desc: 'Customer, Provider, and Admin operations are isolated behind authenticated sessions.',
                    icon: <Lock className="h-4.5 w-4.5 text-[#0D7A57]" />,
                  },
                  {
                    title: 'Traceable Order Timeline',
                    desc: 'Every status change and booking note is timestamped in your booking history.',
                    icon: <CheckCircle2 className="h-4.5 w-4.5 text-[#0D7A57]" />,
                  },
                  {
                    title: 'Public Reference Lookup',
                    desc: 'Verify current booking progress anytime using your Sahulat reference number.',
                    icon: <ShieldCheck className="h-4.5 w-4.5 text-[#0D7A57]" />,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <h3 className="text-sm font-bold text-[#141C19]">{item.title}</h3>
                    </div>
                    <p className="text-xs text-[#5C6963] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CALL-TO-ACTION */}
      <section className="py-12 sm:py-16 bg-[#F7F4EC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#C7DE8A] px-6 py-10 sm:px-12 sm:py-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#B2CA71]">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#141C19]">
                Ready to Book Trusted Home Help?
              </h2>
              <p className="text-sm sm:text-base text-[#141C19]/85">
                Explore transparent service rates in your city, apply as a skilled provider, or
                explore the workspace previews.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button size="lg" onClick={() => navigate('/services')}>
                Explore Services
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/register?role=provider')}
              >
                Become a Provider
              </Button>
              <Link
                to="/login"
                className="px-2 text-xs font-bold uppercase tracking-wider text-[#0C2E24] hover:underline"
              >
                Demo Preview
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
