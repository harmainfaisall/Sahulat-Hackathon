import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#CFC8B7] bg-[#FDFCF8] px-6 py-14 text-center bg-arch-lattice',
        className
      )}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#EFEAE0] text-[#0C2E24] ring-1 ring-[#0C2E24]/15">
        {icon || (
          <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true">
            <path
              d="M11 32V18C11 13.029 15.029 9 20 9C24.971 9 29 13.029 29 18V32"
              stroke="#0C2E24"
              strokeWidth="1.8"
            />
            <circle cx="20" cy="20" r="3.5" fill="#C7DE8A" stroke="#0C2E24" strokeWidth="1.5" />
          </svg>
        )}
      </div>
      <h3 className="font-editorial text-2xl font-normal text-[#141C19]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5C6963] leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
