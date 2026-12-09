import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { supplierSchema, supplierQuerySchema } from '../dto/supplier_request';
import * as supplierService from '../services/supplier_service';

// Reads the request (Zod), calls supplier_service, and sends the response

// GET /api/suppliers?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see supplierQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = supplierQuerySchema.parse(req.query);
    const { rows, total } = await supplierService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/suppliers/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const supplier = await supplierService.findById(id);
    if (!supplier) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, data: supplier });
}

// POST /api/suppliers
export async function create(req: Request, res: Response) {
    const data = supplierSchema.parse(req.body ?? {});

    const supplier = await supplierService.create(data);

    res.status(201).json({ success: true, message: 'Supplier created.', data: supplier });
}

// PUT /api/suppliers/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = supplierSchema.parse(req.body ?? {});

    const supplier = await supplierService.update(id, data);
    if (!supplier) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, message: 'Supplier updated.', data: supplier });
}

// DELETE /api/suppliers/:id
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await supplierService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, message: 'Supplier deleted.' });
}
