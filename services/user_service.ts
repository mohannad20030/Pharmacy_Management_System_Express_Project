import { z } from 'zod';
import { db } from '../config/database';
import { userQuerySchema } from '../dto/user_request';

// Database work for user accounts (SQL only: no req, no res). password_hash is never selected here.

type UserQuery = z.infer<typeof userQuerySchema>;

const COLUMNS = 'id, name, email, role';

// One page of users + how many match in total
export async function findAll(query: UserQuery) {
    const { page, limit, search, role, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`(name ILIKE $${values.length} OR email ILIKE $${values.length})`);
    }
    if (role) {
        values.push(role);
        conditions.push(`role = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT ${COLUMNS} FROM users ${where}
         ORDER BY ${sort} ${order} NULLS LAST, id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM users ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The user (without password_hash), or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id]);
    return result.rows[0];
}
