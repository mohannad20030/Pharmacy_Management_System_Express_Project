import {
  IdCard,
  LayoutDashboard,
  Pill,
  ReceiptText,
  ShieldCheck,
  Tags,
  Truck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { Permission } from '../../auth/permissions';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown only when the role has this permission. No permission: everyone signed in. */
  permission?: Permission;
  end?: boolean;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Inventory',
    items: [
      { to: '/medicines', label: 'Medicines', icon: Pill, permission: 'medicines:read' },
      { to: '/categories', label: 'Categories', icon: Tags, permission: 'categories:read' },
      { to: '/suppliers', label: 'Suppliers', icon: Truck, permission: 'suppliers:read' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/orders', label: 'Orders', icon: ReceiptText, permission: 'orders:read' },
      { to: '/customers', label: 'Customers', icon: UsersRound, permission: 'customers:read' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/employees', label: 'Employees', icon: IdCard, permission: 'employees:read' },
      { to: '/users', label: 'User accounts', icon: ShieldCheck, permission: 'users:read' },
    ],
  },
];

export function visibleSections(can: (permission: Permission) => boolean): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.permission || can(item.permission)),
  })).filter((section) => section.items.length > 0);
}

/** The bottom bar on phones: the four most useful destinations this role can open. */
const MOBILE_PRIORITY = ['/', '/orders', '/medicines', '/customers', '/categories'];

export function mobileTabs(can: (permission: Permission) => boolean): NavItem[] {
  const all = visibleSections(can).flatMap((section) => section.items);
  return MOBILE_PRIORITY.map((path) => all.find((item) => item.to === path))
    .filter((item): item is NavItem => Boolean(item))
    .slice(0, 4);
}

/** The section and item for a path, for breadcrumbs. */
export function locate(pathname: string): { section?: NavSection; item?: NavItem } {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      const matches = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
      if (matches) return { section, item };
    }
  }
  return {};
}
