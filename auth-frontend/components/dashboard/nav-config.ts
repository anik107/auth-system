import { LayoutDashboard, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import type { Role } from '@/types/auth';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
  /** When set, the link only appears for users holding one of these roles. */
  roles?: readonly Role[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: '/dashboard',
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'Live session and token status',
  },
  {
    href: '/dashboard/profile',
    label: 'Profile',
    icon: UserRound,
    description: 'Your account details and sessions',
  },
  {
    href: '/dashboard/admin',
    label: 'Admin',
    icon: ShieldCheck,
    description: 'Administrator-only controls',
    roles: ['ADMIN'],
  },
];
