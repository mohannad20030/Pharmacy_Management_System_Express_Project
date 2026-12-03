import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorizeAdmin, authorizeUserAccess } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../validators/common_validator';
import { buildPagination } from '../utils/pagination';

const router = Router();

// GET /api/users?page=1&limit=10  (admin only)
router.get('/', authenticate, authorizeAdmin, async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const rows = await db.query(
        'SELECT id, name, email, role FROM users ORDER BY id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM users');

    res.json({
        success: true,
        data: rows.rows,
        pagination: buildPagination(count.rows[0].total, page, limit),
    });
});

// GET /api/users/:id  (the user themself, or an admin)
router.get('/:id', authenticate, authorizeUserAccess, async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
    if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
    }

    res.json({ success: true, data: result.rows[0] });
});

export default router;
