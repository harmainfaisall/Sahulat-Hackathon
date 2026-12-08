import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();

export function PublicFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0C2E24] text-[#F7F4EC] bg-arch-dark">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <BrandLogo theme="light" showTagline />
            <p className="font-editorial text-2xl sm:text-3xl text-[#F7F4EC] max-w-md leading-snug">
              Trusted craftspeople and effortless home stewardship across Pakistan.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C7DE8A]/35 bg-[#143D30] px-4 py-1.5 text-xs font-semibold text-[#C7DE8A]">
              <ShieldCheck className="h-4 w-4" />
              Admin-Reviewed Home Concierge
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DE8A]">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F7F4EC]/75">
              <li>
                <Link to="/services" className="hover:text-[#C7DE8A] transition-colors">
                  Explore Services
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-[#C7DE8A] transition-colors">
                  Track Booking
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#C7DE8A] transition-colors">
                  About Sahulat
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#C7DE8A] transition-colors">
                  Contact Concierge
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DE8A]">
              Membership
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F7F4EC]/75">
              <li>
                <Link to="/register?role=provider" className="hover:text-[#C7DE8A] transition-colors">
                  Become a Partner
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#C7DE8A] transition-colors">
                  Customer Sign Up
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#C7DE8A] transition-colors">
                  Member Portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DE8A]">
              Regional Concierge
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F7F4EC]/75">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#C7DE8A] mt-0.5" />
                <span>Lahore · Karachi · Islamabad · Rawalpindi · Faisalabad</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#C7DE8A]" />
                <span className="font-mono text-xs">+92 (42) 111-724-852</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#C7DE8A]" />
                <span>concierge@sahulat.pk</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#F7F4EC]/60">
          <p>© {CURRENT_YEAR} Sahulat Technologies Pakistan. All rights reserved.</p>
          <p className="font-mono uppercase tracking-wider">Sahulat Urban Concierge</p>
        </div>
      </div>
    </footer>
  );
}
