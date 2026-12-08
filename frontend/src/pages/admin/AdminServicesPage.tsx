import { useEffect, useState } from 'react';
import { Plus, ToggleLeft, ToggleRight } from 'lucide-react';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { PageHeader } from '@/components/common/PageHeader';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_CATEGORIES, DEMO_SERVICES } from '@/data/demoData';
import { adminApi } from '@/services/api/adminApi';
import { servicesApi } from '@/services/api/servicesApi';
import type { ApiErrorPayload, ServiceCategory, ServiceItem } from '@/types';
import { formatPKR } from '@/utils/format';

export function AdminServicesPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<ServiceCategory[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_CATEGORIES : []
  );
  const [services, setServices] = useState<ServiceItem[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_SERVICES : []
  );
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatTagline, setNewCatTagline] = useState('');
  const [newCatPrice, setNewCatPrice] = useState('2000');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([
      servicesApi.getCategories(),
      servicesApi.getServices({ includeInactive: true, limit: 100 }),
    ])
      .then(([catRes, srvRes]) => {
        if (!active) return;
        setCategories(catRes.categories);
        setServices(srvRes.items);
      })
      .catch(() => {
        // Leave empty
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    setIsSaving(true);
    try {
      if (sessionMode === 'demo_preview') {
        const entry: ServiceCategory = {
          id: `cat_${Date.now()}`,
          slug: newCatName.trim().toLowerCase().replace(/\s+/g, '-'),
          name: newCatName.trim(),
          tagline: newCatTagline.trim() || 'Managed household specialty',
          iconName: 'ShieldCheck',
          activeProvidersCount: 0,
          startingPrice: Number(newCatPrice) || 2000,
          accentColor: 'emerald',
        };
        setCategories((prev) => [...prev, entry]);
        showToast({ title: 'Category added (UI Preview)', variant: 'info' });
        setCatModalOpen(false);
        setNewCatName('');
        setNewCatTagline('');
        return;
      }

      const res = await adminApi.createCategory({
        name: newCatName.trim(),
        tagline: newCatTagline.trim(),
        startingPrice: Number(newCatPrice) || 2000,
        accentColor: 'emerald',
      });
      setCategories((prev) => [...prev, res.category]);
      showToast({ title: 'Category created', variant: 'success' });
      setCatModalOpen(false);
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Creation failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleServiceActive = async (serviceId: string) => {
    const target = services.find((s) => s.id === serviceId);
    if (!target) return;

    if (sessionMode === 'demo_preview') {
      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? { ...s, isActive: !s.isActive } : s))
      );
      showToast({ title: 'Service catalog visibility toggled (UI Preview)', variant: 'info' });
      return;
    }

    try {
      const res = await adminApi.toggleServiceStatus(serviceId, !target.isActive);
      setServices((prev) => prev.map((s) => (s.id === serviceId ? res.service : s)));
      showToast({ title: 'Service visibility updated', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Toggle failed', description: apiErr.message, variant: 'error' });
    }
  };

  const columns: TableColumn<ServiceItem>[] = [
    {
      key: 'title',
      header: 'Service Package',
      render: (s) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E2DDD1] bg-[#EFEAE0]">
            <ServiceVisual categoryName={s.categoryName} alt={s.title} className="h-full w-full" />
          </div>
          <div>
            <p className="font-semibold text-[#141C19]">{s.title}</p>
            <p className="text-xs text-[#5C6963]">{s.categoryName}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Base Rate',
      align: 'right',
      render: (s) => <span className="font-mono font-bold">{formatPKR(s.basePrice)}</span>,
    },
    {
      key: 'bookings',
      header: 'Bookings',
      align: 'center',
      render: (s) => <span className="font-mono">{s.bookingsCount.toLocaleString()}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <Badge variant={s.isActive ? 'emerald' : 'neutral'}>
          {s.isActive ? 'Active' : 'Hidden'}
        </Badge>
      ),
    },
    {
      key: 'toggle',
      header: 'Action',
      align: 'right',
      render: (s) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void toggleServiceActive(s.id)}
          leftIcon={
            s.isActive ? (
              <ToggleRight className="h-4 w-4 text-[#0D7A57]" />
            ) : (
              <ToggleLeft className="h-4 w-4 text-[#5C6963]" />
            )
          }
        >
          {s.isActive ? 'Disable' : 'Enable'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        title="Services & Categories Management"
        subtitle="Govern platform-wide service categories, base pricing templates, and visibility."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Services Management' }]}
        actions={
          <Button onClick={() => setCatModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            New Category
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <Card key={cat.id} padding="sm" className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECF4D6] text-[#0D7A57]">
              <CategoryIcon name={cat.iconName} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#141C19] truncate">{cat.name}</p>
              <p className="text-[11px] text-[#5C6963] truncate">{cat.tagline}</p>
              <p className="mt-1 font-mono text-xs font-bold text-[#0D7A57]">
                From {formatPKR(cat.startingPrice)}
              </p>
            </div>
          </Card>
        ))}
      </div>

      <Table columns={columns} data={services} getRowKey={(s) => s.id} />

      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Create Service Category"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" isLoading={isSaving} onClick={() => void handleAddCategory()}>
              Create Category
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Category Name"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="e.g. Solar Panel Cleaning"
          />
          <Input
            label="Tagline"
            value={newCatTagline}
            onChange={(e) => setNewCatTagline(e.target.value)}
            placeholder="Deionized water wash & inverter inspection"
          />
          <Input
            label="Starting Price (PKR)"
            type="number"
            value={newCatPrice}
            onChange={(e) => setNewCatPrice(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
