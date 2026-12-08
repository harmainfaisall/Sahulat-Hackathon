import { useEffect, useState } from 'react';
import { Calendar, MapPin, Plus, Save, X } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DEMO_PROVIDERS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { providersApi } from '@/services/api/providersApi';
import type { ApiErrorPayload, AvailabilityDay } from '@/types';

function toHourPercent(time: string): number {
  const [hStr, mStr] = time.split(':');
  const mins = Number(hStr) * 60 + Number(mStr);
  const startMin = 6 * 60; // 06:00
  const spanMin = 17 * 60; // up to 23:00
  return Math.max(0, Math.min(100, Math.round(((mins - startMin) / spanMin) * 100)));
}

export function ProviderAvailabilityPage() {
  const { user, sessionMode } = useAuth();
  const { showToast } = useToast();

  const [schedule, setSchedule] = useState<AvailabilityDay[]>(
    DEMO_PROVIDERS[0].weeklyAvailability
  );
  const [areas, setAreas] = useState<string[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_PROVIDERS[0].serviceAreas : []
  );
  const [cityName, setCityName] = useState(user?.city || DEMO_PROVIDERS[0].city);
  const [newArea, setNewArea] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    providersApi
      .getMyProfile()
      .then((res) => {
        if (!active) return;
        if (res.provider.weeklyAvailability?.length) {
          setSchedule(res.provider.weeklyAvailability);
        }
        setAreas(res.provider.serviceAreas || []);
        setCityName(res.provider.city);
      })
      .catch(() => {
        // Keep defaults
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const toggleDay = (idx: number) => {
    setSchedule((prev) => prev.map((d, i) => (i === idx ? { ...d, enabled: !d.enabled } : d)));
  };

  const updateTime = (idx: number, field: 'startTime' | 'endTime', value: string) => {
    setSchedule((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)));
  };

  const addArea = () => {
    const cleaned = newArea.trim();
    if (!cleaned || areas.includes(cleaned)) return;
    setAreas((prev) => [...prev, cleaned]);
    setNewArea('');
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (sessionMode === 'demo_preview') {
        showToast({
          title: 'Availability updated in UI preview',
          description: 'Connect backend /providers/me/availability to persist live slots.',
          variant: 'info',
        });
        return;
      }
      await providersApi.updateMyAvailability(schedule, areas);
      showToast({ title: 'Availability schedule saved', variant: 'success' });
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
        title="Availability Calendar & Zones"
        subtitle="Visualize your weekly working hours (06:00–23:00) and active service neighborhoods."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Availability' }]}
        actions={
          <Button
            isLoading={isSaving}
            onClick={() => void handleSave()}
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Schedule
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#0D7A57]" />
              <h2 className="font-editorial text-2xl text-[#141C19]">Weekly Coverage Calendar</h2>
            </div>
            <span className="font-mono text-[11px] text-[#5C6963]">06:00 — 23:00 Grid</span>
          </div>

          <div className="space-y-3">
            {schedule.map((row, idx) => {
              const leftPct = toHourPercent(row.startTime);
              const rightPct = toHourPercent(row.endTime);
              const widthPct = Math.max(8, rightPct - leftPct);

              return (
                <div
                  key={row.day}
                  className="rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-3 min-w-24 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.enabled}
                        onChange={() => toggleDay(idx)}
                        className="h-4 w-4 accent-[#0C2E24]"
                      />
                      <span className="font-editorial text-xl text-[#141C19]">{row.day}</span>
                    </label>

                    {row.enabled ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={row.startTime}
                          onChange={(e) => updateTime(idx, 'startTime', e.target.value)}
                          className="rounded-xl border border-[#D9D3C4] bg-[#FDFCF8] px-3 py-1.5 font-mono text-xs"
                        />
                        <span className="text-xs text-[#5C6963]">to</span>
                        <input
                          type="time"
                          value={row.endTime}
                          onChange={(e) => updateTime(idx, 'endTime', e.target.value)}
                          className="rounded-xl border border-[#D9D3C4] bg-[#FDFCF8] px-3 py-1.5 font-mono text-xs"
                        />
                      </div>
                    ) : (
                      <span className="rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-semibold text-[#5C6963]">
                        Off Duty
                      </span>
                    )}
                  </div>

                  {/* Visual Availability Timeline Bar */}
                  <div className="relative h-2.5 w-full rounded-full bg-[#E5DEC9] overflow-hidden">
                    {row.enabled && (
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className="absolute inset-y-0 rounded-full bg-[#0C2E24] transition-all duration-300"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card variant="stone" padding="lg" className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#0C2E24]" />
            <h2 className="font-editorial text-2xl text-[#141C19]">
              Service Neighborhoods
            </h2>
          </div>
          <p className="text-xs text-[#5C6963]">
            Customers searching these sectors in {cityName} see your profile first.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Add sector e.g. Bahria Town"
              className="h-10 flex-1 rounded-full border border-[#D4CEC0] bg-[#FDFCF8] px-4 text-xs focus:border-[#0C2E24] focus:outline-none"
            />
            <Button size="sm" onClick={addArea} leftIcon={<Plus className="h-3.5 w-3.5" />}>
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {areas.map((area) => (
              <span
                key={area}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B2CA71] bg-[#C7DE8A] px-3.5 py-1.5 text-xs font-bold text-[#141C19]"
              >
                {area}
                <button
                  type="button"
                  onClick={() => setAreas((prev) => prev.filter((a) => a !== area))}
                  aria-label={`Remove ${area}`}
                  className="rounded-full p-0.5 hover:bg-[#0C2E24]/15 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
