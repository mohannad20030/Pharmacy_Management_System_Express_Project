import { z } from 'zod';
import { db } from '../config/database';
import { customerSchema, customerQuerySchema } from '../dto/customer_request';

// Database work for customers (SQL only: no req, no res)

type CustomerInput = z.infer<typeof customerSchema>;
type CustomerQuery = z.infer<typeof customerQuerySchema>;

const COLUMNS = 'customer_id, full_name, phone, email, city';

// One page of customers + how many match in total
export async function findAll(query: CustomerQuery) {
    const { page, limit, search, city, has_email, has_account, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`(full_name ILIKE $${values.length} OR phone ILIKE $${values.length} OR email ILIKE $${values.length})`);
    }
    if (city) {
        values.push(city);
        conditions.push(`city ILIKE $${values.length}`);   // same city, upper or lower case
    }
    if (has_email === 'true') conditions.push('email IS NOT NULL');
    if (has_email === 'false') conditions.push('email IS NULL');
    if (has_account === 'true') conditions.push('user_id IS NOT NULL');
    if (has_account === 'false') conditions.push('user_id IS NULL');

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT ${COLUMNS} FROM customers ${where}
         ORDER BY ${sort} ${order} NULLS LAST, customer_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM customers ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The customer, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query(`SELECT ${COLUMNS} FROM customers WHERE customer_id = $1`, [id]);
    return result.rows[0];
}

// Add a customer. Email and city are optional.
export async function create(data: CustomerInput) {
    const result = await db.query(
        `INSERT INTO customers (full_name, phone, email, city) VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
        [data.full_name, data.phone, data.email ?? null, data.city ?? null],
    );
    return result.rows[0];
}

// Update all customer details. undefined if it doesn't exist
export async function update(id: number, data: CustomerInput) {
    const result = await db.query(
        `UPDATE customers SET full_name = $1, phone = $2, email = $3, city = $4 WHERE customer_id = $5 RETURNING ${COLUMNS}`,
        [data.full_name, data.phone, data.email ?? null, data.city ?? null, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist (their orders are kept, customer_id becomes NULL)
export async function remove(id: number) {
    const result = await db.query('DELETE FROM customers WHERE customer_id = $1 RETURNING customer_id', [id]);
    return result.rows.length > 0;
}
