import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { categorySchema } from '../dto/category_request';

const router = Router();

// GET /api/categories?page=1&limit=10
router.get('/', authenticate, authorize('categories:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const result = await db.query(
        'SELECT category_id, category_name FROM categories ORDER BY category_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM categories');
    const total = count.rows[0].total;

    res.json({
        success: true,
        data: result.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// GET /api/categories/:id
router.get('/:id', authenticate, authorize('categories:read'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'SELECT category_id, category_name FROM categories WHERE category_id = $1',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, data: result.rows[0] });
});

// POST /api/categories
router.post('/', authenticate, authorize('categories:create'), async (req, res) => {
    const { category_name } = categorySchema.parse(req.body ?? {});

    // a duplicate name becomes 409 in the error handler
    const result = await db.query(
        'INSERT INTO categories (category_name) VALUES ($1) RETURNING category_id, category_name',
        [category_name],
    );

    res.status(201).json({ success: true, message: 'Category created.', data: result.rows[0] });
});

// PUT /api/categories/:id
router.put('/:id', authenticate, authorize('categories:update'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { category_name } = categorySchema.parse(req.body ?? {});

    const result = await db.query(
        'UPDATE categories SET category_name = $1 WHERE category_id = $2 RETURNING category_id, category_name',
        [category_name, id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, message: 'Category updated.', data: result.rows[0] });
});

// DELETE /api/categories/:id
// (medicines in this category keep existing, their category_id becomes NULL)
router.delete('/:id', authenticate, authorize('categories:delete'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'DELETE FROM categories WHERE category_id = $1 RETURNING category_id',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }

    res.json({ success: true, message: 'Category deleted.' });
});

export default router;
