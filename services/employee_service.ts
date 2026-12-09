import { z } from 'zod';
import { db } from '../config/database';
import { employeeSchema, employeeQuerySchema } from '../dto/employee_request';

// Database work for employees (SQL only: no req, no res)

type EmployeeInput = z.infer<typeof employeeSchema>;
type EmployeeQuery = z.infer<typeof employeeQuerySchema>;

const COLUMNS = 'employee_id, full_name, role, salary';

// One page of employees + how many match in total
export async function findAll(query: EmployeeQuery) {
    const { page, limit, search, role, min_salary, max_salary, sort, order } = query;
    const offset = (page - 1) * limit;

    // Build the WHERE part only from what was sent. Values always go through $1, $2... placeholders.
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`full_name ILIKE $${values.length}`);
    }
    if (role) {
        values.push(role);
        conditions.push(`role = $${values.length}`);
    }
    if (min_salary !== undefined) {
        values.push(min_salary);
        conditions.push(`salary >= $${values.length}`);
    }
    if (max_salary !== undefined) {
        values.push(max_salary);
        conditions.push(`salary <= $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
        `SELECT ${COLUMNS} FROM employees ${where}
         ORDER BY ${sort} ${order} NULLS LAST, employee_id
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset],
    );
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM employees ${where}`, values);

    return { rows: result.rows, total: count.rows[0].total };
}

// The employee, or undefined if it doesn't exist
export async function findById(id: number) {
    const result = await db.query(`SELECT ${COLUMNS} FROM employees WHERE employee_id = $1`, [id]);
    return result.rows[0];
}

// Add an employee
export async function create(data: EmployeeInput) {
    const result = await db.query(
        `INSERT INTO employees (full_name, role, salary) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
        [data.full_name, data.role, data.salary],
    );
    return result.rows[0];
}

// Update an employee's name, role, and salary. undefined if it doesn't exist
export async function update(id: number, data: EmployeeInput) {
    const result = await db.query(
        `UPDATE employees SET full_name = $1, role = $2, salary = $3 WHERE employee_id = $4 RETURNING ${COLUMNS}`,
        [data.full_name, data.role, data.salary, id],
    );
    return result.rows[0];
}

// true if it was deleted, false if it didn't exist (an employee with orders becomes 409 in the error handler)
export async function remove(id: number) {
    const result = await db.query('DELETE FROM employees WHERE employee_id = $1 RETURNING employee_id', [id]);
    return result.rows.length > 0;
}
