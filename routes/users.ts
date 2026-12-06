import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize, authorizeUserAccess } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';

const router = Router();

// GET /api/users?page=1&limit=10  (users:read, ADMIN only)
router.get('/', authenticate, authorize('users:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const result = await db.query(
        'SELECT id, name, email, role FROM users ORDER BY id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM users');
    const total = count.rows[0].total;

    res.json({
        success: true,
        data: result.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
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
