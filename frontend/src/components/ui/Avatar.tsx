import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
  tone?: 'emerald' | 'forest' | 'royal' | 'gold';
  className?: string;
}

const sizeMap: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const toneMap: Record<NonNullable<AvatarProps['tone']>, string> = {
  emerald: 'bg-[#0D7A57] text-[#F7F4EC]',
  forest: 'bg-[#0C2E24] text-[#C7DE8A]',
  royal: 'bg-[#1F3A30] text-[#F7F4EC]',
  gold: 'bg-[#C7DE8A] text-[#141C19]',
};

export function Avatar({
  name,
  src,
  size = 'md',
  verified = false,
  tone = 'forest',
  className,
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgFailed(true)}
          className={cn('rounded-full object-cover border border-[#E2DDD1]', sizeMap[size])}
        />
      ) : (
        <div
          aria-label={name}
          className={cn(
            'flex items-center justify-center rounded-full font-editorial text-lg font-normal tracking-tight ring-1 ring-[#0C2E24]/15',
            sizeMap[size],
            toneMap[tone]
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {verified && (
        <span
          title="CNIC & Skill Verified"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FDFCF8] shadow-sm ring-1 ring-[#E2DDD1]"
        >
          <BadgeCheck className="h-4 w-4 text-[#0D7A57] fill-[#ECF4D6]" />
        </span>
      )}
    </div>
  );
}
