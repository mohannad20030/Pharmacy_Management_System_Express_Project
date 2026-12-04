import { db } from '../config/database';
import { AppError } from '../middleware/error_handler';

// Returns one page of categories + the total number of categories
export async function findAll(limit: number, offset: number) {
    const rows = await db.query(
        'SELECT category_id, category_name FROM categories ORDER BY category_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const count = await db.query('SELECT COUNT(*)::int AS total FROM categories');

    return { categories: rows.rows, total: count.rows[0].total };
}

// Returns one category, or throws 404
export async function findById(id: number) {
    const result = await db.query(
        'SELECT category_id, category_name FROM categories WHERE category_id = $1',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }

    return result.rows[0];
}

// Creates a category (a duplicate name becomes 409 in the error handler)
export async function create(categoryName: string) {
    const result = await db.query(
        'INSERT INTO categories (category_name) VALUES ($1) RETURNING category_id, category_name',
        [categoryName],
    );

    return result.rows[0];
}

// Updates a category, or throws 404
export async function update(id: number, categoryName: string) {
    const result = await db.query(
        'UPDATE categories SET category_name = $1 WHERE category_id = $2 RETURNING category_id, category_name',
        [categoryName, id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }

    return result.rows[0];
}

// Deletes a category, or throws 404
// (medicines in this category keep existing, their category_id becomes NULL)
export async function remove(id: number) {
    const result = await db.query(
        'DELETE FROM categories WHERE category_id = $1 RETURNING category_id',
        [id],
    );
    if (!result.rows[0]) {
        throw new AppError(404, 'Category not found');
    }
}
