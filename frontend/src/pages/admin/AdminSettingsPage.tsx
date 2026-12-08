import { useEffect, useState, type FormEvent } from 'react';
import { Save, Shield } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/api/adminApi';
import type { ApiErrorPayload } from '@/types';

export function AdminSettingsPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [customerFeePct, setCustomerFeePct] = useState('5');
  const [commissionPct, setCommissionPct] = useState('8');
  const [cancellationCutoffHours, setCancellationCutoffHours] = useState('2');
  const [supportEmail, setSupportEmail] = useState('concierge@sahulat.pk');
  const [supportHotline, setSupportHotline] = useState('+92 (42) 111-724-852');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getSettings()
      .then((res) => {
        if (!active) return;
        setCustomerFeePct(String(res.settings.customerPlatformFeePercent));
        setCommissionPct(String(res.settings.providerCommissionPercent));
        setCancellationCutoffHours(String(res.settings.freeCancelCutoffHours));
        setSupportEmail(res.settings.supportEmail);
        setSupportHotline(res.settings.supportHotline);
      })
      .catch(() => {
        // Keep defaults
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (sessionMode === 'demo_preview') {
      showToast({
        title: 'Platform settings updated (UI Preview)',
        description: 'Connect backend /admin/settings endpoint to persist global rules.',
        variant: 'info',
      });
      return;
    }

    setIsSaving(true);
    try {
      await adminApi.updateSettings({
        customerPlatformFeePercent: Number(customerFeePct),
        providerCommissionPercent: Number(commissionPct),
        freeCancelCutoffHours: Number(cancellationCutoffHours),
        supportEmail: supportEmail.trim(),
        supportHotline: supportHotline.trim(),
      });
      showToast({
        title: 'Platform settings saved',
        description: 'Fee rates and support rules updated in MongoDB.',
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Save failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        subtitle="Configure marketplace fee & commission rules, cancellation policies, and support endpoints."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Settings' }]}
      />

      <Card padding="lg" className="max-w-2xl">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="h-5 w-5 text-[#0C2E24]" />
          <h2 className="font-display text-lg font-bold text-[#141C19]">
            Marketplace Governance Policy
          </h2>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Customer Platform Fee (%)"
              type="number"
              min={0}
              max={25}
              value={customerFeePct}
              onChange={(e) => setCustomerFeePct(e.target.value)}
            />
            <Input
              label="Provider Commission (%)"
              type="number"
              min={0}
              max={30}
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
            />
            <Input
              label="Free Cancel Window (Hours)"
              type="number"
              min={0}
              max={48}
              value={cancellationCutoffHours}
              onChange={(e) => setCancellationCutoffHours(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Concierge Support Email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
            />
            <Input
              label="Support Hotline"
              value={supportHotline}
              onChange={(e) => setSupportHotline(e.target.value)}
            />
          </div>

          <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" />}>
            Save Governance Settings
          </Button>
        </form>
      </Card>
    </div>
  );
}
