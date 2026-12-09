import { z } from 'zod';
import { db } from '../config/database';
import { supplierSchema, supplierQuerySchema } from '../dto/supplier_request';

// Database work for suppliers (SQL only: no req, no res)

type SupplierInput = z.infer<typeof supplierSchema>;
type SupplierQuery = z.infer<typeof supplierQuerySchema>;

const COLUMNS = 'supplier_id, supplier_name, phone';

// One page of suppliers + how many match in total
export async function findAll(query: SupplierQuery) {
    const { page, limit, search, medicine_id, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`(supplier_name ILIKE $${values.length} OR phone ILIKE $${values.length})`);
    }
    // suppliers that provide this medicine (medicine_suppliers table)
    if (medicine_id !== undefined) {
        values.push(medicine_id);
        conditions.push(`supplier_id IN (SELECT supplier_id FROM medicine_suppliers WHERE medicine_id = $${values.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT ${COLUMNS} FROM suppliers ${where}
         ORDER BY ${sort} ${order} NULLS LAST, supplier_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM suppliers ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The supplier, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query(`SELECT ${COLUMNS} FROM suppliers WHERE supplier_id = $1`, [id]);
    return result.rows[0];
}

// Add a supplier (a duplicate name or phone becomes 409 in the error handler)
export async function create(data: SupplierInput) {
    const result = await db.query(
        `INSERT INTO suppliers (supplier_name, phone) VALUES ($1, $2) RETURNING ${COLUMNS}`,
        [data.supplier_name, data.phone],
    );
    return result.rows[0];
}

// Replace a supplier's name and phone number. undefined if it doesn't exist
export async function update(id: number, data: SupplierInput) {
    const result = await db.query(
        `UPDATE suppliers SET supplier_name = $1, phone = $2 WHERE supplier_id = $3 RETURNING ${COLUMNS}`,
        [data.supplier_name, data.phone, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist (its links to medicines are removed too)
export async function remove(id: number) {
    const result = await db.query('DELETE FROM suppliers WHERE supplier_id = $1 RETURNING supplier_id', [id]);
    return result.rows.length > 0;
}
