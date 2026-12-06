import { Router } from 'express';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { AppError } from '../middleware/error_handler';
import { idParamSchema, paginationSchema } from '../dto/common_request';
import { employeeSchema } from '../dto/employee_request';

const router = Router();

// Show employees, 10 at a time by default.
router.get('/', authenticate, authorize('employees:read'), async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const offset = (page - 1) * limit;

    const employees = await db.query(
        'SELECT employee_id, full_name, role, salary FROM employees ORDER BY employee_id LIMIT $1 OFFSET $2',
        [limit, offset],
    );
    const countResult = await db.query('SELECT COUNT(*)::int AS total FROM employees');
    const total = countResult.rows[0].total;

    res.json({
        success: true,
        data: employees.rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
});

// Find one employee by their ID.
router.get('/:id', authenticate, authorize('employees:read'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const employeeResult = await db.query(
        'SELECT employee_id, full_name, role, salary FROM employees WHERE employee_id = $1',
        [id],
    );

    const employee = employeeResult.rows[0];
    if (!employee) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, data: employee });
});

// Add an employee.
router.post('/', authenticate, authorize('employees:create'), async (req, res) => {
    const { full_name, role, salary } = employeeSchema.parse(req.body ?? {});
    const newEmployee = await db.query(
        'INSERT INTO employees (full_name, role, salary) VALUES ($1, $2, $3) RETURNING employee_id, full_name, role, salary',
        [full_name, role, salary],
    );

    res.status(201).json({ success: true, message: 'Employee created.', data: newEmployee.rows[0] });
});

// Update an employee's name, role, and salary.
router.put('/:id', authenticate, authorize('employees:update'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const { full_name, role, salary } = employeeSchema.parse(req.body ?? {});
    const updatedEmployee = await db.query(
        'UPDATE employees SET full_name = $1, role = $2, salary = $3 WHERE employee_id = $4 RETURNING employee_id, full_name, role, salary',
        [full_name, role, salary, id],
    );

    const employee = updatedEmployee.rows[0];
    if (!employee) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, message: 'Employee updated.', data: employee });
});

// Remove an employee by their ID.
router.delete('/:id', authenticate, authorize('employees:delete'), async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const deletedEmployee = await db.query(
        'DELETE FROM employees WHERE employee_id = $1 RETURNING employee_id',
        [id],
    );

    if (!deletedEmployee.rows[0]) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, message: 'Employee deleted.' });
});

export default router;
