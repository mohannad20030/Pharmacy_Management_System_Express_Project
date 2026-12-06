import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorizeAdmin } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { orderSchema } from '../dto/order_request';

const router = Router();

// GET /api/orders?page=1&limit=10  (any logged-in user)
router.get('/', authenticate, async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit; //skips

    const result = await db.query(
        'SELECT * FROM orders ORDER BY order_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM orders'); //::int turn the result into a normal number
    const total = count.rows[0].total;

    res.json({
        success: true,
        data: result.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// GET /api/orders/:id  (any logged-in user)
router.get('/:id', authenticate, async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'SELECT * FROM orders WHERE order_id = $1',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, data: result.rows[0] });
});

// POST /api/orders  (admins only)
router.post('/', authenticate, authorizeAdmin, async (req, res) => {
    const { customer_id, medicine_id, employee_id, quantity, order_date } = orderSchema.parse(req.body ?? {});

    // a customer, medicine or employee id that doesn't exist becomes 400 (error handler)
    const result = await db.query(
        `INSERT INTO orders (customer_id, medicine_id, employee_id, quantity, order_date)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING order_id, customer_id, medicine_id, employee_id, quantity, order_date`,
        [customer_id ?? null, medicine_id, employee_id, quantity, order_date],
    );

    res.status(201).json({ success: true, message: 'Order created.', data: result.rows[0] });
});

// PUT /api/orders/:id  (admins only)
router.put('/:id', authenticate, authorizeAdmin, async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { customer_id, medicine_id, employee_id, quantity, order_date } = orderSchema.parse(req.body ?? {});

    const result = await db.query(
        `UPDATE orders
         SET customer_id = $1, medicine_id = $2, employee_id = $3, quantity = $4, order_date = $5
         WHERE order_id = $6
         RETURNING order_id, customer_id, medicine_id, employee_id, quantity, order_date`,
        [customer_id ?? null, medicine_id, employee_id, quantity, order_date, id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, message: 'Order updated.', data: result.rows[0] });
});

// DELETE /api/orders/:id  (admins only)
router.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    const result = await db.query(
        'DELETE FROM orders WHERE order_id = $1 RETURNING order_id',
        [id],
    );

    if (!result.rows[0]) {
        throw new AppError(404, 'Order not found');
    }

    res.json({ success: true, message: 'Order deleted.' });
});

export default router;

