import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { userQuerySchema } from '../dto/user_request';
import * as userService from '../services/user_service';

// Reads the request (Zod), calls user_service, and sends the response

// GET /api/users?page=1&limit=10&search=mo&role=CASHIER&sort=name&order=asc   (ADMIN only)
export async function getAll(req: Request, res: Response) {
    const query = userQuerySchema.parse(req.query);
    const { rows, total } = await userService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/users/:id  (the account owner, or an ADMIN)
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const user = await userService.findById(id);
    if (!user) {
        throw new AppError(404, 'User not found');
    }

    res.json({ success: true, data: user });
}
