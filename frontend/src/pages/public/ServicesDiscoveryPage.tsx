import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Filter, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { ServiceCard } from '@/components/services/ServiceCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProviderCardSkeleton } from '@/components/ui/Skeleton';
import {
  DEMO_CATEGORIES,
  DEMO_PROVIDERS,
  DEMO_SERVICES,
  PAKISTANI_CITIES,
} from '@/data/demoData';
import { providersApi } from '@/services/api/providersApi';
import { servicesApi } from '@/services/api/servicesApi';
import type { ProviderProfile, ServiceItem } from '@/types';
import { cn } from '@/utils/cn';
import { formatPKR } from '@/utils/format';

export function ServicesDiscoveryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'services' | 'providers'>(
    searchParams.get('tab') === 'providers' ? 'providers' : 'services'
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || '');
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [minRating, setMinRating] = useState<number>(0);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'rating_desc'>('popular');

  const [services, setServices] = useState<ServiceItem[]>(DEMO_SERVICES);
  const [providers, setProviders] = useState<ProviderProfile[]>(DEMO_PROVIDERS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCatalog = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [srvRes, provRes] = await Promise.all([
        servicesApi.getServices({ limit: 50 }),
        providersApi.getProviders({ limit: 50 }),
      ]);
      setServices(srvRes.items);
      setProviders(provRes.items);
      setApiNotice(null);
    } catch {
      setServices(DEMO_SERVICES);
      setProviders(DEMO_PROVIDERS);
      setApiNotice('Showing temporary catalog preview data until backend /services API is connected.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      servicesApi.getServices({ limit: 50 }),
      providersApi.getProviders({ limit: 50 }),
    ])
      .then(([srvRes, provRes]) => {
        if (!active) return;
        setServices(srvRes.items);
        setProviders(provRes.items);
        setApiNotice(null);
      })
      .catch(() => {
        if (!active) return;
        setServices(DEMO_SERVICES);
        setProviders(DEMO_PROVIDERS);
        setApiNotice(
          'Showing temporary catalog preview data until backend /services API is connected.'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (activeTab === 'providers') nextParams.set('tab', 'providers');
    if (searchQuery.trim()) nextParams.set('q', searchQuery.trim());
    if (selectedCategory) nextParams.set('category', selectedCategory);
    if (selectedCity) nextParams.set('city', selectedCity);
    setSearchParams(nextParams, { replace: true });
  }, [activeTab, searchQuery, selectedCategory, selectedCity, setSearchParams]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services
      .filter((s) => {
        if (q && !`${s.title} ${s.categoryName} ${s.shortDescription}`.toLowerCase().includes(q)) {
          return false;
        }
        if (selectedCategory && s.categoryName !== selectedCategory) return false;
        if (selectedCity && !s.popularCities.includes(selectedCity)) return false;
        if (s.basePrice > maxPrice) return false;
        if (s.rating < minRating) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.basePrice - b.basePrice;
        if (sortBy === 'price_desc') return b.basePrice - a.basePrice;
        if (sortBy === 'rating_desc') return b.rating - a.rating;
        return b.bookingsCount - a.bookingsCount;
      });
  }, [services, searchQuery, selectedCategory, selectedCity, maxPrice, minRating, sortBy]);

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return providers
      .filter((p) => {
        if (
          q &&
          !`${p.fullName} ${p.primaryCategory} ${p.headline} ${p.city} ${p.serviceAreas.join(' ')}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        if (
          selectedCategory &&
          p.primaryCategory !== selectedCategory &&
          !p.categories.includes(selectedCategory)
        ) {
          return false;
        }
        if (selectedCity && p.city !== selectedCity) return false;
        if (p.startingPrice > maxPrice) return false;
        if (p.rating < minRating) return false;
        if (verifiedOnly && p.verificationStatus !== 'verified') return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.startingPrice - b.startingPrice;
        if (sortBy === 'price_desc') return b.startingPrice - a.startingPrice;
        if (sortBy === 'rating_desc') return b.rating - a.rating;
        return b.completedJobs - a.completedJobs;
      });
  }, [providers, searchQuery, selectedCategory, selectedCity, maxPrice, minRating, verifiedOnly, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedCity('');
    setMaxPrice(15000);
    setMinRating(0);
    setVerifiedOnly(false);
    setSortBy('popular');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="rounded-3xl border border-[#E2DDD1] bg-[#FDFCF8] p-6 sm:p-8 shadow-[var(--shadow-editorial)] bg-arch-lattice">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <Badge variant="mint" icon={<SlidersHorizontal className="h-3.5 w-3.5" />}>
              Sahulat Directory
            </Badge>
            <h1 className="mt-3 font-editorial text-4xl sm:text-5xl font-normal text-[#141C19]">
              Discover Curated Services & Verified Pros
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6963]">
              Filter by neighborhood, PKR budget, verified standing, and client rating.
            </p>
          </div>

          <div className="inline-flex rounded-full border border-[#D4CEC0] bg-[#F7F4EC] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={cn(
                'rounded-full px-5 py-2 text-xs font-bold transition-colors cursor-pointer',
                activeTab === 'services'
                  ? 'bg-[#0C2E24] text-[#C7DE8A]'
                  : 'text-[#5C6963] hover:text-[#141C19]'
              )}
            >
              Services ({filteredServices.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('providers')}
              className={cn(
                'rounded-full px-5 py-2 text-xs font-bold transition-colors cursor-pointer',
                activeTab === 'providers'
                  ? 'bg-[#0C2E24] text-[#C7DE8A]'
                  : 'text-[#5C6963] hover:text-[#141C19]'
              )}
            >
              Providers ({filteredProviders.length})
            </button>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0D7A57]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search service, specialist, or sector..."
              className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm text-[#141C19] focus:border-[#0C2E24] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="h-11 w-full appearance-none rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-3 pr-8 text-sm text-[#141C19] focus:border-[#0C2E24] focus:outline-none cursor-pointer"
            >
              <option value="">All Categories</option>
              {DEMO_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6963]" />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Filter by city"
              className="h-11 w-full appearance-none rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-3 pr-8 text-sm text-[#141C19] focus:border-[#0C2E24] focus:outline-none cursor-pointer"
            >
              <option value="">All Cities</option>
              {PAKISTANI_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6963]" />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={String(minRating)}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Minimum rating"
              className="h-11 w-full appearance-none rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-3 pr-8 text-sm text-[#141C19] focus:border-[#0C2E24] focus:outline-none cursor-pointer"
            >
              <option value="0">Any Rating</option>
              <option value="4.5">4.5★ &amp; above</option>
              <option value="4.8">4.8★ &amp; above</option>
              <option value="4.9">4.9★ Top Tier</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6963]" />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort results"
              className="h-11 w-full appearance-none rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-3 pr-8 text-sm font-semibold text-[#141C19] focus:border-[#0C2E24] focus:outline-none cursor-pointer"
            >
              <option value="popular">Most Popular</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6963]" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAE5DA] pt-4">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-3 text-xs font-semibold text-[#141C19]">
              <span>Budget Ceiling:</span>
              <input
                type="range"
                min={1500}
                max={15000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-[#0C2E24] cursor-pointer"
              />
              <span className="font-mono font-bold text-[#0D7A57]">{formatPKR(maxPrice)}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141C19] cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  if (e.target.checked) setActiveTab('providers');
                }}
                className="h-4 w-4 rounded accent-[#0C2E24]"
              />
              <ShieldCheck className="h-4 w-4 text-[#0D7A57]" />
              Verified Providers Only
            </label>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#5C6963] hover:text-[#0C2E24] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {apiNotice && (
        <p className="mt-4 rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/65 px-4 py-2.5 text-xs text-[#141C19]">
          {apiNotice}
        </p>
      )}

      {errorMsg && (
        <div className="mt-6">
          <ErrorState message={errorMsg} onRetry={() => void loadCatalog()} />
        </div>
      )}

      <div className="mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ProviderCardSkeleton key={idx} />
            ))}
          </div>
        ) : activeTab === 'services' ? (
          filteredServices.length === 0 ? (
            <EmptyState
              icon={<Filter className="h-7 w-7" />}
              title="No matching services found"
              description="Adjust your city, category, or raise your PKR budget filter."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Clear All Filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((srv) => (
                <ServiceCard key={srv.id} service={srv} />
              ))}
            </div>
          )
        ) : filteredProviders.length === 0 ? (
          <EmptyState
            icon={<Filter className="h-7 w-7" />}
            title="No providers match those filters"
            description="Expand your city selection or clear filters to explore all registered pros."
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Clear All Filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProviders.map((prov) => (
              <ProviderCard
                key={prov.id}
                provider={prov}
                onBook={(p) => navigate(`/customer/book?providerId=${p.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
