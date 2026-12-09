import type { Request, Response } from 'express';
import { AppError } from '../middleware/error_handler';
import { idParamSchema } from '../dto/common_request';
import { employeeSchema, employeeQuerySchema } from '../dto/employee_request';
import * as employeeService from '../services/employee_service';

// Reads the request (Zod), calls employee_service, and sends the response

// GET /api/employees?page=1&limit=10&search=...&sort=...&order=...  (+ filters, see employeeQuerySchema)
export async function getAll(req: Request, res: Response) {
    const query = employeeQuerySchema.parse(req.query);
    const { rows, total } = await employeeService.findAll(query);

    res.json({
        success: true,
        data: rows,
        pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    });
}

// GET /api/employees/:id
export async function getOne(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const employee = await employeeService.findById(id);
    if (!employee) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, data: employee });
}

// POST /api/employees
export async function create(req: Request, res: Response) {
    const data = employeeSchema.parse(req.body ?? {});

    const employee = await employeeService.create(data);

    res.status(201).json({ success: true, message: 'Employee created.', data: employee });
}

// PUT /api/employees/:id  (send all fields)
export async function update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = employeeSchema.parse(req.body ?? {});

    const employee = await employeeService.update(id, data);
    if (!employee) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, message: 'Employee updated.', data: employee });
}

// DELETE /api/employees/:id
export async function remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await employeeService.remove(id);
    if (!deleted) {
        throw new AppError(404, 'Employee not found');
    }

    res.json({ success: true, message: 'Employee deleted.' });
}
