import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { customerSchema, customerQuerySchema } from '../dto/customer_request';
import * as customerService from '../services/customer_service';

// Reads the request (Zod), calls customer_service, and sends the response

// GET /api/customers?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see customerQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = customerQuerySchema.parse(req.query);
    const { rows, total } = await customerService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/customers/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const customer = await customerService.findById(id);
    if (!customer) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, data: customer });
}

// POST /api/customers
export async function create(req: Request, res: Response) {
    const data = customerSchema.parse(req.body ?? {});

    const customer = await customerService.create(data);

    res.status(201).json({ success: true, message: 'Customer created.', data: customer });
}

// PUT /api/customers/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = customerSchema.parse(req.body ?? {});

    const customer = await customerService.update(id, data);
    if (!customer) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, message: 'Customer updated.', data: customer });
}

// DELETE /api/customers/:id
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await customerService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, message: 'Customer deleted.' });
}
