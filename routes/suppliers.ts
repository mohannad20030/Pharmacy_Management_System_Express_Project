import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { supplierSchema } from '../dto/supplier_request';

const router = Router();

// Show suppliers, 10 at a time by default.
router.get('/', authenticate, authorize('suppliers:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const suppliers = await db.query(
        'SELECT supplier_id, supplier_name, phone FROM suppliers ORDER BY supplier_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const countResult = await db.query('SELECT COUNT(*)::int AS total FROM suppliers');
    const total = countResult.rows[0].total;

    res.json({
        success: true,
        data: suppliers.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// Find one supplier by its ID.
router.get('/:id', authenticate, authorize('suppliers:read'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const supplierResult = await db.query(
        'SELECT supplier_id, supplier_name, phone FROM suppliers WHERE supplier_id = $1',
        [id],
    );

    const supplier = supplierResult.rows[0];
    if (!supplier) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, data: supplier });
});

// Add a supplier.
router.post('/', authenticate, authorize('suppliers:create'), async (req, res) => {
    const { supplier_name, phone } = supplierSchema.parse(req.body ?? {});
    const newSupplier = await db.query(
        'INSERT INTO suppliers (supplier_name, phone) VALUES ($1, $2) RETURNING supplier_id, supplier_name, phone',
        [supplier_name, phone],
    );

    res.status(201).json({ success: true, message: 'Supplier created.', data: newSupplier.rows[0] });
});

// Replace a supplier's name and phone number.
router.put('/:id', authenticate, authorize('suppliers:update'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { supplier_name, phone } = supplierSchema.parse(req.body ?? {});
    const updatedSupplier = await db.query(
        'UPDATE suppliers SET supplier_name = $1, phone = $2 WHERE supplier_id = $3 RETURNING supplier_id, supplier_name, phone',
        [supplier_name, phone, id],
    );

    const supplier = updatedSupplier.rows[0];
    if (!supplier) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, message: 'Supplier updated.', data: supplier });
});

// Remove a supplier by its ID.
router.delete('/:id', authenticate, authorize('suppliers:delete'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const deletedSupplier = await db.query(
        'DELETE FROM suppliers WHERE supplier_id = $1 RETURNING supplier_id',
        [id],
    );
    if (!deletedSupplier.rows[0]) {
        throw new AppError(404, 'Supplier not found');
    }

    res.json({ success: true, message: 'Supplier deleted.' });
});
export default router;
