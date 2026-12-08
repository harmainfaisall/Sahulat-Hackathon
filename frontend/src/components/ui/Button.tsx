import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold' | 'lime';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0C2E24] text-[#F7F4EC] hover:bg-[#0D7A57] shadow-sm shadow-[#0C2E24]/15 border border-[#0C2E24] hover:border-[#0D7A57]',
  secondary:
    'bg-[#EFEAE0] text-[#141C19] hover:bg-[#E5DEC9] border border-[#DBD4C5]',
  outline:
    'bg-[#FDFCF8] text-[#141C19] hover:bg-[#EFEAE0]/70 border border-[#D4CEC0] hover:border-[#0C2E24]',
  ghost: 'bg-transparent text-[#141C19] hover:bg-[#EFEAE0]/70 border border-transparent',
  danger: 'bg-[#991B1B] text-white hover:bg-[#7F1D1D] border border-transparent',
  gold: 'bg-[#C7DE8A] text-[#141C19] hover:bg-[#b9d472] border border-[#B2CA71] font-semibold',
  lime: 'bg-[#C7DE8A] text-[#141C19] hover:bg-[#b9d472] border border-[#B2CA71] font-semibold',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs rounded-full gap-1.5',
  md: 'h-11 px-5 text-sm rounded-full gap-2',
  lg: 'h-12 px-7 text-sm sm:text-base rounded-full gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    disabled,
    children,
    type = 'button',
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'group/btn inline-flex items-center justify-center font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0C2E24] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EC] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.985] cursor-pointer',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon && (
        <span className="transition-transform duration-200 group-hover/btn:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </button>
  );
});
