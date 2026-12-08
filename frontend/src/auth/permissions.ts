import type { UserRole } from '../types/models';

/*
 * A copy of the backend RBAC table (enums/permissions.ts). The frontend uses it only to hide
 * screens and buttons a role cannot use. The API checks every request itself, so this is a
 * convenience, never a security boundary. If the backend table changes, update this one.
 */

export type Permission =
  | 'categories:read' | 'categories:create' | 'categories:update' | 'categories:delete'
  | 'medicines:read' | 'medicines:create' | 'medicines:update' | 'medicines:delete'
  | 'suppliers:read' | 'suppliers:create' | 'suppliers:update' | 'suppliers:delete'
  | 'customers:read' | 'customers:create' | 'customers:update' | 'customers:delete'
  | 'employees:read' | 'employees:create' | 'employees:update' | 'employees:delete'
  | 'orders:read' | 'orders:create' | 'orders:update' | 'orders:delete'
  | 'users:read';

export type PermissionResource = 'categories' | 'medicines' | 'suppliers' | 'customers' | 'employees' | 'orders';

const fullAccess = (resource: PermissionResource): Permission[] => [
  `${resource}:read`,
  `${resource}:create`,
  `${resource}:update`,
  `${resource}:delete`,
];

export const rolePermissions: Record<UserRole, readonly Permission[]> = {
  ADMIN: [
    ...fullAccess('categories'),
    ...fullAccess('medicines'),
    ...fullAccess('suppliers'),
    ...fullAccess('customers'),
    ...fullAccess('employees'),
    ...fullAccess('orders'),
    'users:read',
  ],
  MANAGER: [
    ...fullAccess('categories'),
    ...fullAccess('medicines'),
    ...fullAccess('suppliers'),
    ...fullAccess('customers'),
    ...fullAccess('employees'),
    ...fullAccess('orders'),
  ],
  PHARMACIST: [
    'categories:read', 'categories:create', 'categories:update',
    'medicines:read', 'medicines:create', 'medicines:update',
    'suppliers:read',
    'customers:read', 'customers:create', 'customers:update',
    'orders:read', 'orders:create',
  ],
  CASHIER: [
    'categories:read',
    'medicines:read',
    'customers:read', 'customers:create', 'customers:update',
    'orders:read', 'orders:create',
  ],
  CUSTOMER: ['categories:read', 'medicines:read'],
};

export function hasPermission(role: UserRole | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return rolePermissions[role]?.includes(permission) ?? false;
}

/** What a role may do with one resource, for toggling toolbar and row actions. */
export interface ResourceAbilities {
  read: boolean;
  create: boolean;
  update: boolean;
  remove: boolean;
}

export function abilitiesFor(role: UserRole | null | undefined, resource: PermissionResource): ResourceAbilities {
  return {
    read: hasPermission(role, `${resource}:read`),
    create: hasPermission(role, `${resource}:create`),
    update: hasPermission(role, `${resource}:update`),
    remove: hasPermission(role, `${resource}:delete`),
  };
}

// Named helpers for the checks the UI makes most often.
export const canManageMedicines = (role?: UserRole | null) =>
  hasPermission(role, 'medicines:create') || hasPermission(role, 'medicines:update');
export const canManageCategories = (role?: UserRole | null) =>
  hasPermission(role, 'categories:create') || hasPermission(role, 'categories:update');
export const canManageSuppliers = (role?: UserRole | null) => hasPermission(role, 'suppliers:create');
export const canCreateOrders = (role?: UserRole | null) => hasPermission(role, 'orders:create');
export const canViewEmployees = (role?: UserRole | null) => hasPermission(role, 'employees:read');
export const canViewUsers = (role?: UserRole | null) => hasPermission(role, 'users:read');

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  PHARMACIST: 'Pharmacist',
  CASHIER: 'Cashier',
  CUSTOMER: 'Customer',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: 'Full access to every area, including user accounts.',
  MANAGER: 'Runs the pharmacy: inventory, suppliers, customers, staff and orders.',
  PHARMACIST: 'Manages medicines and categories, serves customers and records orders.',
  CASHIER: 'Records orders and manages customer details.',
  CUSTOMER: 'Can browse the medicine catalogue and categories.',
};
