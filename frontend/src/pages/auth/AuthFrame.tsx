import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { EDITORIAL_IMAGES } from '@/assets/serviceImages';
import { BrandLogo } from '@/components/common/BrandLogo';

export interface AuthFrameProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthFrame({ title, subtitle, children }: AuthFrameProps) {
  return (
    <div className="min-h-screen bg-[#F7F4EC] lg:grid lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0C2E24] p-10 text-[#F7F4EC] bg-arch-dark">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <BrandLogo theme="light" showTagline />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back Home
            </Link>
          </div>

          <div className="overflow-hidden rounded-t-[120px] rounded-b-2xl border border-white/15 aspect-[16/10]">
            <img
              src={EDITORIAL_IMAGES.heroTechnician}
              alt="Sahulat technician inspecting a home air conditioning unit"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C7DE8A]/35 bg-[#143D30] px-3.5 py-1 text-xs font-semibold text-[#C7DE8A]">
              <ShieldCheck className="h-4 w-4" />
              Urban Concierge
            </div>
            <h2 className="font-editorial text-4xl font-normal leading-tight">
              Trusted Craftsmanship &amp; Effortless Living.
            </h2>
          </div>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/6 p-5">
          {[
            'Real-time booking status updates from acceptance to completion',
            'Dedicated portals for homeowners, technicians, and operations',
            'Admin-reviewed provider documents & clear PKR payment tracking',
          ].map((point) => (
            <p key={point} className="flex items-center gap-2.5 text-xs text-[#F7F4EC]/85">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C7DE8A]" />
              <span>{point}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-center px-4 py-8 sm:px-8 lg:col-span-7 lg:px-14">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <BrandLogo showTagline />
            <Link to="/" className="inline-flex items-center gap-1 text-xs font-bold text-[#0C2E24]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>

          <div className="rounded-3xl border border-[#E2DDD1] bg-[#FDFCF8] p-6 sm:p-9 shadow-[var(--shadow-editorial)]">
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal text-[#141C19]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6963]">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
