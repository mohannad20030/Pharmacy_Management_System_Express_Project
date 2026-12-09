import { z } from 'zod';
import { db } from '../config/database';
import { orderSchema, orderQuerySchema } from '../dto/order_request';

// Database work for orders (SQL only: no req, no res)

type OrderInput = z.infer<typeof orderSchema>;
type OrderQuery = z.infer<typeof orderQuerySchema>;

const COLUMNS = 'order_id, customer_id, medicine_id, employee_id, quantity, order_date';

// One page of orders + how many match in total
export async function findAll(query: OrderQuery) {
    const { page, limit, search, customer_id, medicine_id, employee_id, from_date, to_date, min_quantity, max_quantity, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    // search by the medicine name or the customer name
    if (search) {
        values.push(`%${search}%`);
        conditions.push(`(medicine_id IN (SELECT medicine_id FROM medicines WHERE medicine_name ILIKE $${values.length})
            OR customer_id IN (SELECT customer_id FROM customers WHERE full_name ILIKE $${values.length}))`);
    }
    if (customer_id !== undefined) {
        values.push(customer_id);
        conditions.push(`customer_id = $${values.length}`);
    }
    if (medicine_id !== undefined) {
        values.push(medicine_id);
        conditions.push(`medicine_id = $${values.length}`);
    }
    if (employee_id !== undefined) {
        values.push(employee_id);
        conditions.push(`employee_id = $${values.length}`);
    }
    if (from_date) {
        values.push(from_date);
        conditions.push(`order_date >= $${values.length}`);
    }
    if (to_date) {
        values.push(to_date);
        conditions.push(`order_date <= $${values.length}`);
    }
    if (min_quantity !== undefined) {
        values.push(min_quantity);
        conditions.push(`quantity >= $${values.length}`);
    }
    if (max_quantity !== undefined) {
        values.push(max_quantity);
        conditions.push(`quantity <= $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT * FROM orders ${where}
         ORDER BY ${sort} ${order} NULLS LAST, order_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM orders ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The order, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    return result.rows[0];
}

// A customer, medicine or employee id that doesn't exist becomes 400 (error handler)
export async function create(data: OrderInput) {
    const result = await db.query(
        `INSERT INTO orders (customer_id, medicine_id, employee_id, quantity, order_date)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNS}`,
        [data.customer_id ?? null, data.medicine_id, data.employee_id, data.quantity, data.order_date],
    );
    return result.rows[0];
}

// The updated order, or undefined if it doesn't exist
export async function update(id: number, data: OrderInput) {
    const result = await db.query(
        `UPDATE orders
         SET customer_id = $1, medicine_id = $2, employee_id = $3, quantity = $4, order_date = $5
         WHERE order_id = $6
         RETURNING ${COLUMNS}`,
        [data.customer_id ?? null, data.medicine_id, data.employee_id, data.quantity, data.order_date, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist
export async function remove(id: number) {
    const result = await db.query('DELETE FROM orders WHERE order_id = $1 RETURNING order_id', [id]);
    return result.rows.length > 0;
}
