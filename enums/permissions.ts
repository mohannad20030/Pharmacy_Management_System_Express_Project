import { UserRole } from './user_role';

// Every permission in the API, written as "resource:action"
export type Permission =
    | 'categories:read' | 'categories:create' | 'categories:update' | 'categories:delete'
    | 'medicines:read'  | 'medicines:create'  | 'medicines:update'  | 'medicines:delete'
    | 'suppliers:read'  | 'suppliers:create'  | 'suppliers:update'  | 'suppliers:delete'
    | 'customers:read'  | 'customers:create'  | 'customers:update'  | 'customers:delete'
    | 'employees:read'  | 'employees:create'  | 'employees:update'  | 'employees:delete'
    | 'orders:read'     | 'orders:create'     | 'orders:update'     | 'orders:delete'
    | 'users:read';

// Which role is allowed to do what (the RBAC table)
export const rolePermissions: Record<UserRole, Permission[]> = {
    [UserRole.admin]: [
        'categories:read', 'categories:create', 'categories:update', 'categories:delete',
        'medicines:read', 'medicines:create', 'medicines:update', 'medicines:delete',
        'suppliers:read', 'suppliers:create', 'suppliers:update', 'suppliers:delete',
        'customers:read', 'customers:create', 'customers:update', 'customers:delete',
        'employees:read', 'employees:create', 'employees:update', 'employees:delete',
        'orders:read', 'orders:create', 'orders:update', 'orders:delete',
        'users:read',
    ],
    [UserRole.manager]: [
        'categories:read', 'categories:create', 'categories:update', 'categories:delete',
        'medicines:read', 'medicines:create', 'medicines:update', 'medicines:delete',
        'suppliers:read', 'suppliers:create', 'suppliers:update', 'suppliers:delete',
        'customers:read', 'customers:create', 'customers:update', 'customers:delete',
        'employees:read', 'employees:create', 'employees:update', 'employees:delete',
        'orders:read', 'orders:create', 'orders:update', 'orders:delete',
    ],
    [UserRole.pharmacist]: [
        'categories:read', 'categories:create', 'categories:update',
        'medicines:read', 'medicines:create', 'medicines:update',
        'suppliers:read',
        'customers:read', 'customers:create', 'customers:update',
        'orders:read', 'orders:create',
    ],
    [UserRole.cashier]: [
        'categories:read',
        'medicines:read',
        'customers:read', 'customers:create', 'customers:update',
        'orders:read', 'orders:create',
    ],
    [UserRole.customer]: [
        'categories:read',
        'medicines:read',
    ],
};

// true if this role has this permission
export function hasPermission(role: string, permission: Permission): boolean {
    const permissions = rolePermissions[role as UserRole];
    return permissions ? permissions.includes(permission) : false;
}
