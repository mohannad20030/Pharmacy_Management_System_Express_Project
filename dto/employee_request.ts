import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema } from './common_request';

// Used when an employee is created or updated.
export const employeeSchema = z.object({
    full_name: z.string({ error: 'Full name is required' })
        .trim()
        .min(2, 'Full name must be at least 2 characters')
        .max(100, 'Full name cannot be longer than 100 characters'),
        
    role: z.enum(['Pharmacist', 'Cashier', 'Manager']).default('Cashier'),

    salary: z.number({ error: 'Salary must be a number' })
        .positive('Salary must be greater than 0'),
});

// Query for GET /api/employees
// ?search=ali&role=Pharmacist&min_salary=800&max_salary=1500&sort=salary&order=desc
export const employeeQuerySchema = paginationSchema.extend({
    search: searchSchema,
    role: z.enum(['Pharmacist', 'Cashier', 'Manager'], { error: "role must be 'Pharmacist', 'Cashier' or 'Manager'" }).optional(),
    min_salary: z.coerce.number({ error: 'min_salary must be a number' }).min(0, 'min_salary cannot be negative').optional(),
    max_salary: z.coerce.number({ error: 'max_salary must be a number' }).min(0, 'max_salary cannot be negative').optional(),
    sort: sortSchema(['employee_id', 'full_name', 'role', 'salary'] as const),
    order: sortOrderSchema,
});
