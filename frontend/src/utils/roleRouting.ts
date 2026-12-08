import type { UserRole } from '@/types';

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'provider':
      return '/provider';
    case 'admin':
      return '/admin';
    case 'customer':
    default:
      return '/customer';
  }
}
