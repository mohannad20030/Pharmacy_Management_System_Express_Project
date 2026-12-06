import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { customerSchema } from '../dto/customer_request';

const router = Router();

// Show customers, 10 at a time by default.
router.get('/', authenticate, authorize('customers:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const customers = await db.query(
        'SELECT customer_id, full_name, phone, email, city FROM customers ORDER BY customer_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const countResult = await db.query('SELECT COUNT(*)::int AS total FROM customers');
    const total = countResult.rows[0].total;

    res.json({
        success: true,
        data: customers.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// Find one customer by their ID.
router.get('/:id', authenticate, authorize('customers:read'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const customerResult = await db.query(
        'SELECT customer_id, full_name, phone, email, city FROM customers WHERE customer_id = $1',
        [id],
    );

    const customer = customerResult.rows[0];
    if (!customer) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, data: customer });
});

// Add a customer. Email and city are optional.
router.post('/', authenticate, authorize('customers:create'), async (req, res) => {
    const { full_name, phone, email, city } = customerSchema.parse(req.body ?? {});
    const newCustomer = await db.query(
        'INSERT INTO customers (full_name, phone, email, city) VALUES ($1, $2, $3, $4) RETURNING customer_id, full_name, phone, email, city',
        [full_name, phone, email ?? null, city ?? null],
    );

    res.status(201).json({ success: true, message: 'Customer created.', data: newCustomer.rows[0] });
});

// Update all customer details.
router.put('/:id', authenticate, authorize('customers:update'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { full_name, phone, email, city } = customerSchema.parse(req.body ?? {});
    const updatedCustomer = await db.query(
        'UPDATE customers SET full_name = $1, phone = $2, email = $3, city = $4 WHERE customer_id = $5 RETURNING customer_id, full_name, phone, email, city',
        [full_name, phone, email ?? null, city ?? null, id],
    );

    const customer = updatedCustomer.rows[0];
    if (!customer) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, message: 'Customer updated.', data: customer });
});

// Remove a customer by their ID.
router.delete('/:id', authenticate, authorize('customers:delete'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const deletedCustomer = await db.query(
        'DELETE FROM customers WHERE customer_id = $1 RETURNING customer_id',
        [id],
    );

    if (!deletedCustomer.rows[0]) {
        throw new AppError(404, 'Customer not found');
    }

    res.json({ success: true, message: 'Customer deleted.' });
});
export default router;