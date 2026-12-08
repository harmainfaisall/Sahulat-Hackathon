import { cn } from '@/utils/cn';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const sizeClasses: Record<NonNullable<LoadingSpinnerProps['size']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-7 w-7 border-[2.5px]',
  lg: 'h-10 w-10 border-[3px]',
};

export function LoadingSpinner({ size = 'md', label, className }: LoadingSpinnerProps) {
  return (
    <div className={cn('inline-flex flex-col items-center justify-center gap-2.5', className)}>
      <span
        role="status"
        aria-label={label || 'Loading'}
        className={cn(
          'inline-block animate-spin rounded-full border-[#0C2E24]/20 border-t-[#0C2E24]',
          sizeClasses[size]
        )}
      />
      {label && <span className="text-xs font-medium text-[#5C6963]">{label}</span>}
    </div>
  );
}
