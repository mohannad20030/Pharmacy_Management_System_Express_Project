import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { medicineSchema, medicineQuerySchema } from '../dto/medicine_request';
import * as medicineService from '../services/medicine_service';

// Reads the request (Zod), calls medicine_service, and sends the response

// GET /api/medicines?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see medicineQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = medicineQuerySchema.parse(req.query);
    const { rows, total } = await medicineService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/medicines/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const medicine = await medicineService.findById(id);
    if (!medicine) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, data: medicine });
}

// POST /api/medicines
export async function create(req: Request, res: Response) {
    const data = medicineSchema.parse(req.body ?? {});

    const medicine = await medicineService.create(data);

    res.status(201).json({ success: true, message: 'Medicine created.', data: medicine });
}

// PUT /api/medicines/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = medicineSchema.parse(req.body ?? {});

    const medicine = await medicineService.update(id, data);
    if (!medicine) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, message: 'Medicine updated.', data: medicine });
}

// DELETE /api/medicines/:id
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await medicineService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, message: 'Medicine deleted.' });
}
