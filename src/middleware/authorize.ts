import type { Request, Response, NextFunction } from 'express';
import { db } from '../config/database';
import { UserRole } from '../enums/user_role';
import { AppError } from './error_handler';
import { idParamSchema } from '../validators/common_validator';

// Only lets ADMIN users continue (use after authenticate)
export async function authorizeAdmin(req: Request, _res: Response, next: NextFunction) {
    const result = await db.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const user = result.rows[0];

    if (!user) throw new AppError(401, 'Please log in');
    if (user.role !== UserRole.admin) throw new AppError(403, 'Access denied');

    next();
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
