import type { Request, Response, NextFunction } from 'express';
import { db } from '../config/database';
import { UserRole } from '../enums/user_role';
import { hasPermission, type Permission } from '../enums/permissions';
import { AppError } from './error_handler';
import { idParamSchema } from '../dto/common_request';

// RBAC: only lets the request continue if the user's role has this permission (use after authenticate)
// Example: router.post('/', authenticate, authorize('medicines:create'), ...)
export function authorize(permission: Permission) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        // read the role from the database, so a role change works right away
        const result = await db.query('SELECT role FROM users WHERE id = $1', [req.userId]);
        const user = result.rows[0];

        if (!user) throw new AppError(401, 'Please log in');
        if (!hasPermission(user.role, permission)) {
            throw new AppError(403, 'Access denied', { role: user.role, required: permission });
        }

        next();
    };
}

// Lets a user see their own account, or an admin see any account
export async function authorizeUserAccess(req: Request, _res: Response, next: NextFunction) {
    const { id } = idParamSchema.parse(req.params);   // 400 if :id is not a valid number

    const result = await db.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const user = result.rows[0];

    if (!user) throw new AppError(401, 'Please log in');

    const isAdmin = user.role === UserRole.admin;
    const isOwner = id === req.userId;
    if (!isAdmin && !isOwner) throw new AppError(403, 'Access denied');

    next();
}
