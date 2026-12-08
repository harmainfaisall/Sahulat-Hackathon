import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { RatingStars } from '@/components/common/RatingStars';
import { ServiceVisual } from '@/components/services/ServiceVisual';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  CITY_AREAS,
  DEMO_PROVIDERS,
  DEMO_SERVICES,
  DEMO_TIME_SLOTS,
  PAKISTANI_CITIES,
} from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { bookingsApi } from '@/services/api/bookingsApi';
import { providersApi } from '@/services/api/providersApi';
import { servicesApi } from '@/services/api/servicesApi';
import type {
  ApiErrorPayload,
  Booking,
  BookingDraft,
  PaymentMethod,
  ProviderProfile,
  ServiceItem,
} from '@/types';
import { cn } from '@/utils/cn';
import { formatDate, formatPKR } from '@/utils/format';
import { isValidPakistaniPhone } from '@/utils/validation';

const STEP_LABELS = [
  'Service',
  'Provider',
  'Date',
  'Time Slot',
  'Address',
  'Notes',
  'Review',
  'Confirm',
] as const;

function getUpcomingDates(count = 7): string[] {
  const dates: string[] = [];
  const today = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function BookingWizard() {
  const { serviceId: routeServiceId } = useParams<{ serviceId?: string }>();
  const [searchParams] = useSearchParams();
  const initialProviderId = searchParams.get('providerId') || '';

  const { user, sessionMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const upcomingDates = useMemo(() => getUpcomingDates(7), []);

  const [step, setStep] = useState<number>(() => {
    if (routeServiceId && initialProviderId) return 3;
    if (routeServiceId) return 2;
    return 1;
  });

  const [draft, setDraft] = useState<BookingDraft>(() => ({
    serviceId: routeServiceId || DEMO_SERVICES[0].id,
    providerId: initialProviderId || '',
    scheduledDate: upcomingDates[0],
    timeSlot: DEMO_TIME_SLOTS[0].label,
    city: user?.city || 'Lahore',
    area: user?.area || CITY_AREAS['Lahore'][0],
    addressLine: '',
    landmark: '',
    contactPhone: user?.phone || '',
    notes: '',
    paymentMethod: 'wallet',
  }));

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [isLayoutPreviewOnly, setIsLayoutPreviewOnly] = useState(false);

  const [servicesCatalog, setServicesCatalog] = useState<ServiceItem[]>(DEMO_SERVICES);
  const [providersCatalog, setProvidersCatalog] = useState<ProviderProfile[]>(DEMO_PROVIDERS);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([
      servicesApi.getServices({ limit: 50 }),
      providersApi.getProviders({ limit: 50 }),
    ])
      .then(([srvRes, provRes]) => {
        if (!active) return;
        const loadedServices = srvRes.items.length > 0 ? srvRes.items : DEMO_SERVICES;
        const loadedProviders = provRes.items.length > 0 ? provRes.items : DEMO_PROVIDERS;
        setServicesCatalog(loadedServices);
        setProvidersCatalog(loadedProviders);

        setDraft((prev) => {
          const validService = loadedServices.find((s) => s.id === prev.serviceId);
          const matchedProvider = loadedProviders.find((p) => p.id === (initialProviderId || prev.providerId));
          let nextServiceId = validService ? validService.id : loadedServices[0].id;
          if (!routeServiceId && matchedProvider) {
            const provService = loadedServices.find(
              (s) =>
                matchedProvider.offerings.some((o) => o.serviceId === s.id) ||
                matchedProvider.categories.includes(s.categoryName)
            );
            if (provService) nextServiceId = provService.id;
          }
          return {
            ...prev,
            serviceId: nextServiceId,
          };
        });
      })
      .catch(() => {
        // Keep current catalog if backend unreachable
      });
    return () => {
      active = false;
    };
  }, [sessionMode, routeServiceId, initialProviderId]);

  const selectedService = useMemo(
    () => servicesCatalog.find((s) => s.id === draft.serviceId) || servicesCatalog[0],
    [servicesCatalog, draft.serviceId]
  );

  const eligibleProviders = useMemo(() => {
    const matches = providersCatalog.filter(
      (p) =>
        p.offerings.some((o) => o.serviceId === selectedService.id) ||
        p.categories.includes(selectedService.categoryName)
    );
    return matches.length > 0 ? matches : providersCatalog;
  }, [providersCatalog, selectedService]);

  const selectedProvider = useMemo(
    () =>
      eligibleProviders.find((p) => p.id === draft.providerId) ||
      providersCatalog.find((p) => p.id === draft.providerId) ||
      eligibleProviders[0],
    [eligibleProviders, providersCatalog, draft.providerId]
  );

  const activePrice = useMemo(() => {
    const customOffering = selectedProvider.offerings.find(
      (o) => o.serviceId === selectedService.id
    );
    return customOffering ? customOffering.price : selectedService.basePrice;
  }, [selectedProvider, selectedService]);

  const platformFee = Math.round(activePrice * 0.05);
  const totalAmount = activePrice + platformFee;

  const validateCurrentStep = (): boolean => {
    const errs: Record<string, string> = {};
    if (step === 1 && !draft.serviceId) errs.serviceId = 'Please choose a service.';
    if (step === 2 && !selectedProvider) errs.providerId = 'Please choose a provider.';
    if (step === 3 && !draft.scheduledDate) errs.scheduledDate = 'Select an available date.';
    if (step === 4 && !draft.timeSlot) errs.timeSlot = 'Select an arrival window.';
    if (step === 5) {
      if (!draft.city) errs.city = 'Select your city.';
      if (!draft.area.trim()) errs.area = 'Enter your sector or area.';
      if (draft.addressLine.trim().length < 6) {
        errs.addressLine = 'Enter full house/flat & street details.';
      }
      if (!isValidPakistaniPhone(draft.contactPhone)) {
        errs.contactPhone = 'Enter a valid Pakistani phone e.g. 0300-1234567.';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step === 2 && !draft.providerId && selectedProvider) {
      setDraft((prev) => ({ ...prev, providerId: selectedProvider.id }));
    }
    setStep((s) => Math.min(8, s + 1));
  };

  const handleBack = () => {
    setSubmitError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmitBooking = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const payload: BookingDraft = {
      ...draft,
      providerId: selectedProvider.id,
    };

    try {
      const response = await bookingsApi.createBooking(payload);
      setConfirmedBooking(response.booking);
      setIsLayoutPreviewOnly(false);
      showToast({
        title: `Booking Confirmed: ${response.booking.referenceCode}`,
        description: 'Real-time updates will appear in your notifications.',
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setSubmitError(
        apiErr.message ||
          'Booking could not be created because the Sahulat backend API is not reachable.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreviewStep8Layout = () => {
    setIsLayoutPreviewOnly(true);
    setSubmitError(null);
    setConfirmedBooking({
      id: 'preview_only',
      referenceCode: 'UI-PREVIEW-ONLY',
      serviceId: selectedService.id,
      serviceTitle: selectedService.title,
      categoryName: selectedService.categoryName,
      customerId: user?.id || 'preview',
      customerName: user?.fullName || 'Preview Customer',
      customerPhone: draft.contactPhone,
      providerId: selectedProvider.id,
      providerName: selectedProvider.fullName,
      providerVerified: selectedProvider.verificationStatus === 'verified',
      city: draft.city,
      area: draft.area,
      addressLine: draft.addressLine || 'Sample Address Preview',
      landmark: draft.landmark,
      scheduledDate: draft.scheduledDate,
      timeSlot: draft.timeSlot,
      notes: draft.notes,
      amount: activePrice,
      platformFee,
      totalAmount,
      paymentMethod: draft.paymentMethod,
      paymentStatus: 'pending',
      status: 'Pending',
      timeline: [
        {
          status: 'Pending',
          label: 'UI Preview Layout Only — Not persisted to backend',
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const areaSuggestions = CITY_AREAS[draft.city] || ['Main Boulevard', 'Model Town', 'Phase 1'];

  return (
    <div className="space-y-6">
      <Card padding="sm">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {STEP_LABELS.map((label, index) => {
            const stepNum = index + 1;
            const isCompleted = step > stepNum || Boolean(confirmedBooking);
            const isCurrent = step === stepNum && !confirmedBooking;
            return (
              <button
                key={label}
                type="button"
                disabled={stepNum > step || Boolean(confirmedBooking)}
                onClick={() => stepNum < step && setStep(stepNum)}
                className={cn(
                  'flex flex-col items-center rounded-xl p-2 text-center transition-all',
                  isCurrent && 'bg-[#0C2E24] text-[#F7F4EC]',
                  isCompleted && 'bg-[#ECF4D6] text-[#141C19] cursor-pointer',
                  !isCurrent && !isCompleted && 'opacity-45 cursor-not-allowed'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold',
                    isCompleted
                      ? 'bg-[#0C2E24] text-[#C7DE8A]'
                      : isCurrent
                        ? 'bg-[#C7DE8A] text-[#141C19]'
                        : 'bg-[#E2DDD1] text-[#5C6963]'
                  )}
                >
                  {isCompleted ? '✓' : stepNum}
                </span>
                <span className="mt-1 text-[10px] font-bold truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <Card padding="lg">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 1 — Select Service Package
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Choose the exact service scope you would like to schedule.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {servicesCatalog.map((srv) => {
                    const selected = draft.serviceId === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, serviceId: srv.id, providerId: '' }))
                        }
                        className={cn(
                          'flex flex-col justify-between overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                          selected
                            ? 'border-[#0C2E24] bg-[#ECF4D6]/55 ring-1 ring-[#0C2E24]'
                            : 'border-[#E2DDD1] bg-[#F7F4EC] hover:bg-white'
                        )}
                      >
                        <div className="h-28 w-full overflow-hidden bg-[#EFEAE0]">
                          <ServiceVisual
                            categoryName={srv.categoryName}
                            alt={srv.title}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="mint">{srv.categoryName}</Badge>
                              <RatingStars rating={srv.rating} />
                            </div>
                            <p className="mt-2 font-editorial text-xl text-[#141C19]">{srv.title}</p>
                            <p className="mt-1 text-xs text-[#5C6963] line-clamp-2">
                              {srv.shortDescription}
                            </p>
                          </div>
                          <p className="mt-3 font-mono text-sm font-bold text-[#0D7A57]">
                            {formatPKR(srv.basePrice)} · {srv.estimatedDuration}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 2 — Choose Verified Specialist
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Specialists matched for {selectedService.title}.
                  </p>
                </div>
                <div className="space-y-3">
                  {eligibleProviders.map((prov) => {
                    const isSelected = selectedProvider?.id === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, providerId: prov.id }))}
                        className={cn(
                          'flex w-full flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          isSelected
                            ? 'border-[#0C2E24] bg-[#ECF4D6]/60 ring-1 ring-[#0C2E24]'
                            : 'border-[#E2DDD1] bg-[#F7F4EC] hover:bg-white'
                        )}
                      >
                        <div className="flex items-center gap-3.5">
                          <Avatar
                            name={prov.fullName}
                            verified={prov.verificationStatus === 'verified'}
                            size="md"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-editorial text-xl text-[#141C19]">
                                {prov.fullName}
                              </span>
                              {prov.verificationStatus === 'verified' && (
                                <BadgeCheck className="h-4 w-4 text-[#0D7A57]" />
                              )}
                            </div>
                            <p className="text-xs text-[#5C6963]">
                              {prov.city} · {prov.experienceYears} yrs · {prov.responseTimeLabel}
                            </p>
                            <RatingStars rating={prov.rating} reviewsCount={prov.reviewsCount} />
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-[11px] text-[#5C6963]">Rate</p>
                          <p className="font-mono text-base font-bold text-[#0D7A57]">
                            {formatPKR(
                              prov.offerings.find((o) => o.serviceId === selectedService.id)?.price ||
                                selectedService.basePrice
                            )}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 3 — Select Available Date
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Choose a date from {selectedProvider.fullName}’s weekly availability.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {upcomingDates.map((isoDate) => {
                    const selected = draft.scheduledDate === isoDate;
                    const dayObj = new Date(isoDate);
                    const dayShort = dayObj.toLocaleDateString('en-US', { weekday: 'short' });
                    return (
                      <button
                        key={isoDate}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, scheduledDate: isoDate }))}
                        className={cn(
                          'rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          selected
                            ? 'border-[#0C2E24] bg-[#0C2E24] text-[#F7F4EC] shadow-md'
                            : 'border-[#E2DDD1] bg-[#F7F4EC] text-[#141C19] hover:bg-white'
                        )}
                      >
                        <p
                          className={cn(
                            'text-[11px] font-bold uppercase tracking-wider',
                            selected ? 'text-[#C7DE8A]' : 'text-[#5C6963]'
                          )}
                        >
                          {dayShort}
                        </p>
                        <p className="mt-1 font-editorial text-xl">{formatDate(isoDate)}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 4 — Choose Arrival Window
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Select a convenient arrival slot on {formatDate(draft.scheduledDate)}.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DEMO_TIME_SLOTS.map((slot) => {
                    const selected = draft.timeSlot === slot.label;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setDraft((prev) => ({ ...prev, timeSlot: slot.label }))}
                        className={cn(
                          'flex items-center justify-between rounded-2xl border p-4 text-left transition-all',
                          !slot.isAvailable && 'opacity-45 bg-[#EFEAE0] cursor-not-allowed',
                          slot.isAvailable &&
                            (selected
                              ? 'border-[#0C2E24] bg-[#ECF4D6] ring-1 ring-[#0C2E24] cursor-pointer'
                              : 'border-[#E2DDD1] bg-[#F7F4EC] hover:bg-white cursor-pointer')
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 text-[#0D7A57]" />
                          <span className="font-mono text-sm font-bold text-[#141C19]">
                            {slot.label}
                          </span>
                        </div>
                        <Badge variant={slot.isAvailable ? 'mint' : 'neutral'}>
                          {slot.isAvailable ? 'Open' : 'Booked'}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 5 — Residence Address
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Provide exact neighborhood and house/apartment instructions for arrival.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="City"
                    value={draft.city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        city: nextCity,
                        area: CITY_AREAS[nextCity]?.[0] || '',
                      }));
                    }}
                    options={PAKISTANI_CITIES.map((c) => ({ label: c, value: c }))}
                    error={fieldErrors.city}
                  />
                  <Select
                    label="Sector / Neighborhood"
                    value={draft.area}
                    onChange={(e) => setDraft((prev) => ({ ...prev, area: e.target.value }))}
                    options={areaSuggestions.map((a) => ({ label: a, value: a }))}
                    error={fieldErrors.area}
                  />
                </div>

                <Input
                  label="House / Apartment & Street Address"
                  value={draft.addressLine}
                  onChange={(e) => setDraft((prev) => ({ ...prev, addressLine: e.target.value }))}
                  placeholder="e.g. House 42-B, Street 9, Sector K"
                  leftIcon={<MapPin className="h-4 w-4" />}
                  error={fieldErrors.addressLine}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nearby Landmark (Optional)"
                    value={draft.landmark}
                    onChange={(e) => setDraft((prev) => ({ ...prev, landmark: e.target.value }))}
                    placeholder="e.g. Opposite Park Gate 2"
                  />
                  <Input
                    label="Contact Phone"
                    value={draft.contactPhone}
                    onChange={(e) => setDraft((prev) => ({ ...prev, contactPhone: e.target.value }))}
                    placeholder="0300-8421904"
                    error={fieldErrors.contactPhone}
                  />
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 6 — Access & Prep Notes
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Share gate pass instructions, floor info, or appliance details.
                  </p>
                </div>

                <textarea
                  rows={5}
                  value={draft.notes}
                  onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Two 1.5 Ton inverter units on first floor. Security guard at main gate issues visitor slip."
                  className="w-full rounded-2xl border border-[#D9D3C4] bg-[#FDFCF8] p-4 text-sm text-[#141C19] focus:border-[#0C2E24] focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  {[
                    'Please bring a 10ft ladder',
                    'Call 15 mins before arrival',
                    'Society gate pass needed',
                  ].map((quickNote) => (
                    <button
                      key={quickNote}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          notes: prev.notes ? `${prev.notes}. ${quickNote}` : quickNote,
                        }))
                      }
                      className="rounded-full border border-[#D9D3C4] bg-[#F7F4EC] px-3.5 py-1.5 text-xs font-semibold text-[#141C19] hover:border-[#0C2E24] hover:bg-[#C7DE8A] cursor-pointer transition-colors"
                    >
                      + {quickNote}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 7 — Review Concierge Brief
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Verify schedule, address, and payment method before final confirmation.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E2DDD1] bg-[#F7F4EC] p-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6963]">Service</span>
                    <span className="font-bold text-[#141C19]">{selectedService.title}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6963]">Specialist</span>
                    <span className="font-bold text-[#141C19]">{selectedProvider.fullName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6963]">Date & Slot</span>
                    <span className="font-mono font-bold text-[#0D7A57]">
                      {formatDate(draft.scheduledDate)} · {draft.timeSlot}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6963]">Address</span>
                    <span className="font-medium text-right text-[#141C19]">
                      {draft.addressLine}, {draft.area}, {draft.city}
                    </span>
                  </div>
                  {draft.notes && (
                    <div className="border-t border-[#E2DDD1] pt-2 text-xs text-[#5C6963]">
                      <strong className="text-[#141C19]">Notes:</strong> {draft.notes}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          value: 'wallet',
                          title: 'Sahulat Wallet',
                          desc: 'Idempotent wallet checkout with instant receipt',
                        },
                        {
                          value: 'cash_on_completion',
                          title: 'Cash on Completion',
                          desc: 'Pay in PKR after inspecting finished work',
                        },
                      ] as Array<{ value: PaymentMethod; title: string; desc: string }>
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, paymentMethod: opt.value }))}
                        className={cn(
                          'rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          draft.paymentMethod === opt.value
                            ? 'border-[#0C2E24] bg-[#ECF4D6]/65 ring-1 ring-[#0C2E24]'
                            : 'border-[#E2DDD1] bg-[#FDFCF8] hover:bg-[#F7F4EC]'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Wallet className="h-4 w-4 text-[#0D7A57]" />
                          <span className="text-sm font-bold text-[#141C19]">{opt.title}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C6963]">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 8 && !confirmedBooking && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-editorial text-3xl text-[#141C19]">
                    Step 8 — Confirm & Dispatch
                  </h2>
                  <p className="text-xs text-[#5C6963]">
                    Submitting dispatches your booking to the Sahulat backend API for persisted
                    confirmation.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/55 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0C2E24]">
                    <ShieldCheck className="h-5 w-5 text-[#0D7A57]" />
                    Booking Protection Active
                  </div>
                  <p className="text-xs text-[#5C6963] leading-relaxed">
                    Your booking receives an official <code className="font-mono">SHL-</code>{' '}
                    reference only upon verified backend confirmation.
                  </p>
                </div>

                {submitError && (
                  <div className="space-y-3">
                    <ErrorState
                      title="Backend Submission Required"
                      message={submitError}
                      onRetry={() => void handleSubmitBooking()}
                    />
                    {sessionMode === 'demo_preview' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/60 p-4 text-xs">
                        <span className="text-[#141C19]">
                          Inspect Step 8 Confirmation UI layout prior to backend setup?
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handlePreviewStep8Layout}
                          leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#0D7A57]" />}
                        >
                          Preview Receipt Layout
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  fullWidth
                  size="lg"
                  variant="lime"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmitBooking()}
                  rightIcon={<CheckCircle2 className="h-4.5 w-4.5" />}
                >
                  Confirm & Submit Booking ({formatPKR(totalAmount)})
                </Button>
              </div>
            )}

            {confirmedBooking && (
              <div className="space-y-6 text-center py-4 animate-fade-up">
                {isLayoutPreviewOnly && (
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-2.5 text-xs font-bold text-[#92400E]">
                    UI LAYOUT PREVIEW ONLY — No real booking was persisted because the backend API
                    is offline.
                  </div>
                )}

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ECF4D6] text-[#0C2E24]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D7A57]">
                    Reference: {confirmedBooking.referenceCode}
                  </p>
                  <h2 className="mt-1 font-editorial text-3xl text-[#141C19]">
                    {isLayoutPreviewOnly
                      ? 'Booking Confirmation Screen Preview'
                      : 'Booking Confirmed & Dispatched!'}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#5C6963] max-w-md mx-auto">
                    {confirmedBooking.providerName} has been notified for{' '}
                    {formatDate(confirmedBooking.scheduledDate)} ({confirmedBooking.timeSlot}).
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => navigate('/customer/bookings')}>View My Bookings</Button>
                  <Button variant="outline" onClick={() => navigate('/customer/services')}>
                    Book Another Service
                  </Button>
                </div>
              </div>
            )}

            {!confirmedBooking && (
              <div className="mt-8 flex items-center justify-between border-t border-[#EAE5DA] pt-5">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  disabled={step === 1}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                {step < 8 && (
                  <Button onClick={handleNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Continue to Step {step + 1}
                  </Button>
                )}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card variant="stone" className="sticky top-24 space-y-4">
            <div className="flex items-center justify-between border-b border-[#DCD5C5] pb-3">
              <p className="font-editorial text-xl text-[#141C19]">Concierge Summary</p>
              <Badge variant="emerald">Step {step}/8</Badge>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-[#0D7A57] mt-0.5" />
                <div>
                  <p className="text-[#5C6963]">Service Package</p>
                  <p className="font-bold text-[#141C19]">{selectedService.title}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <BadgeCheck className="h-4 w-4 shrink-0 text-[#0D7A57] mt-0.5" />
                <div>
                  <p className="text-[#5C6963]">Specialist</p>
                  <p className="font-bold text-[#141C19]">{selectedProvider.fullName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-[#0C2E24] mt-0.5" />
                <div>
                  <p className="text-[#5C6963]">Schedule Window</p>
                  <p className="font-mono font-semibold text-[#141C19]">
                    {formatDate(draft.scheduledDate)} · {draft.timeSlot}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#0D7A57] mt-0.5" />
                <div>
                  <p className="text-[#5C6963]">Neighborhood</p>
                  <p className="font-semibold text-[#141C19]">
                    {draft.area}, {draft.city}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-[#DCD5C5] pt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5C6963]">Service Rate</span>
                <span className="font-mono font-semibold text-[#141C19]">
                  {formatPKR(activePrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6963]">Concierge & Guarantee Fee</span>
                <span className="font-mono font-semibold text-[#141C19]">
                  {formatPKR(platformFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#DCD5C5] pt-2 text-sm font-bold text-[#141C19]">
                <span>Estimated Total</span>
                <span className="font-mono text-[#0D7A57]">{formatPKR(totalAmount)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
