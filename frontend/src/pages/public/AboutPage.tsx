import { useNavigate } from 'react-router-dom';
import { BadgeCheck, ShieldCheck, Users, MapPin, ArrowRight } from 'lucide-react';
import { EDITORIAL_IMAGES } from '@/assets/serviceImages';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl bg-[#0C2E24] text-[#F7F4EC] bg-arch-dark">
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
          <Badge variant="gold" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Our Standard
          </Badge>
          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.05]">
            Raising the Craft & Trust of Home Stewardship in Pakistan.
          </h1>
          <p className="max-w-xl text-sm sm:text-base text-[#F7F4EC]/80 leading-relaxed">
            Sahulat replaces word-of-mouth guesswork and erratic pricing with dignified local
            professionals, verified credentials, and concierge-grade reliability.
          </p>
        </div>
        <div className="lg:col-span-5 min-h-[260px]">
          <img
            src={EDITORIAL_IMAGES.heroTechnician}
            alt="Verified Sahulat technician servicing a home air conditioner"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: 'Document Screening',
            desc: 'Providers submit identity and skill certification documents for operations administrator review prior to verification.',
            icon: <BadgeCheck className="h-6 w-6 text-[#0C2E24]" />,
          },
          {
            title: 'City & Area Matching',
            desc: 'Neighborhood-aware service discovery across Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, and surrounding sectors.',
            icon: <MapPin className="h-6 w-6 text-[#0C2E24]" />,
          },
          {
            title: 'Protected Payment Ledger',
            desc: 'Clear PKR wallet and cash-on-completion records alongside step-by-step live booking status updates.',
            icon: <Users className="h-6 w-6 text-[#0C2E24]" />,
          },
        ].map((item) => (
          <Card key={item.title} padding="lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ECF4D6]">
              {item.icon}
            </div>
            <h2 className="mt-4 font-editorial text-2xl text-[#141C19]">{item.title}</h2>
            <p className="mt-2 text-sm text-[#5C6963] leading-relaxed">{item.desc}</p>
          </Card>
        ))}
      </section>

      <section className="flex flex-col sm:flex-row items-center justify-between gap-6 rounded-3xl border border-[#E2DDD1] bg-[#EFEAE0] p-8 sm:p-10">
        <div>
          <h2 className="font-editorial text-3xl text-[#141C19]">
            Questions about booking or joining Sahulat?
          </h2>
          <p className="mt-1 text-sm text-[#5C6963]">
            Connect directly with our Urban Concierge support team across major Pakistani cities.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Button variant="outline" onClick={() => navigate('/contact')}>
            Contact Us
          </Button>
          <Button onClick={() => navigate('/services')} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Explore Services
          </Button>
        </div>
      </section>
    </div>
  );
}
