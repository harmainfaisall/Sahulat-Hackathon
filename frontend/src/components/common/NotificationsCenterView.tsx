import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { NotificationItem } from '@/components/common/NotificationItem';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/utils/cn';

export function NotificationsCenterView({ roleLabel, dashboardRoot }: { roleLabel: string; dashboardRoot: string }) {
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visibleList = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.isRead);
    return notifications;
  }, [notifications, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`Real-time booking, payment, and platform updates (${unreadCount} unread).`}
        breadcrumbs={[{ label: roleLabel, to: dashboardRoot }, { label: 'Notifications' }]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refreshNotifications()}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void markAllAsRead()}
                leftIcon={<CheckCheck className="h-4 w-4" />}
              >
                Mark all read
              </Button>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={() => void refreshNotifications()} />}

      <div className="flex items-center gap-2">
        {(['all', 'unread'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-bold capitalize transition-colors cursor-pointer',
              filter === tab
                ? 'bg-[#0C2E24] text-[#C7DE8A]'
                : 'border border-[#D9D3C4] bg-[#FDFCF8] text-[#5C6963] hover:text-[#141C19]'
            )}
          >
            {tab === 'all' ? `All (${notifications.length})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {visibleList.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-7 w-7" />}
          title="All caught up"
          description={
            filter === 'unread'
              ? 'You have no unread notifications.'
              : 'Persisted notifications from bookings and payments will appear here.'
          }
        />
      ) : (
        <Card padding="sm" className="space-y-2 bg-[#F7F4EC]">
          {visibleList.map((item) => (
            <NotificationItem
              key={item.id}
              notification={item}
              onClick={(clicked) => {
                void markAsRead(clicked.id);
                if (clicked.actionPath) navigate(clicked.actionPath);
              }}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
