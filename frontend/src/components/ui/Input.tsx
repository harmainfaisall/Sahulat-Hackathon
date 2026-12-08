import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  enablePasswordToggle?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    rightSlot,
    enablePasswordToggle = false,
    type = 'text',
    className,
    id,
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === 'password' && enablePasswordToggle;
  const effectiveType = isPasswordField && showPassword ? 'text' : type;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C6963]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <div className="pointer-events-none absolute left-3.5 flex items-center text-[#5C6963]">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          type={effectiveType}
          className={cn(
            'h-11 w-full rounded-xl border bg-[#FDFCF8] px-3.5 text-sm text-[#141C19] placeholder:text-[#5C6963]/65 transition-all focus:outline-none focus:ring-2 focus:ring-[#0C2E24]/15',
            error
              ? 'border-[#B91C1C] focus:border-[#991B1B]'
              : 'border-[#D9D3C4] hover:border-[#0C2E24]/50 focus:border-[#0C2E24] focus:bg-white',
            leftIcon ? 'pl-10' : undefined,
            rightSlot || isPasswordField ? 'pr-10' : undefined,
            className
          )}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...rest}
        />
        {isPasswordField ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-lg text-[#5C6963] hover:bg-[#EFEAE0] hover:text-[#141C19] transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        ) : (
          rightSlot && <div className="absolute right-3 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} className="mt-1.5 text-xs font-medium text-[#991B1B]">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-[#5C6963]">
          {hint}
        </p>
      )}
    </div>
  );
});
