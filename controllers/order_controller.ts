import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { orderSchema, orderQuerySchema } from '../dto/order_request';
import * as orderService from '../services/order_service';

// Reads the request (Zod), calls order_service, and sends the response

// GET /api/orders?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see orderQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = orderQuerySchema.parse(req.query);
    const { rows, total } = await orderService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/orders/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const order = await orderService.findById(id);
    if (!order) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, data: order });
}

// POST /api/orders
export async function create(req: Request, res: Response) {
    const data = orderSchema.parse(req.body ?? {});

    const order = await orderService.create(data);

    res.status(201).json({ success: true, message: 'Order created.', data: order });
}

// PUT /api/orders/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = orderSchema.parse(req.body ?? {});

    const order = await orderService.update(id, data);
    if (!order) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, message: 'Order updated.', data: order });
}

// DELETE /api/orders/:id
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await orderService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, message: 'Order deleted.' });
}
