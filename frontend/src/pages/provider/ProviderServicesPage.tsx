import { useEffect, useState } from 'react';
import { Edit2, Plus, ToggleLeft, ToggleRight } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_CATEGORIES, DEMO_PROVIDERS } from '@/data/demoData';
import { providersApi } from '@/services/api/providersApi';
import { servicesApi } from '@/services/api/servicesApi';
import type { ApiErrorPayload, ProviderServiceOffering, ServiceCategory } from '@/types';
import { formatPKR } from '@/utils/format';

export function ProviderServicesPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [offerings, setOfferings] = useState<ProviderServiceOffering[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_PROVIDERS[0].offerings : []
  );
  const [categories, setCategories] = useState<ServiceCategory[]>(DEMO_CATEGORIES);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [serviceTitle, setServiceTitle] = useState('');
  const [categoryName, setCategoryName] = useState(DEMO_CATEGORIES[0].name);
  const [price, setPrice] = useState('2500');
  const [duration, setDuration] = useState('60 mins');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([providersApi.getMyProfile(), servicesApi.getCategories()])
      .then(([pRes, catRes]) => {
        if (!active) return;
        setOfferings(pRes.provider.offerings || []);
        if (catRes.categories.length > 0) setCategories(catRes.categories);
      })
      .catch(() => {
        // Leave empty
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const openAddModal = () => {
    setEditingIdx(null);
    setServiceTitle('');
    setCategoryName('AC Repair');
    setPrice('2500');
    setDuration('60 mins');
    setModalOpen(true);
  };

  const openEditModal = (idx: number) => {
    const item = offerings[idx];
    setEditingIdx(idx);
    setServiceTitle(item.serviceTitle);
    setCategoryName(item.categoryName);
    setPrice(String(item.price));
    setDuration(item.duration);
    setModalOpen(true);
  };

  const persistOfferings = async (next: ProviderServiceOffering[], successMsg: string) => {
    setIsSaving(true);
    try {
      if (sessionMode === 'demo_preview') {
        setOfferings(next);
        showToast({ title: `${successMsg} (UI Preview)`, variant: 'info' });
        return;
      }
      const res = await providersApi.updateMyOfferings(next);
      setOfferings(res.offerings);
      showToast({ title: successMsg, variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Update failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!serviceTitle.trim() || Number(price) < 300) return;
    const entry: ProviderServiceOffering = {
      serviceId:
        editingIdx !== null
          ? offerings[editingIdx].serviceId
          : `srv_custom_${Date.now().toString().slice(-4)}`,
      serviceTitle: serviceTitle.trim(),
      categoryName,
      price: Number(price),
      duration: duration.trim() || '60 mins',
      isActive: editingIdx !== null ? offerings[editingIdx].isActive : true,
    };

    const next =
      editingIdx !== null
        ? offerings.map((o, i) => (i === editingIdx ? entry : o))
        : [...offerings, entry];

    await persistOfferings(next, editingIdx !== null ? 'Service updated' : 'Service added');
    setModalOpen(false);
  };

  const toggleActive = (idx: number) => {
    const next = offerings.map((o, i) => (i === idx ? { ...o, isActive: !o.isActive } : o));
    void persistOfferings(next, 'Listing status updated');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Services & Pricing"
        subtitle="Manage the packages, rates, and durations shown on your public Sahulat profile."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'My Services' }]}
        actions={
          <Button onClick={openAddModal} leftIcon={<Plus className="h-4 w-4" />}>
            Add Service Listing
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {offerings.map((item, idx) => (
          <Card key={item.serviceId} className="flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="mint">{item.categoryName}</Badge>
                <h3 className="mt-2 font-editorial text-2xl font-normal text-[#141C19]">
                  {item.serviceTitle}
                </h3>
                <p className="mt-1 text-xs text-[#5C6963]">Estimated duration: {item.duration}</p>
              </div>
              <Badge variant={item.isActive ? 'emerald' : 'neutral'}>
                {item.isActive ? 'Active' : 'Paused'}
              </Badge>
            </div>

            <div className="flex items-center justify-between border-t border-[#EAE5DA] pt-4">
              <p className="font-mono text-lg font-bold text-[#0D7A57]">
                {formatPKR(item.price)}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActive(idx)}
                  leftIcon={
                    item.isActive ? (
                      <ToggleRight className="h-4 w-4 text-[#0D7A57]" />
                    ) : (
                      <ToggleLeft className="h-4 w-4 text-[#5C6963]" />
                    )
                  }
                >
                  {item.isActive ? 'Pause' : 'Enable'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditModal(idx)}
                  leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                >
                  Edit Price
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingIdx !== null ? 'Edit Service Listing' : 'New Service Listing'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" isLoading={isSaving} onClick={() => void handleSave()}>
              Save Listing
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Service Title"
            value={serviceTitle}
            onChange={(e) => setServiceTitle(e.target.value)}
            placeholder="e.g. Split AC Gas Top-up & Leak Check"
          />
          <Select
            label="Category"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            options={categories.map((c) => ({ label: c.name, value: c.name }))}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Price (PKR)"
              type="number"
              min={300}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <Input
              label="Duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 60 mins"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
