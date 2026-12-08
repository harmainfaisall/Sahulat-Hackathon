import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, options, placeholder, className, id, ...rest },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C6963]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'h-11 w-full appearance-none rounded-xl border bg-[#FDFCF8] pl-3.5 pr-10 text-sm text-[#141C19] transition-all focus:outline-none focus:ring-2 focus:ring-[#0C2E24]/15 cursor-pointer',
            error
              ? 'border-[#B91C1C] focus:border-[#991B1B]'
              : 'border-[#D9D3C4] hover:border-[#0C2E24]/50 focus:border-[#0C2E24] focus:bg-white',
            className
          )}
          aria-invalid={Boolean(error)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6963]" />
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-[#991B1B]">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-[#5C6963]">{hint}</p>}
    </div>
  );
});
