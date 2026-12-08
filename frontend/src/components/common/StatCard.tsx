import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  accent?: 'emerald' | 'royal' | 'gold' | 'forest';
  trend?: string;
  className?: string;
}

const iconTone: Record<NonNullable<StatCardProps['accent']>, string> = {
  emerald: 'bg-[#ECF4D6] text-[#0C2E24]',
  royal: 'bg-[#EFEAE0] text-[#0C2E24]',
  gold: 'bg-[#C7DE8A]/55 text-[#141C19]',
  forest: 'bg-[#0C2E24] text-[#C7DE8A]',
};

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'emerald',
  trend,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'group rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] p-5 transition-all duration-200 hover:border-[#0C2E24]/35 hover:shadow-[var(--shadow-editorial)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C6963]">
          {label}
        </p>
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105',
            iconTone[accent]
          )}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 font-editorial text-3xl sm:text-[2.15rem] font-normal text-[#141C19] tracking-tight truncate leading-none">
        {value}
      </p>

      {(subtext || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EAE5DA] pt-2.5 text-xs">
          {subtext && <span className="text-[#5C6963] truncate">{subtext}</span>}
          {trend && (
            <span className="rounded-full bg-[#ECF4D6] px-2 py-0.5 text-[11px] font-bold text-[#0C2E24] shrink-0">
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
