import { z } from 'zod';

export const orderSchema = z.object({
    quantity: z.coerce.number({ error: 'quantity must be a number' })
        .int('quantity must be a whole number')
        .min(1, 'quantity must be at least 1'),
    order_date: z.iso.date({ error: 'order_date must be a date like 2026-12-05' }),
    customer_id: z.coerce.number({ error: 'customer_id must be a number' })
        .int('customer_id must be a whole number')
        .positive('customer_id must be greater than 0')
        .nullable()
        .optional(),
    employee_id: z.coerce.number({ error: 'employee_id must be a number' })
        .int('employee_id must be a whole number')
        .positive('employee_id must be greater than 0'),
    medicine_id: z.coerce.number({ error: 'medicine_id must be a number' })
        .int('medicine_id must be a whole number')
        .positive('medicine_id must be greater than 0'),
});