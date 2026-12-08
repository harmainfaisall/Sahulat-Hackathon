import { Outlet } from 'react-router-dom';
import { DashboardShell, type DashboardNavItem } from '@/components/layout/DashboardShell';
import type { UserRole } from '@/types';

export interface DashboardLayoutProps {
  role: UserRole;
  navItems: DashboardNavItem[];
  notificationsPath: string;
  settingsPath: string;
}

export function DashboardLayout({
  role,
  navItems,
  notificationsPath,
  settingsPath,
}: DashboardLayoutProps) {
  return (
    <DashboardShell
      role={role}
      navItems={navItems}
      notificationsPath={notificationsPath}
      settingsPath={settingsPath}
    >
      <Outlet />
    </DashboardShell>
  );
}
