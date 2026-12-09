import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { categorySchema, categoryQuerySchema } from '../dto/category_request';
import * as categoryService from '../services/category_service';

// Reads the request (Zod), calls category_service, and sends the response

// GET /api/categories?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see categoryQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = categoryQuerySchema.parse(req.query);
    const { rows, total } = await categoryService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/categories/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const category = await categoryService.findById(id);
    if (!category) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, data: category });
}

// POST /api/categories
export async function create(req: Request, res: Response) {
    const data = categorySchema.parse(req.body ?? {});

    const category = await categoryService.create(data);

    res.status(201).json({ success: true, message: 'Category created.', data: category });
}

// PUT /api/categories/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = categorySchema.parse(req.body ?? {});

    const category = await categoryService.update(id, data);
    if (!category) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, message: 'Category updated.', data: category });
}

// DELETE /api/categories/:id
// (medicines in this category keep existing, their category_id becomes NULL)
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await categoryService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, message: 'Category deleted.' });
}
