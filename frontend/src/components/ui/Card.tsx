import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type CardVariant = 'surface' | 'ivory' | 'mint' | 'forest' | 'ledger' | 'stone' | 'lime';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
  children: ReactNode;
}

const variantMap: Record<CardVariant, string> = {
  surface: 'bg-[#FDFCF8] border border-[#E2DDD1] shadow-[var(--shadow-editorial)]',
  ivory: 'bg-[#F7F4EC] border border-[#DDD7C8]',
  stone: 'bg-[#EFEAE0] border border-[#DCD5C5]',
  mint: 'bg-[#ECF4D6]/65 border border-[#C7DE8A]/80',
  lime: 'bg-[#C7DE8A] text-[#141C19] border border-[#B2CA71]',
  forest: 'bg-[#0C2E24] text-[#F7F4EC] border border-[#194A3B] shadow-[var(--shadow-lifted)]',
  ledger: 'bg-[#FDFCF8] border border-[#DDD7C8] border-t-2 border-t-[#0C2E24]',
};

const padMap: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  variant = 'surface',
  padding = 'md',
  hoverable = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl transition-all duration-300',
        variantMap[variant],
        padMap[padding],
        hoverable && 'hover:-translate-y-0.5 hover:shadow-[var(--shadow-lifted)] hover:border-[#0C2E24]/35',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
