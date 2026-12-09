import { z } from 'zod';
import { db } from '../config/database';
import { categorySchema, categoryQuerySchema } from '../dto/category_request';

// Database work for categories (SQL only: no req, no res)

type CategoryInput = z.infer<typeof categorySchema>;
type CategoryQuery = z.infer<typeof categoryQuerySchema>;

// One page of categories + how many match in total
export async function findAll(query: CategoryQuery) {
    const { page, limit, search, has_medicines, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`category_name ILIKE $${values.length}`);
    }
    // categories that have (or don't have) at least one medicine
    if (has_medicines === 'true') conditions.push('EXISTS (SELECT 1 FROM medicines m WHERE m.category_id = categories.category_id)');
    if (has_medicines === 'false') conditions.push('NOT EXISTS (SELECT 1 FROM medicines m WHERE m.category_id = categories.category_id)');

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT category_id, category_name FROM categories ${where}
         ORDER BY ${sort} ${order} NULLS LAST, category_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM categories ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The category, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query(
        'SELECT category_id, category_name FROM categories WHERE category_id = $1',
        [id],
    );
    return result.rows[0];
}

// A duplicate name becomes 409 in the error handler
export async function create(data: CategoryInput) {
    const result = await db.query(
        'INSERT INTO categories (category_name) VALUES ($1) RETURNING category_id, category_name',
        [data.category_name],
    );
    return result.rows[0];
}

// The updated category, or undefined if it doesn't exist
export async function update(id: number, data: CategoryInput) {
    const result = await db.query(
        'UPDATE categories SET category_name = $1 WHERE category_id = $2 RETURNING category_id, category_name',
        [data.category_name, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist
// (medicines in this category keep existing, their category_id becomes NULL)
export async function remove(id: number) {
    const result = await db.query('DELETE FROM categories WHERE category_id = $1 RETURNING category_id', [id]);
    return result.rows.length > 0;
}
