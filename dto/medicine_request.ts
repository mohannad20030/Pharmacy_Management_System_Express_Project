import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema, yesNoSchema } from './common_request';

export const medicineSchema = z.object({
    medicine_name: z.string({ error: 'medicine_name is required' })
        .trim()
        .min(2, 'medicine_name must be at least 2 characters')
        .max(100, 'medicine_name cannot be longer than 100 characters'),
    price: z.number({ error: 'price must be a number' })
        .positive('price must be greater than 0'),
    stock: z.number({ error: 'stock is required' })
        .int('stock must be a whole number')
        .min(0, 'stock cannot be negative'),
    expiry_date: z.iso.date('expiry_date must be a date like 2027-06-30'),
    category_id: z.number({ error: 'category_id must be a number' })
        .int('category_id must be a whole number')
        .positive('category_id must be greater than 0')
        .nullable()
        .optional()
});

// Query for GET /api/medicines
// ?search=pan&category_id=1&min_price=2&max_price=10&in_stock=true&expires_before=2027-01-01&sort=price&order=desc
export const medicineQuerySchema = paginationSchema.extend({
    search: searchSchema,
    category_id: z.coerce.number({ error: 'category_id must be a number' })
        .int('category_id must be a whole number')
        .positive('category_id must be greater than 0')
        .optional(),
    min_price: z.coerce.number({ error: 'min_price must be a number' }).min(0, 'min_price cannot be negative').optional(),
    max_price: z.coerce.number({ error: 'max_price must be a number' }).min(0, 'max_price cannot be negative').optional(),
    in_stock: yesNoSchema('in_stock'),
    expires_before: z.iso.date('expires_before must be a date like 2027-01-01').optional(),
    expires_after: z.iso.date('expires_after must be a date like 2027-01-01').optional(),
    sort: sortSchema(['medicine_id', 'medicine_name', 'price', 'stock', 'expiry_date'] as const),
    order: sortOrderSchema,
});
