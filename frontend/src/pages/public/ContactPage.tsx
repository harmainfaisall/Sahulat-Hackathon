import { useState, type FormEvent } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PAKISTANI_CITIES } from '@/data/demoData';
import { useToast } from '@/hooks/useToast';
import { publicApi } from '@/services/api/publicApi';
import type { ApiErrorPayload } from '@/types';
import { isValidEmail } from '@/utils/validation';

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Lahore');
  const [topic, setTopic] = useState('Booking Support');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    if (!isValidEmail(email)) nextErrors.email = 'Please provide a valid email address.';
    if (message.trim().length < 12) nextErrors.message = 'Please add at least 12 characters.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const res = await publicApi.submitContact({
        name: name.trim(),
        email: email.trim(),
        city,
        topic,
        message: message.trim(),
      });
      setSubmitted(true);
      showToast({
        title: 'Inquiry sent',
        description: res.message,
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({
        title: 'Could not submit inquiry',
        description: apiErr.message,
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <Badge variant="mint">24/7 Concierge Desk</Badge>
          <h1 className="font-editorial text-4xl sm:text-5xl font-normal text-[#141C19]">
            We’re Here to Help.
          </h1>
          <p className="text-sm text-[#5C6963] leading-relaxed">
            Questions about an active booking, provider verification documents, or wallet
            transactions? Message our regional coordinators.
          </p>

          <div className="space-y-3">
            {[
              { city: 'Lahore HQ', addr: '45-C Gulberg III, Main Boulevard', icon: <MapPin className="h-4.5 w-4.5 text-[#0D7A57]" /> },
              { city: 'Karachi Desk', addr: 'Marine Drive, Clifton Block 4', icon: <MapPin className="h-4.5 w-4.5 text-[#0D7A57]" /> },
              { city: 'Support Hotline', addr: '+92 (42) 111-724-852', icon: <Phone className="h-4.5 w-4.5 text-[#0C2E24]" /> },
              { city: 'Email Support', addr: 'concierge@sahulat.pk', icon: <Mail className="h-4.5 w-4.5 text-[#0D7A57]" /> },
            ].map((item) => (
              <div
                key={item.city}
                className="flex items-start gap-3 rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFEAE0]">
                  {item.icon}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
                    {item.city}
                  </p>
                  <p className="text-sm font-semibold text-[#141C19]">{item.addr}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <Card padding="lg">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECF4D6] text-[#0C2E24]">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="font-editorial text-3xl text-[#141C19]">
                  Inquiry Ready for Dispatch
                </h2>
                <p className="text-sm text-[#5C6963] max-w-md mx-auto">
                  Thank you, {name}. Your inquiry for {city} ({topic}) has been validated in the UI.
                </p>
                <Button variant="outline" onClick={() => setSubmitted(false)}>
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-editorial text-2xl text-[#141C19]">
                  Send a Message to Sahulat Concierge
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Saad Ahmed"
                    error={errors.name}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    error={errors.email}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    options={PAKISTANI_CITIES.map((c) => ({ label: c, value: c }))}
                  />
                  <Select
                    label="Topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    options={[
                      { label: 'Booking Support', value: 'Booking Support' },
                      { label: 'Provider Onboarding', value: 'Provider Onboarding' },
                      { label: 'Wallet & Refunds', value: 'Wallet & Refunds' },
                      { label: 'Enterprise Partnership', value: 'Enterprise Partnership' },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C6963]">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your booking reference or question..."
                    className="w-full rounded-xl border border-[#D9D3C4] bg-[#FDFCF8] p-3.5 text-sm text-[#141C19] focus:border-[#0C2E24] focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.message}</p>
                  )}
                </div>

                <Button type="submit" size="lg" isLoading={isSubmitting} rightIcon={<Send className="h-4 w-4" />}>
                  Submit Message
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
