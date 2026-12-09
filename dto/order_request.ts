import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema } from './common_request';

export const orderSchema = z.object({
    quantity: z.number({ error: 'quantity must be a number' })
        .int('quantity must be a whole number')
        .min(1, 'quantity must be at least 1'),
    order_date: z.iso.date('order_date must be a date like 2026-12-05'),
    customer_id: z.number({ error: 'customer_id must be a number' })
        .int('customer_id must be a whole number')
        .positive('customer_id must be greater than 0')
        .nullable()
        .optional(),
    employee_id: z.number({ error: 'employee_id must be a number' })
        .int('employee_id must be a whole number')
        .positive('employee_id must be greater than 0'),
    medicine_id: z.number({ error: 'medicine_id must be a number' })
        .int('medicine_id must be a whole number')
        .positive('medicine_id must be greater than 0'),
});

// an optional ?xxx_id= filter
const idFilter = (name: string) => z.coerce.number({ error: `${name} must be a number` })
    .int(`${name} must be a whole number`)
    .positive(`${name} must be greater than 0`)
    .optional();

// Query for GET /api/orders
// ?search=panadol&customer_id=1&employee_id=2&from_date=2026-12-01&to_date=2026-12-31&min_quantity=2&sort=order_date&order=desc
export const orderQuerySchema = paginationSchema.extend({
    search: searchSchema,                   // matches the medicine name or the customer name
    customer_id: idFilter('customer_id'),
    medicine_id: idFilter('medicine_id'),
    employee_id: idFilter('employee_id'),
    from_date: z.iso.date('from_date must be a date like 2026-12-01').optional(),
    to_date: z.iso.date('to_date must be a date like 2026-12-31').optional(),
    min_quantity: z.coerce.number({ error: 'min_quantity must be a number' }).int('min_quantity must be a whole number').min(1, 'min_quantity must be at least 1').optional(),
    max_quantity: z.coerce.number({ error: 'max_quantity must be a number' }).int('max_quantity must be a whole number').min(1, 'max_quantity must be at least 1').optional(),
    sort: sortSchema(['order_id', 'order_date', 'quantity'] as const),
    order: sortOrderSchema,
});
