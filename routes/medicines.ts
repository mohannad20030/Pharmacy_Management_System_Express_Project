import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { medicineSchema } from '../dto/medicine_request';

const router = Router();

// GET /api/medicines?page=1&limit=10
router.get('/', authenticate, authorize('medicines:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit; //skips

    const result = await db.query(
        'SELECT * FROM medicines ORDER BY medicine_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM medicines'); //::int turn the result into a normal number
    const total = count.rows[0].total;

    res.json({
        success: true,
        data: result.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// GET /api/medicines/:id
router.get('/:id', authenticate, authorize('medicines:read'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'SELECT * FROM medicines WHERE medicine_id = $1',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, data: result.rows[0] });
});

// POST /api/medicines
router.post('/', authenticate, authorize('medicines:create'), async (req, res) => {
    const { medicine_name, price, stock, expiry_date, category_id } = medicineSchema.parse(req.body ?? {});

    // a duplicate name becomes 409, a category_id that doesn't exist becomes 400 (error handler)
    const result = await db.query(
        `INSERT INTO medicines (medicine_name, price, stock, expiry_date, category_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING medicine_id, medicine_name, price, stock, expiry_date, category_id`,
        [medicine_name, price, stock, expiry_date, category_id ?? null],
    );

    res.status(201).json({ success: true, message: 'Medicine created.', data: result.rows[0] });
});

// PUT /api/medicines/:id
router.put('/:id', authenticate, authorize('medicines:update'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { medicine_name, price, stock, expiry_date, category_id } = medicineSchema.parse(req.body ?? {});

    const result = await db.query(
        `UPDATE medicines
         SET medicine_name = $1, price = $2, stock = $3, expiry_date = $4, category_id = $5
         WHERE medicine_id = $6
         RETURNING medicine_id, medicine_name, price, stock, expiry_date, category_id`,
        [medicine_name, price, stock, expiry_date, category_id ?? null, id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, message: 'Medicine updated.', data: result.rows[0] });
});

// DELETE /api/medicines/:id
router.delete('/:id', authenticate, authorize('medicines:delete'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'DELETE FROM medicines WHERE medicine_id = $1 RETURNING medicine_id, medicine_name',
        [id],
    );
    
    if (!result.rows[0]) {
        throw new AppError(404, 'Medicine not found');
    }

    res.json({ success: true, message: 'Medicine deleted.' });
});

export default router;

