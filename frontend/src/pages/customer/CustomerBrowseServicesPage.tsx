import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceCard } from '@/components/services/ServiceCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_CATEGORIES, DEMO_SERVICES } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { servicesApi } from '@/services/api/servicesApi';
import type { ServiceCategory, ServiceItem } from '@/types';

export function CustomerBrowseServicesPage() {
  const navigate = useNavigate();
  const { sessionMode } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [services, setServices] = useState<ServiceItem[]>(DEMO_SERVICES);
  const [categories, setCategories] = useState<ServiceCategory[]>(DEMO_CATEGORIES);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([servicesApi.getServices({ limit: 50 }), servicesApi.getCategories()])
      .then(([srvRes, catRes]) => {
        if (!active) return;
        setServices(srvRes.items);
        setCategories(catRes.categories);
      })
      .catch(() => {
        // Retain fallback if offline
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((srv) => {
      if (q && !`${srv.title} ${srv.categoryName} ${srv.shortDescription}`.toLowerCase().includes(q)) {
        return false;
      }
      if (category && srv.categoryName !== category) return false;
      return true;
    });
  }, [services, query, category]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Browse Services"
        subtitle="Select any service to inspect inclusions or jump straight into the 8-step booking wizard."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'Browse Services' }]}
        actions={
          <Button onClick={() => navigate('/customer/book')} leftIcon={<Plus className="h-4 w-4" />}>
            Custom Booking
          </Button>
        }
      />

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AC service, cleaning, plumbing..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm font-medium focus:border-[#0D7A57] focus:outline-none cursor-pointer"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((srv) => (
          <ServiceCard
            key={srv.id}
            service={srv}
            actionBasePath="/services"
            onBook={(item) => navigate(`/customer/book/${item.id}`)}
          />
        ))}
      </div>
    </div>
  );
}
