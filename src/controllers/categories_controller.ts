import type { Request, Response } from 'express';
import { idParamSchema, paginationSchema } from '../validators/common_validator';
import { categorySchema } from '../validators/categories_validator';
import { buildPagination } from '../utils/pagination';
import * as categoriesService from '../services/categories_service';

// GET /api/categories?page=1&limit=10
export async function getAllCategories(req: Request, res: Response) {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const { categories, total } = await categoriesService.findAll(limit, offset);

    res.json({ success: true, data: categories, pagination: buildPagination(total, page, limit) });
}

// GET /api/categories/:id
export async function getCategoryById(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const category = await categoriesService.findById(id);
    res.json({ success: true, data: category });
}

// POST /api/categories
export async function createCategory(req: Request, res: Response) {
    const { category_name } = categorySchema.parse(req.body ?? {});
    const category = await categoriesService.create(category_name);
    res.status(201).json({ success: true, message: 'Category created.', data: category });
}

// PUT /api/categories/:id
export async function updateCategory(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const { category_name } = categorySchema.parse(req.body ?? {});
    const category = await categoriesService.update(id, category_name);
    res.json({ success: true, message: 'Category updated.', data: category });
}

// DELETE /api/categories/:id
export async function deleteCategory(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    await categoriesService.remove(id);
    res.json({ success: true, message: 'Category deleted.' });
}
