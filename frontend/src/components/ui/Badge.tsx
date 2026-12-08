import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant =
  | 'emerald'
  | 'mint'
  | 'gold'
  | 'royal'
  | 'neutral'
  | 'danger'
  | 'warning';

const badgeStyles: Record<BadgeVariant, string> = {
  emerald: 'bg-[#0C2E24] text-[#C7DE8A] border-[#0C2E24]',
  mint: 'bg-[#ECF4D6] text-[#141C19] border-[#C7DE8A]',
  gold: 'bg-[#C7DE8A] text-[#141C19] border-[#B2CA71]',
  royal: 'bg-[#E5ECE8] text-[#0C2E24] border-[#C5D4CC]',
  neutral: 'bg-[#EFEAE0] text-[#5C6963] border-[#DDD7C8]',
  danger: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  warning: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function Badge({ variant = 'mint', children, icon, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold tracking-wide whitespace-nowrap',
        badgeStyles[variant],
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}
