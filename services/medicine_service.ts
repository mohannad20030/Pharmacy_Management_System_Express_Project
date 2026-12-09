import { z } from 'zod';
import { db } from '../config/database';
import { medicineSchema, medicineQuerySchema } from '../dto/medicine_request';

// Database work for medicines (SQL only: no req, no res)

type MedicineInput = z.infer<typeof medicineSchema>;
type MedicineQuery = z.infer<typeof medicineQuerySchema>;

const COLUMNS = 'medicine_id, medicine_name, price, stock, expiry_date, category_id';

// One page of medicines + how many match in total
export async function findAll(query: MedicineQuery) {
    const { page, limit, search, category_id, min_price, max_price, in_stock, expires_before, expires_after, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`medicine_name ILIKE $${values.length}`);
    }
    if (category_id !== undefined) {
        values.push(category_id);
        conditions.push(`category_id = $${values.length}`);
    }
    if (min_price !== undefined) {
        values.push(min_price);
        conditions.push(`price >= $${values.length}`);
    }
    if (max_price !== undefined) {
        values.push(max_price);
        conditions.push(`price <= $${values.length}`);
    }
    if (in_stock === 'true') conditions.push('stock > 0');
    if (in_stock === 'false') conditions.push('stock = 0');
    if (expires_before) {
        values.push(expires_before);
        conditions.push(`expiry_date <= $${values.length}`);
    }
    if (expires_after) {
        values.push(expires_after);
        conditions.push(`expiry_date >= $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT * FROM medicines ${where}
         ORDER BY ${sort} ${order} NULLS LAST, medicine_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM medicines ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The medicine, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query('SELECT * FROM medicines WHERE medicine_id = $1', [id]);
    return result.rows[0];
}

// A duplicate name becomes 409, a category_id that doesn't exist becomes 400 (error handler)
export async function create(data: MedicineInput) {
    const result = await db.query(
        `INSERT INTO medicines (medicine_name, price, stock, expiry_date, category_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNS}`,
        [data.medicine_name, data.price, data.stock, data.expiry_date, data.category_id ?? null],
    );
    return result.rows[0];
}

// The updated medicine, or undefined if it doesn't exist
export async function update(id: number, data: MedicineInput) {
    const result = await db.query(
        `UPDATE medicines
         SET medicine_name = $1, price = $2, stock = $3, expiry_date = $4, category_id = $5
         WHERE medicine_id = $6
         RETURNING ${COLUMNS}`,
        [data.medicine_name, data.price, data.stock, data.expiry_date, data.category_id ?? null, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist (a medicine with orders becomes 409 in the error handler)
export async function remove(id: number) {
    const result = await db.query('DELETE FROM medicines WHERE medicine_id = $1 RETURNING medicine_id', [id]);
    return result.rows.length > 0;
}
