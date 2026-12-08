import { z } from 'zod';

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
