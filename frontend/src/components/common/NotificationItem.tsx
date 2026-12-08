import {
  Bell,
  CalendarCheck,
  CreditCard,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { NotificationItemData } from '@/types';
import { cn } from '@/utils/cn';
import { formatRelativeTime } from '@/utils/format';

export interface NotificationItemProps {
  notification: NotificationItemData;
  onClick?: (notification: NotificationItemData) => void;
  compact?: boolean;
}

export function NotificationItem({
  notification,
  onClick,
  compact = false,
}: NotificationItemProps) {
  const icon = (() => {
    switch (notification.category) {
      case 'booking':
        return <CalendarCheck className="h-4 w-4 text-[#0D7A57]" />;
      case 'payment':
        return <CreditCard className="h-4 w-4 text-[#0C2E24]" />;
      case 'verification':
        return <ShieldCheck className="h-4 w-4 text-[#0C2E24]" />;
      case 'review':
        return <Star className="h-4 w-4 text-[#0D7A57]" />;
      default:
        return <Bell className="h-4 w-4 text-[#0C2E24]" />;
    }
  })();

  return (
    <button
      type="button"
      onClick={() => onClick?.(notification)}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl text-left transition-all cursor-pointer',
        compact ? 'p-3' : 'p-4 border border-[#E2DDD1]',
        notification.isRead
          ? 'bg-[#FDFCF8] hover:bg-[#EFEAE0]/60'
          : 'bg-[#ECF4D6]/60 hover:bg-[#ECF4D6]'
      )}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDFCF8] border border-[#E2DDD1]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-bold text-[#141C19]">{notification.title}</p>
          <span className="shrink-0 font-mono text-[10px] font-medium text-[#5C6963]">
            {formatRelativeTime(notification.createdAt)}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[#5C6963] leading-relaxed line-clamp-2">
          {notification.message}
        </p>
      </div>
      {!notification.isRead && (
        <span
          aria-label="Unread"
          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#0D7A57]"
        />
      )}
    </button>
  );
}
