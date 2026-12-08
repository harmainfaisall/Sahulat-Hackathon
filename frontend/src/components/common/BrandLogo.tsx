import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

export interface BrandLogoProps {
  to?: string;
  theme?: 'dark' | 'light';
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  to = '/',
  theme = 'dark',
  showTagline = false,
  className,
}: BrandLogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-3 group', className)}>
      <span
        className={cn(
          'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-transform duration-300 group-hover:scale-[1.04]',
          theme === 'light'
            ? 'bg-[#143D30] border-[#C7DE8A]/45'
            : 'bg-[#0C2E24] border-[#0C2E24]'
        )}
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M10 28V16C10 11.582 13.582 8 18 8C22.418 8 26 11.582 26 16V28"
            stroke="#C7DE8A"
            strokeWidth="2"
          />
          <path
            d="M14.5 28V17.5C14.5 15.567 16.067 14 18 14C19.933 14 21.5 15.567 21.5 17.5V28"
            stroke="#F7F4EC"
            strokeWidth="1.6"
          />
          <circle cx="18" cy="18.5" r="2" fill="#C7DE8A" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-editorial text-2xl tracking-tight',
            theme === 'light' ? 'text-[#F7F4EC]' : 'text-[#141C19]'
          )}
        >
          Sahulat<span className="text-[#0D7A57]">.</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-0.5 text-[9px] font-bold uppercase tracking-[0.22em]',
              theme === 'light' ? 'text-[#C7DE8A]/85' : 'text-[#5C6963]'
            )}
          >
            Urban Concierge
          </span>
        )}
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex focus:outline-none">
      {content}
    </Link>
  );
}
