import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  User as UserIcon,
  Wifi,
  WifiOff,
  X,
  ExternalLink,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { DemoModeBanner } from '@/components/common/DemoModeBanner';
import { NotificationItem } from '@/components/common/NotificationItem';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import type { UserRole } from '@/types';
import { cn } from '@/utils/cn';

export interface DashboardNavItem {
  label: string;
  to: string;
  icon: ReactNode;
  end?: boolean;
  badgeCount?: number;
}

export interface DashboardShellProps {
  role: UserRole;
  navItems: DashboardNavItem[];
  notificationsPath: string;
  settingsPath: string;
  children: ReactNode;
}

const roleHeaderMeta: Record<
  UserRole,
  { workspaceLabel: string; badgeVariant: 'mint' | 'gold' | 'royal'; sidebarAccent: string }
> = {
  customer: {
    workspaceLabel: 'Customer Concierge',
    badgeVariant: 'mint',
    sidebarAccent: 'bg-[#0C2E24] text-[#F7F4EC]',
  },
  provider: {
    workspaceLabel: 'Provider Studio',
    badgeVariant: 'gold',
    sidebarAccent: 'bg-[#102820] text-[#F7F4EC]',
  },
  admin: {
    workspaceLabel: 'Admin Operations',
    badgeVariant: 'royal',
    sidebarAccent: 'bg-[#141C19] text-[#F7F4EC]',
  },
};

export function DashboardShell({
  role,
  navItems,
  notificationsPath,
  settingsPath,
  children,
}: DashboardShellProps) {
  const { user, sessionMode, logout } = useAuth();
  const { notifications, unreadCount, socketStatus, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const meta = roleHeaderMeta[role];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarLinks = (isMobile = false) => (
    <nav aria-label={`${role} dashboard navigation`} className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => isMobile && setMobileDrawerOpen(false)}
          title={collapsed && !isMobile ? item.label : undefined}
          className={({ isActive }) =>
            cn(
              'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200',
              isActive
                ? 'bg-[#C7DE8A] text-[#141C19] shadow-xs'
                : 'text-[#F7F4EC]/75 hover:bg-white/8 hover:text-[#F7F4EC]'
            )
          }
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="shrink-0">{item.icon}</span>
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </span>
          {(!collapsed || isMobile) && typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
            <span className="rounded-full bg-[#0D7A57] px-2 py-0.5 text-[10px] font-bold text-[#F7F4EC]">
              {item.badgeCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F4EC] text-[#141C19]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-[#1F3A30] transition-all duration-200 sticky top-0 h-screen bg-arch-dark',
          meta.sidebarAccent,
          collapsed ? 'w-20' : 'w-68'
        )}
      >
        <div className="flex h-18 items-center justify-between border-b border-white/10 px-4">
          {!collapsed ? (
            <BrandLogo theme="light" to="/" />
          ) : (
            <Link to="/" className="mx-auto font-editorial text-2xl text-[#F7F4EC]">
              S<span className="text-[#C7DE8A]">.</span>
            </Link>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-full p-1.5 text-[#F7F4EC]/70 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="mx-auto mt-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {!collapsed && (
          <div className="mx-3 mt-4 rounded-xl bg-white/6 px-3.5 py-2.5 border border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C7DE8A]">
              {meta.workspaceLabel}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[#F7F4EC]/85">
              {user?.city || 'Pakistan'}
            </p>
          </div>
        )}

        {renderSidebarLinks(false)}

        <div className="border-t border-white/10 p-3 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#F7F4EC]/75 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Public Marketplace</span>}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-[#0C2E24]/60 backdrop-blur-xs"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className={cn('flex h-full w-72 flex-col shadow-2xl', meta.sidebarAccent)}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <BrandLogo theme="light" to="/" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="rounded-full p-1.5 text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks(true)}
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#FCA5A5] hover:bg-red-500/20 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-18 items-center justify-between gap-4 border-b border-[#E2DDD1] bg-[#FDFCF8]/92 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open sidebar navigation"
              className="flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-[#D9D3C4] bg-[#F7F4EC] text-[#141C19] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant={meta.badgeVariant}>{meta.workspaceLabel}</Badge>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div
              title={
                sessionMode === 'demo_preview'
                  ? 'UI Preview Mode (Socket activates with backend)'
                  : `Real-time socket: ${socketStatus}`
              }
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#D9D3C4] bg-[#F7F4EC] px-3 py-1 text-xs font-semibold text-[#5C6963]"
            >
              {socketStatus === 'connected' ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-[#0D7A57]" />
                  <span className="text-[#0C2E24]">Live</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-[#0D7A57]" />
                  <span>{sessionMode === 'demo_preview' ? 'Preview' : 'Offline'}</span>
                </>
              )}
            </div>

            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notification center"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D9D3C4] bg-[#FDFCF8] text-[#141C19] hover:border-[#0C2E24] hover:bg-[#EFEAE0]/60 transition-colors cursor-pointer"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0C2E24] px-1 text-[10px] font-bold text-[#C7DE8A] ring-2 ring-[#FDFCF8]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E2DDD1] bg-[#FDFCF8] shadow-2xl animate-fade-up">
                    <div className="flex items-center justify-between border-b border-[#E2DDD1] px-4 py-3">
                      <div>
                        <p className="font-editorial text-lg text-[#141C19]">Notifications</p>
                        <p className="text-[11px] text-[#5C6963]">{unreadCount} unread updates</p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllAsRead()}
                          className="text-xs font-bold text-[#0D7A57] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                      {notifications.length === 0 ? (
                        <p className="py-8 text-center text-xs text-[#5C6963]">
                          No notifications right now.
                        </p>
                      ) : (
                        notifications.slice(0, 5).map((item) => (
                          <NotificationItem
                            key={item.id}
                            notification={item}
                            compact
                            onClick={(clicked) => {
                              void markAsRead(clicked.id);
                              setNotifOpen(false);
                              if (clicked.actionPath) navigate(clicked.actionPath);
                            }}
                          />
                        ))
                      )}
                    </div>
                    <div className="border-t border-[#E2DDD1] p-2.5 text-center">
                      <Link
                        to={notificationsPath}
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-bold text-[#0C2E24] hover:underline"
                      >
                        Open Notification Center
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-full border border-[#D9D3C4] bg-[#FDFCF8] py-1.5 pl-1.5 pr-3.5 hover:border-[#0C2E24] transition-colors cursor-pointer"
                >
                  <Avatar name={user?.fullName || 'Member'} size="sm" verified={user?.isVerified} />
                  <div className="hidden sm:block text-left leading-tight">
                    <p className="text-xs font-bold text-[#141C19] max-w-32 truncate">
                      {user?.fullName || 'Guest'}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5C6963]">
                      {role}
                    </p>
                  </div>
                </button>
              }
              items={[
                {
                  id: 'settings',
                  label: 'Profile & Settings',
                  icon: <UserIcon className="h-4 w-4 text-[#0D7A57]" />,
                  onClick: () => navigate(settingsPath),
                },
                {
                  id: 'notifications',
                  label: 'Notifications',
                  icon: <Bell className="h-4 w-4 text-[#0C2E24]" />,
                  onClick: () => navigate(notificationsPath),
                },
                {
                  id: 'logout',
                  label: 'Sign out',
                  icon: <LogOut className="h-4 w-4" />,
                  danger: true,
                  onClick: () => void handleLogout(),
                },
              ]}
            />
          </div>
        </header>

        <main className="flex-1 px-4 py-7 sm:px-6 lg:px-10 max-w-7xl w-full mx-auto">
          <DemoModeBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
